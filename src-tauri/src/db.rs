use rusqlite::{params, Connection, ErrorCode, Row, Transaction};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Deserializer, Serialize};
use std::collections::{HashMap, HashSet};
use std::fmt::Display;
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard};
use std::time::Duration;
use tauri::{AppHandle, Manager, State};

// Short, because the window does not respond while it waits.
const BUSY_TIMEOUT: Duration = Duration::from_millis(500);

pub struct Db(Mutex<Connection>);

impl Db {
    fn lock(&self) -> Result<MutexGuard<'_, Connection>, String> {
        self.0.lock().map_err(unexpected)
    }
}

#[derive(Deserialize, Serialize)]
pub struct Entry {
    pub id: i64,
    #[serde(flatten)]
    pub input: EntryInput,
}

#[derive(Serialize)]
pub struct Backlog {
    pub id: i64,
    #[serde(flatten)]
    pub input: BacklogInput,
}

#[derive(Deserialize, Serialize)]
pub struct BacklogInput {
    pub name: String,
    pub unit: Option<String>,
    pub icon: Option<String>,
    pub template: Option<String>,
    // The address of a search page, with the word "backsaw" where the title goes.
    pub site: Option<String>,
}

impl BacklogInput {
    fn verify(&self) -> Result<(), String> {
        if self.name.trim().is_empty() {
            return Err("Write a name.".to_string());
        }
        Ok(())
    }
}

// The version of the export file. An export from before version 1 of BackSaw has none, which is 0.
// Increase it when an older app would lose or misread something in the file.
const FILE_VERSION: u32 = 3;

// Apart from the envelope, because the rest of a newer file can have a different shape.
#[derive(Deserialize)]
struct FileVersion {
    #[serde(default)]
    version: u32,
}

#[derive(Serialize, Deserialize)]
struct FileEnvelope {
    #[serde(default)]
    version: u32,
    backlogs: Vec<FileBacklog>,
}

#[derive(Serialize, Deserialize)]
struct FileBacklog {
    #[serde(flatten)]
    backlog: BacklogInput,
    entries: Vec<EntryInput>,
}

// One time that the user went through an entry and ended it.
#[derive(Deserialize, Serialize)]
pub struct Run {
    pub status: String,
    pub started: Option<String>,
    pub ended: Option<String>,
    pub rating: Option<i64>,
}

#[derive(Deserialize, Serialize)]
pub struct EntryInput {
    pub title: String,
    pub rating: Option<i64>,
    pub status: String,
    pub score: Option<f64>,
    pub duration: Option<f64>,
    pub interest: String,
    // An export from before the rename has "comments".
    #[serde(alias = "comments")]
    pub review: Option<String>,
    pub added: Option<String>,
    pub started: Option<String>,
    pub ended: Option<String>,
    // The runs before the current one. An export from before this field has none.
    #[serde(default)]
    pub earlier: Vec<Run>,
    // The entry that the user wants to end before this one. An export holds its position in the
    // list of entries, from 0, because the ids change in an import.
    pub after: Option<i64>,
    // The date when it comes out. If it repeats, the first one that the user wrote.
    pub released: Option<String>,
    // An export from before this field has none that repeats.
    #[serde(default = "never")]
    pub repeats: String,
    // The user does not have it yet. An export from before this field has no such entries.
    #[serde(default)]
    pub missing: bool,
    // Who or what recommended it. Each one is a name, a link, or both.
    #[serde(
        default,
        alias = "recommender",
        deserialize_with = "one_or_many_recommenders"
    )]
    pub recommenders: Vec<String>,
    // Its place in the ranking of the backlog, where a lower one is better. Only their order counts.
    pub rank: Option<i64>,
    // The names that the user writes to classify it. An export from before this field has none.
    #[serde(default)]
    pub tags: Vec<String>,
}

// An export of version 2 or before has one text or null.
fn one_or_many_recommenders<'de, D: Deserializer<'de>>(d: D) -> Result<Vec<String>, D::Error> {
    #[derive(Deserialize)]
    #[serde(untagged)]
    enum Recommenders {
        One(Option<String>),
        Many(Vec<String>),
    }
    Ok(match Recommenders::deserialize(d)? {
        Recommenders::One(text) => text.into_iter().filter(|t| !t.trim().is_empty()).collect(),
        Recommenders::Many(texts) => texts,
    })
}

fn never() -> String {
    "never".to_string()
}

impl EntryInput {
    fn verify(&self) -> Result<(), String> {
        if self.title.trim().is_empty() {
            return Err("Write a title.".to_string());
        }
        let ratings = self.earlier.iter().map(|run| run.rating);
        for r in ratings.chain([self.rating]).flatten() {
            if !(1..=7).contains(&r) {
                return Err(format!("The rating {r} must be a number from 1 to 7."));
            }
        }
        if !STATUSES.contains(&self.status.as_str()) {
            return Err(unknown_option_err("status", &self.status, STATUSES));
        }
        for run in &self.earlier {
            if !ENDED_STATUSES.contains(&run.status.as_str()) {
                return Err(unknown_option_err(
                    "status of an earlier run",
                    &run.status,
                    ENDED_STATUSES,
                ));
            }
        }
        if self.score.is_some_and(|score| score <= 0.0) {
            return Err("The score must be more than 0.".to_string());
        }
        if self.duration.is_some_and(|duration| duration <= 0.0) {
            return Err("The duration must be more than 0.".to_string());
        }
        if !INTERESTS.contains(&self.interest.as_str()) {
            return Err(unknown_option_err("interest", &self.interest, INTERESTS));
        }
        if !REPEATS.contains(&self.repeats.as_str()) {
            return Err(unknown_option_err("repeat", &self.repeats, REPEATS));
        }
        let mut tags = HashSet::new();
        for tag in &self.tags {
            if tag.trim().is_empty() {
                return Err("Write a name for each tag.".to_string());
            }
            if !tags.insert(tag) {
                return Err(format!(
                    "The tag \"{tag}\" is there two times, remove one of them."
                ));
            }
        }
        let mut recommenders = HashSet::new();
        for recommender in &self.recommenders {
            if recommender.trim().is_empty() {
                return Err("Write a name or a link for each recommendation.".to_string());
            }
            if !recommenders.insert(recommender) {
                return Err(format!(
                    "The recommendation \"{recommender}\" is there two times, remove one of them."
                ));
            }
        }
        let run_dates = self.earlier.iter().flat_map(|r| [&r.started, &r.ended]);
        for date in [&self.added, &self.started, &self.ended, &self.released]
            .into_iter()
            .chain(run_dates)
            .flatten()
        {
            if !is_date(date) {
                return Err(format!(
                    "The date \"{date}\" must exist and look like 2024, 2024-03, or 2024-03-15."
                ));
            }
        }
        Ok(())
    }
}

// A date can be a year, a year and a month, or a full date: 2024, 2024-03, 2024-03-15.
fn is_date(s: &str) -> bool {
    let shape = matches!(s.len(), 4 | 7 | 10)
        && s.bytes().enumerate().all(|(i, b)| match i {
            4 | 7 => b == b'-',
            _ => b.is_ascii_digit(),
        });
    if !shape {
        return false;
    }
    let mut parts = s.split('-').map(|p| p.parse::<u32>().unwrap_or(0));
    let year = parts.next().unwrap_or(0);
    let month = parts.next().unwrap_or(1);
    let day = parts.next().unwrap_or(1);
    let leap = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
    let days = match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 if leap => 29,
        2 => 28,
        _ => 0,
    };
    (1..=days).contains(&day)
}

const STATUSES: &[&str] = &["pending", "active", "dropped", "finished", "completed"];
const ENDED_STATUSES: &[&str] = &["dropped", "finished", "completed"];
const INTERESTS: &[&str] = &["low", "neutral", "high"];
const REPEATS: &[&str] = &["never", "week", "two-weeks", "month"];

// Each one takes a data file to the next version, and `user_version` counts the ones that ran.
// Users have files of every published version, so add one at the end and never change an old one.
const MIGRATIONS: &[&str] = &[
    "CREATE TABLE IF NOT EXISTS backlogs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    unit TEXT,
    icon TEXT,
    -- The text that a review starts with.
    template TEXT,
    site TEXT,
    position INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    backlog_id INTEGER NOT NULL REFERENCES backlogs(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    rating INTEGER,
    status TEXT NOT NULL DEFAULT 'pending',
    -- Null until the user knows it.
    score REAL,
    duration REAL,
    interest TEXT NOT NULL DEFAULT 'neutral',
    review TEXT,
    added TEXT,
    started TEXT,
    ended TEXT,
    -- JSON, because the app always reads and writes the runs with their entry.
    earlier TEXT NOT NULL DEFAULT '[]',
    after INTEGER REFERENCES entries(id) ON DELETE SET NULL,
    released TEXT,
    repeats TEXT NOT NULL DEFAULT 'never',
    missing INTEGER NOT NULL DEFAULT 0,
    recommender TEXT,
    rank INTEGER
);
-- A delete looks for the entries of a backlog and for the ones after an entry.
CREATE INDEX IF NOT EXISTS entries_backlog ON entries(backlog_id);
CREATE INDEX IF NOT EXISTS entries_after ON entries(after)",
    // JSON, like the earlier runs.
    "ALTER TABLE entries ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'",
    // The one text of before is the first of several, also in JSON.
    "ALTER TABLE entries ADD COLUMN recommenders TEXT NOT NULL DEFAULT '[]';
UPDATE entries SET recommenders = json_array(recommender) WHERE trim(recommender) <> '';
ALTER TABLE entries DROP COLUMN recommender",
];

const SELECT_BACKLOGS: &str =
    "SELECT id, name, unit, icon, template, site FROM backlogs ORDER BY position, id";
const SELECT_ENTRIES: &str = "SELECT id, title, rating, status, score, duration, interest, review, added, started, ended, earlier, after, released, missing, recommenders, rank, repeats, tags FROM entries WHERE backlog_id = ?1 ORDER BY id";
const INSERT: &str = "INSERT INTO entries (backlog_id, title, rating, status, score, duration, interest, review, added, started, ended, earlier, after, released, missing, recommenders, rank, repeats, tags) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)";
const UPDATE: &str = "UPDATE entries SET title = ?2, rating = ?3, status = ?4, score = ?5, duration = ?6, interest = ?7, review = ?8, added = ?9, started = ?10, ended = ?11, earlier = ?12, after = ?13, released = ?14, missing = ?15, recommenders = ?16, rank = ?17, repeats = ?18, tags = ?19 WHERE id = ?1";

fn unknown_option_err(field: &str, value: &str, options: &[&str]) -> String {
    format!(
        "The {field} \"{value}\" must be one of these: {}.",
        options.join(", ")
    )
}

// The user never reads the text of a dependency. The terminal keeps it for the developers.
// The same text is in `errors.ts`.
fn unexpected(e: impl Display) -> String {
    eprintln!("Unexpected error: {e}");
    "Something went wrong, try again or restart BackSaw.".to_string()
}

// The user reads this text, so it says what happened and what to do.
fn sql_err(e: rusqlite::Error) -> String {
    match e.sqlite_error_code() {
        Some(ErrorCode::DiskFull) => "The disk is full, free some space and try again.".to_string(),
        Some(ErrorCode::DatabaseBusy | ErrorCode::DatabaseLocked) => {
            "A different program uses your data, close it and try again.".to_string()
        }
        Some(ErrorCode::ReadOnly | ErrorCode::CannotOpen | ErrorCode::PermissionDenied) => {
            "BackSaw needs permission to change its data file and the folder of that file."
                .to_string()
        }
        Some(ErrorCode::DatabaseCorrupt | ErrorCode::NotADatabase) => {
            "Your data file is damaged, move it to a different folder and import your last export."
                .to_string()
        }
        _ => unexpected(e),
    }
}

fn to_json(value: &impl Serialize) -> Result<String, String> {
    serde_json::to_string(value).map_err(unexpected)
}

fn from_json<T: DeserializeOwned>(row: &Row, column: &str) -> rusqlite::Result<T> {
    let index = row.as_ref().column_index(column)?;
    serde_json::from_str(&row.get::<_, String>(index)?).map_err(|e| {
        rusqlite::Error::FromSqlConversionFailure(index, rusqlite::types::Type::Text, Box::new(e))
    })
}

fn name_err(e: rusqlite::Error, name: &str) -> String {
    match e {
        rusqlite::Error::SqliteFailure(f, _)
            if f.extended_code.get() == rusqlite::ffi::SQLITE_CONSTRAINT_UNIQUE =>
        {
            format!("You already have a backlog with the name \"{name}\".")
        }
        e => sql_err(e),
    }
}

// Runs INSERT or UPDATE, which take the same fields in the same order. The key is ?1.
fn write_entry(
    conn: &Connection,
    sql: &str,
    key: i64,
    input: &EntryInput,
) -> Result<usize, String> {
    input.verify()?;
    conn.execute(
        sql,
        params![
            key,
            input.title,
            input.rating,
            input.status,
            input.score,
            input.duration,
            input.interest,
            input.review,
            input.added,
            input.started,
            input.ended,
            to_json(&input.earlier)?,
            input.after,
            input.released,
            input.missing,
            to_json(&input.recommenders)?,
            input.rank,
            input.repeats,
            to_json(&input.tags)?,
        ],
    )
    .map_err(sql_err)
}

fn insert(conn: &Connection, backlog_id: i64, input: EntryInput) -> Result<Entry, String> {
    write_entry(conn, INSERT, backlog_id, &input)?;
    Ok(Entry {
        id: conn.last_insert_rowid(),
        input,
    })
}

fn migrate(conn: &mut Connection, migrations: &[&str]) -> Result<(), String> {
    // With foreign keys, a migration that replaces the table of backlogs would delete every entry.
    // SQLite ignores this pragma inside a transaction.
    conn.execute_batch("PRAGMA foreign_keys = OFF")
        .map_err(sql_err)?;
    let version: u32 = conn
        .pragma_query_value(None, "user_version", |r| r.get(0))
        .map_err(sql_err)?;
    let latest = migrations.len() as u32;
    if version > latest {
        return Err(
            "Your data is from a newer version of BackSaw, install that version to open it."
                .to_string(),
        );
    }
    if version > 0 && version < latest {
        if let Some(copy) = beside_data(conn, &format!("backsaw-v{version}.db")) {
            // SQLite does not write over a file, and a failed update can leave one.
            let _ = std::fs::remove_file(&copy);
            conn.execute("VACUUM INTO ?1", [copy.to_string_lossy()])
                .map_err(sql_err)?;
        }
    }
    let tx = conn.transaction().map_err(sql_err)?;
    for migration in &migrations[version as usize..] {
        tx.execute_batch(migration).map_err(sql_err)?;
    }
    verify_columns(&tx)?;
    tx.pragma_update(None, "user_version", latest)
        .map_err(sql_err)?;
    tx.commit().map_err(sql_err)?;
    conn.execute_batch("PRAGMA foreign_keys = ON")
        .map_err(sql_err)
}

// A file in the folder of the data. A database in memory has no folder.
fn beside_data(conn: &Connection, name: &str) -> Option<PathBuf> {
    let data = conn.path().filter(|path| !path.is_empty())?;
    Some(Path::new(data).with_file_name(name))
}

fn verify_columns(conn: &Connection) -> Result<(), String> {
    // The tables from before version 1 can miss a column.
    for select in [SELECT_BACKLOGS, SELECT_ENTRIES] {
        if let Err(e) = conn.prepare(select) {
            return Err(match e {
                rusqlite::Error::SqlInputError { .. } => "Your data is from a different version of BackSaw, move this file to a different folder to start again.".to_string(),
                e => sql_err(e),
            });
        }
    }
    Ok(())
}

fn open_file(file: &Path) -> Result<Connection, String> {
    if let Some(dir) = file.parent() {
        std::fs::create_dir_all(dir).map_err(|e| {
            eprintln!("The data folder failed: {e}");
            "BackSaw cannot create its data folder, make sure that the disk has space.".to_string()
        })?;
    }
    let mut conn = Connection::open(file).map_err(sql_err)?;
    conn.busy_timeout(BUSY_TIMEOUT).map_err(sql_err)?;
    // The lock stays until the app closes, because a second window would overwrite the changes of this one.
    conn.execute_batch("PRAGMA locking_mode = EXCLUSIVE; BEGIN EXCLUSIVE; COMMIT;")
        .map_err(sql_err)?;
    migrate(&mut conn, MIGRATIONS)?;
    Ok(conn)
}

fn list_all_backlogs(conn: &Connection) -> Result<Vec<Backlog>, String> {
    let mut stmt = conn.prepare(SELECT_BACKLOGS).map_err(sql_err)?;
    let rows = stmt
        .query_map([], |r| {
            Ok(Backlog {
                id: r.get(0)?,
                input: BacklogInput {
                    name: r.get(1)?,
                    unit: r.get(2)?,
                    icon: r.get(3)?,
                    template: r.get(4)?,
                    site: r.get(5)?,
                },
            })
        })
        .map_err(sql_err)?;
    rows.collect::<Result<Vec<_>, _>>().map_err(sql_err)
}

fn insert_backlog(conn: &Connection, input: BacklogInput) -> Result<Backlog, String> {
    input.verify()?;
    conn.execute(
        "INSERT INTO backlogs (name, unit, icon, template, site, position) VALUES (?1, ?2, ?3, ?4, ?5, (SELECT COALESCE(MAX(position), 0) + 1 FROM backlogs))",
        params![input.name, input.unit, input.icon, input.template, input.site],
    )
    .map_err(|e| name_err(e, &input.name))?;
    Ok(Backlog {
        id: conn.last_insert_rowid(),
        input,
    })
}

fn change_backlog(conn: &Connection, id: i64, input: BacklogInput) -> Result<Backlog, String> {
    input.verify()?;
    let rows = conn
        .execute(
            "UPDATE backlogs SET name = ?2, unit = ?3, icon = ?4, template = ?5, site = ?6 WHERE id = ?1",
            params![id, input.name, input.unit, input.icon, input.template, input.site],
        )
        .map_err(|e| name_err(e, &input.name))?;
    if rows == 0 {
        return Err("This backlog does not exist any more.".to_string());
    }
    Ok(Backlog { id, input })
}

fn order_backlogs(conn: &mut Connection, ids: &[i64]) -> Result<(), String> {
    let tx = conn.transaction().map_err(sql_err)?;
    for (position, id) in (1_i64..).zip(ids) {
        tx.execute(
            "UPDATE backlogs SET position = ?2 WHERE id = ?1",
            params![id, position],
        )
        .map_err(sql_err)?;
    }
    tx.commit().map_err(sql_err)
}

fn remove_backlog(conn: &Connection, id: i64) -> Result<(), String> {
    conn.execute("DELETE FROM backlogs WHERE id = ?1", params![id])
        .map_err(sql_err)?;
    Ok(())
}

fn list(conn: &Connection, backlog_id: i64) -> Result<Vec<Entry>, String> {
    let mut stmt = conn.prepare(SELECT_ENTRIES).map_err(sql_err)?;
    let rows = stmt
        .query_map([backlog_id], |r| {
            Ok(Entry {
                id: r.get("id")?,
                input: EntryInput {
                    title: r.get("title")?,
                    rating: r.get("rating")?,
                    status: r.get("status")?,
                    score: r.get("score")?,
                    duration: r.get("duration")?,
                    interest: r.get("interest")?,
                    review: r.get("review")?,
                    added: r.get("added")?,
                    started: r.get("started")?,
                    ended: r.get("ended")?,
                    earlier: from_json(r, "earlier")?,
                    after: r.get("after")?,
                    released: r.get("released")?,
                    missing: r.get("missing")?,
                    recommenders: from_json(r, "recommenders")?,
                    rank: r.get("rank")?,
                    repeats: r.get("repeats")?,
                    tags: from_json(r, "tags")?,
                },
            })
        })
        .map_err(sql_err)?;
    rows.collect::<Result<Vec<_>, _>>().map_err(sql_err)
}

fn recommenders(conn: &Connection) -> Result<Vec<String>, String> {
    conn.prepare("SELECT value FROM entries, json_each(recommenders) ORDER BY entries.id, key")
        .and_then(|mut stmt| stmt.query_map([], |r| r.get(0))?.collect())
        .map_err(sql_err)
}

fn update(conn: &Connection, id: i64, input: EntryInput) -> Result<Entry, String> {
    if write_entry(conn, UPDATE, id, &input)? == 0 {
        return Err("This entry does not exist any more.".to_string());
    }
    Ok(Entry { id, input })
}

fn update_many(conn: &mut Connection, entries: Vec<Entry>) -> Result<(), String> {
    let tx = conn.transaction().map_err(sql_err)?;
    for entry in entries {
        update(&tx, entry.id, entry.input)?;
    }
    tx.commit().map_err(sql_err)
}

fn remove_entries(conn: &mut Connection, ids: &[i64]) -> Result<(), String> {
    let tx = conn.transaction().map_err(sql_err)?;
    for id in ids {
        // The entry after a deleted one follows the one before it.
        tx.execute(
            "UPDATE entries SET after = (SELECT after FROM entries WHERE id = ?1) WHERE after = ?1",
            params![id],
        )
        .map_err(sql_err)?;
        tx.execute("DELETE FROM entries WHERE id = ?1", params![id])
            .map_err(sql_err)?;
    }
    tx.commit().map_err(sql_err)
}

// Follows the entries before the one at `start`. `afters` holds positions of the same list.
fn verify_order(afters: &[Option<i64>], start: usize) -> Result<(), String> {
    let mut current = afters[start];
    for _ in 0..afters.len() {
        let Some(position) = current else {
            return Ok(());
        };
        current = *usize::try_from(position)
            .ok()
            .and_then(|position| afters.get(position))
            .ok_or("The entry that goes before it is not in the file.")?;
    }
    Err("It goes after itself.".to_string())
}

// The backlogs from before the last import, so that the user can undo it.
fn import_copy(conn: &Connection) -> Option<PathBuf> {
    beside_data(conn, "before-import.json")
}

fn import(conn: &mut Connection, json: &str) -> Result<Vec<Backlog>, String> {
    let unreadable = |e| {
        eprintln!("The import failed: {e}");
        "BackSaw cannot read this file, choose a different one.".to_string()
    };
    let FileVersion { version } = serde_json::from_str(json).map_err(unreadable)?;
    if version > FILE_VERSION {
        return Err(
            "This file is from a newer version of BackSaw, update the app and try again."
                .to_string(),
        );
    }
    let payload: FileEnvelope = serde_json::from_str(json).map_err(unreadable)?;
    let before = export(conn)?;
    let tx = conn.transaction().map_err(sql_err)?;
    // The cascade deletes the entries.
    tx.execute("DELETE FROM backlogs", []).map_err(sql_err)?;
    let inserted = payload
        .backlogs
        .into_iter()
        .map(|file| insert_file_backlog(&tx, file))
        .collect::<Result<Vec<_>, _>>()?;
    match import_copy(&tx) {
        Some(copy) => commit_with_copy(tx, &copy, &before)?,
        None => tx.commit().map_err(sql_err)?,
    }
    Ok(inserted)
}

fn insert_file_backlog(conn: &Connection, file: FileBacklog) -> Result<Backlog, String> {
    let backlog = insert_backlog(conn, file.backlog)?;
    let afters: Vec<Option<i64>> = file.entries.iter().map(|e| e.after).collect();
    let mut ids = Vec::new();
    for (i, mut input) in file.entries.into_iter().enumerate() {
        input
            .verify()
            .and_then(|()| verify_order(&afters, i))
            .map_err(|e| {
                let (title, name) = (&input.title, &backlog.input.name);
                format!("\"{title}\" in \"{name}\": {e}")
            })?;
        // The entry before it can come later in the file, so it has no id yet.
        input.after = None;
        ids.push(insert(conn, backlog.id, input)?.id);
    }
    for (id, after) in ids.iter().zip(&afters) {
        if let Some(position) = after {
            conn.execute(
                "UPDATE entries SET after = ?2 WHERE id = ?1",
                params![id, ids[*position as usize]],
            )
            .map_err(sql_err)?;
        }
    }
    Ok(backlog)
}

// Commits an import and keeps `before` in the file `copy`. If one of them fails, neither changes.
fn commit_with_copy(tx: Transaction, copy: &Path, before: &str) -> Result<(), String> {
    let copy_err = |e: std::io::Error| {
        eprintln!("The copy failed: {e}");
        "BackSaw cannot keep a copy of your backlogs, free some space and try again.".to_string()
    };
    // The copy of the last import waits here, because an undo that fails must not lose it.
    let last = copy.with_extension("old");
    let had_copy = copy.exists();
    if had_copy {
        std::fs::rename(copy, &last).map_err(copy_err)?;
    }
    let result = write_file(copy, before)
        .map_err(copy_err)
        .and_then(|()| tx.commit().map_err(sql_err));
    // The import is done or its error is known, so a problem with these files changes nothing.
    let _ = match (&result, had_copy) {
        (Ok(()), true) => std::fs::remove_file(&last),
        (Ok(()), false) => Ok(()),
        (Err(_), true) => std::fs::rename(&last, copy),
        (Err(_), false) => std::fs::remove_file(copy),
    };
    result
}

fn export(conn: &Connection) -> Result<String, String> {
    let backlogs = list_all_backlogs(conn)?
        .into_iter()
        .map(|b| {
            let mut entries = list(conn, b.id)?;
            let positions: HashMap<i64, i64> =
                (0..).zip(&entries).map(|(i, e)| (e.id, i)).collect();
            for entry in &mut entries {
                entry.input.after = entry.input.after.and_then(|id| positions.get(&id).copied());
            }
            Ok(FileBacklog {
                entries: entries.into_iter().map(|e| e.input).collect(),
                backlog: b.input,
            })
        })
        .collect::<Result<Vec<_>, String>>()?;
    serde_json::to_string_pretty(&FileEnvelope {
        version: FILE_VERSION,
        backlogs,
    })
    .map_err(unexpected)
}

// A write empties the file first, so a failed one must not touch the previous copy.
fn write_file(file: &Path, json: &str) -> std::io::Result<()> {
    // A link stays a link, and its target changes.
    let target = file.canonicalize().unwrap_or_else(|_| file.to_path_buf());
    let mut temporary = target.clone().into_os_string();
    temporary.push(".tmp");
    std::fs::File::create(&temporary)
        .and_then(|mut new| {
            new.write_all(json.as_bytes())?;
            // Without this, a power cut after the rename can leave an empty file.
            new.sync_all()
        })
        .and_then(|()| std::fs::rename(&temporary, &target))
        .inspect_err(|_| {
            let _ = std::fs::remove_file(&temporary);
        })
}

fn write_export(file: &Path, json: &str) -> Result<(), String> {
    write_file(file, json).map_err(|e| {
        eprintln!("The export failed: {e}");
        "BackSaw cannot save the file there, choose a different folder.".to_string()
    })
}

// It is an import too, so it keeps what it replaces.
fn undo_last_import(conn: &mut Connection) -> Result<Vec<Backlog>, String> {
    let gone = "The copy from before the last import does not exist any more.";
    let copy = import_copy(conn).ok_or(gone)?;
    let json = std::fs::read_to_string(copy).map_err(|e| {
        if e.kind() == ErrorKind::NotFound {
            return gone;
        }
        eprintln!("The copy did not open: {e}");
        "BackSaw cannot open the copy from before the last import, restart BackSaw and try again."
    })?;
    import(conn, &json)
}

// The error of a command. The frontend shows its text, and hides an error of Tauri itself.
#[derive(Serialize)]
pub struct UserError {
    text: String,
}

impl From<String> for UserError {
    fn from(text: String) -> Self {
        Self { text }
    }
}

// It opens the file here and not at the start of the app, so that the window can show an error.
#[tauri::command]
pub fn init_db(app: AppHandle) -> Result<(), UserError> {
    if app.try_state::<Db>().is_some() {
        return Ok(());
    }
    let dir = app.path().app_data_dir().map_err(unexpected)?;
    let file = dir.join("backsaw.db");
    let conn = open_file(&file).map_err(|e| format!("{e}\n\nData file: {}", file.display()))?;
    app.manage(Db(Mutex::new(conn)));
    Ok(())
}

#[tauri::command]
pub fn list_backlogs(db: State<'_, Db>) -> Result<Vec<Backlog>, UserError> {
    Ok(list_all_backlogs(&*db.lock()?)?)
}

#[tauri::command]
pub fn add_backlog(db: State<'_, Db>, input: BacklogInput) -> Result<Backlog, UserError> {
    Ok(insert_backlog(&*db.lock()?, input)?)
}

#[tauri::command]
pub fn update_backlog(
    db: State<'_, Db>,
    id: i64,
    input: BacklogInput,
) -> Result<Backlog, UserError> {
    Ok(change_backlog(&*db.lock()?, id, input)?)
}

#[tauri::command]
pub fn reorder_backlogs(db: State<'_, Db>, ids: Vec<i64>) -> Result<(), UserError> {
    Ok(order_backlogs(&mut *db.lock()?, &ids)?)
}

#[tauri::command]
pub fn delete_backlog(db: State<'_, Db>, id: i64) -> Result<(), UserError> {
    Ok(remove_backlog(&*db.lock()?, id)?)
}

#[tauri::command]
pub fn list_entries(db: State<'_, Db>, backlog_id: i64) -> Result<Vec<Entry>, UserError> {
    Ok(list(&*db.lock()?, backlog_id)?)
}

#[tauri::command]
pub fn list_recommenders(db: State<'_, Db>) -> Result<Vec<String>, UserError> {
    Ok(recommenders(&*db.lock()?)?)
}

#[tauri::command]
pub fn add_entry(
    db: State<'_, Db>,
    backlog_id: i64,
    input: EntryInput,
) -> Result<Entry, UserError> {
    Ok(insert(&*db.lock()?, backlog_id, input)?)
}

#[tauri::command]
pub fn update_entries(db: State<'_, Db>, entries: Vec<Entry>) -> Result<(), UserError> {
    Ok(update_many(&mut *db.lock()?, entries)?)
}

#[tauri::command]
pub fn delete_entries(db: State<'_, Db>, ids: Vec<i64>) -> Result<(), UserError> {
    Ok(remove_entries(&mut *db.lock()?, &ids)?)
}

#[tauri::command]
pub fn import_backlogs(db: State<'_, Db>, json: String) -> Result<Vec<Backlog>, UserError> {
    Ok(import(&mut *db.lock()?, &json)?)
}

#[tauri::command]
pub fn undo_import(db: State<'_, Db>) -> Result<Vec<Backlog>, UserError> {
    Ok(undo_last_import(&mut *db.lock()?)?)
}

#[tauri::command]
pub fn export_backlogs(db: State<'_, Db>, path: String) -> Result<(), UserError> {
    let json = export(&*db.lock()?)?;
    Ok(write_export(Path::new(&path), &json)?)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn conn() -> Connection {
        let mut c = Connection::open_in_memory().unwrap();
        migrate(&mut c, MIGRATIONS).unwrap();
        c
    }

    fn named(name: &str) -> BacklogInput {
        BacklogInput {
            name: name.to_string(),
            unit: Some("hours".to_string()),
            icon: Some("puzzle".to_string()),
            template: Some("## Story".to_string()),
            site: Some("https://example.com/?q=backsaw".to_string()),
        }
    }

    fn add_backlog_named(c: &Connection, name: &str) -> i64 {
        insert_backlog(c, named(name)).unwrap().id
    }

    fn run() -> Run {
        Run {
            status: "finished".to_string(),
            started: None,
            ended: Some("2019".to_string()),
            rating: Some(5),
        }
    }

    fn valid() -> EntryInput {
        EntryInput {
            title: "Hades".to_string(),
            rating: Some(7),
            status: "pending".to_string(),
            score: Some(8.7),
            duration: Some(7.5),
            interest: "neutral".to_string(),
            review: Some("great".to_string()),
            added: Some("2024-03-15".to_string()),
            started: Some("2024-03".to_string()),
            ended: Some("2024".to_string()),
            earlier: vec![run()],
            after: None,
            released: Some("2027-03".to_string()),
            repeats: "week".to_string(),
            missing: true,
            recommenders: vec!["Ana".to_string(), "Luis https://example.com".to_string()],
            rank: Some(2),
            tags: vec!["co-op".to_string()],
        }
    }

    #[test]
    fn verify_rejects_invalid_fields() {
        assert!(valid().verify().is_ok());
        let invalid = [
            EntryInput {
                title: "  ".into(),
                ..valid()
            },
            EntryInput {
                repeats: "day".into(),
                ..valid()
            },
            EntryInput {
                rating: Some(0),
                ..valid()
            },
            EntryInput {
                rating: Some(8),
                ..valid()
            },
            EntryInput {
                status: "bogus".into(),
                ..valid()
            },
            EntryInput {
                score: Some(0.0),
                ..valid()
            },
            EntryInput {
                duration: Some(0.0),
                ..valid()
            },
            EntryInput {
                interest: "bogus".into(),
                ..valid()
            },
            EntryInput {
                earlier: vec![Run {
                    status: "active".into(),
                    ..run()
                }],
                ..valid()
            },
            EntryInput {
                earlier: vec![Run {
                    rating: Some(8),
                    ..run()
                }],
                ..valid()
            },
            EntryInput {
                earlier: vec![Run {
                    ended: Some("2024-13".into()),
                    ..run()
                }],
                ..valid()
            },
            EntryInput {
                recommenders: vec![" ".into()],
                ..valid()
            },
            EntryInput {
                recommenders: vec!["Ana".into(), "Ana".into()],
                ..valid()
            },
            EntryInput {
                tags: vec![" ".into()],
                ..valid()
            },
            EntryInput {
                tags: vec!["co-op".into(), "co-op".into()],
                ..valid()
            },
        ];
        for input in invalid {
            assert!(input.verify().is_err());
        }
    }

    #[test]
    fn dates_can_be_partial_but_must_exist() {
        for date in ["2024", "2024-03", "2024-03-15", "2024-02-29"] {
            assert!(is_date(date), "{date}");
        }
        for date in [
            "",
            "24",
            "2024-3",
            "2024-13",
            "2024-00",
            "2024-04-31",
            "2023-02-29",
            "2024-03-00",
            "2024/03",
            "20é4",
        ] {
            assert!(!is_date(date), "{date}");
        }
        let input = EntryInput {
            ended: Some("bogus".into()),
            ..valid()
        };
        assert!(input.verify().is_err());
    }

    #[test]
    fn import_accepts_an_old_export() {
        let mut c = conn();
        let json = r#"{"backlogs":[{"name":"A","unit":null,"entries":[{"title":"T","rating":null,"status":"finished","score":1,"duration":1,"interest":"low","comments":"R"}]}]}"#;
        let id = import(&mut c, json).unwrap()[0].id;
        let entry = &list(&c, id).unwrap()[0].input;
        assert_eq!(entry.ended, None);
        assert_eq!(entry.review.as_deref(), Some("R"));
        assert!(entry.earlier.is_empty());
        assert!(entry.tags.is_empty());
        assert!(entry.recommenders.is_empty());
    }

    #[test]
    fn import_accepts_one_recommender() {
        for (old, new) in [("\"Ana\"", vec!["Ana"]), ("null", vec![])] {
            let mut c = conn();
            let json = format!(
                r#"{{"version":2,"backlogs":[{{"name":"A","entries":[{{"title":"T","status":"pending","interest":"low","recommender":{old}}}]}}]}}"#
            );
            let id = import(&mut c, &json).unwrap()[0].id;
            assert_eq!(list(&c, id).unwrap()[0].input.recommenders, new);
        }
    }

    #[test]
    fn a_data_file_of_version_1_gets_the_new_fields() {
        let mut c = Connection::open_in_memory().unwrap();
        c.execute_batch(MIGRATIONS[0]).unwrap();
        c.execute_batch(
            "INSERT INTO backlogs (id, name) VALUES (1, 'Games');
            INSERT INTO entries (backlog_id, title, recommender) VALUES
                (1, 'Hades', 'Ana \"A\" https://example.com'), (1, 'Celeste', NULL);
            PRAGMA user_version = 1",
        )
        .unwrap();
        migrate(&mut c, MIGRATIONS).unwrap();
        let entries = list(&c, 1).unwrap();
        assert!(entries[0].input.tags.is_empty());
        assert_eq!(
            entries[0].input.recommenders,
            ["Ana \"A\" https://example.com"]
        );
        assert!(entries[1].input.recommenders.is_empty());
    }

    #[test]
    fn the_samples_have_the_current_format() {
        let json = include_str!("../../samples/backlogs.json");
        assert!(!import(&mut conn(), json).unwrap().is_empty());
    }

    #[test]
    #[ignore = "not a test: `just samples` uses it to write the development database"]
    fn write_the_samples() {
        let file = std::env::var("BACKSAW_DB").unwrap();
        let mut c = open_file(Path::new(&file)).unwrap();
        import(&mut c, include_str!("../../samples/backlogs.json")).unwrap();
    }

    #[test]
    fn list_returns_only_entries_of_the_backlog() {
        let c = conn();
        let games = add_backlog_named(&c, "Games");
        let books = add_backlog_named(&c, "Books");
        let added = insert(&c, games, valid()).unwrap();
        let listed = list(&c, games).unwrap();
        assert_eq!(listed.len(), 1);
        assert_eq!(listed[0].id, added.id);
        assert_eq!(listed[0].input.title, "Hades");
        assert_eq!(listed[0].input.rating, Some(7));
        assert_eq!(listed[0].input.duration, Some(7.5));
        assert_eq!(listed[0].input.released.as_deref(), Some("2027-03"));
        assert_eq!(listed[0].input.repeats, "week");
        assert!(listed[0].input.missing);
        assert_eq!(listed[0].input.recommenders, valid().recommenders);
        assert_eq!(listed[0].input.rank, Some(2));
        assert_eq!(listed[0].input.tags, ["co-op"]);
        assert_eq!(listed[0].input.earlier[0].ended.as_deref(), Some("2019"));
        assert!(list(&c, books).unwrap().is_empty());
    }

    #[test]
    fn recommenders_come_from_all_the_backlogs() {
        let c = conn();
        for (backlog, names) in [
            ("Games", vec!["Pedro", "Ana"]),
            ("Books", vec!["Luis"]),
            ("Movies", vec![]),
        ] {
            let id = add_backlog_named(&c, backlog);
            let mut input = valid();
            input.recommenders = names.into_iter().map(str::to_string).collect();
            insert(&c, id, input).unwrap();
        }
        assert_eq!(recommenders(&c).unwrap(), ["Pedro", "Ana", "Luis"]);
    }

    #[test]
    fn delete_backlog_deletes_only_its_entries() {
        let c = conn();
        let games = add_backlog_named(&c, "Games");
        let books = add_backlog_named(&c, "Books");
        insert(&c, games, valid()).unwrap();
        insert(&c, books, valid()).unwrap();
        remove_backlog(&c, games).unwrap();
        assert!(list(&c, games).unwrap().is_empty());
        assert_eq!(list(&c, books).unwrap().len(), 1);
    }

    #[test]
    fn blank_or_duplicate_backlog_name_fails() {
        let c = conn();
        add_backlog_named(&c, "Games");
        let books = add_backlog_named(&c, "Books");
        assert_eq!(
            insert_backlog(&c, named("  ")).err().unwrap(),
            "Write a name."
        );
        assert_eq!(
            insert_backlog(&c, named("games")).err().unwrap(),
            "You already have a backlog with the name \"games\"."
        );
        assert!(change_backlog(&c, books, named("GAMES")).is_err());
    }

    #[test]
    fn backlogs_keep_their_order_after_an_import() {
        let mut c = conn();
        let ids: Vec<i64> = ["A", "B", "C"]
            .iter()
            .map(|n| add_backlog_named(&c, n))
            .collect();
        let names = |c: &Connection| -> Vec<String> {
            let all = list_all_backlogs(c).unwrap();
            all.into_iter().map(|b| b.input.name).collect()
        };
        assert_eq!(names(&c), ["A", "B", "C"]);
        order_backlogs(&mut c, &[ids[2], ids[0], ids[1]]).unwrap();
        add_backlog_named(&c, "D");
        assert_eq!(names(&c), ["C", "A", "B", "D"]);
        let json = export(&c).unwrap();
        import(&mut c, &json).unwrap();
        assert_eq!(names(&c), ["C", "A", "B", "D"]);
    }

    #[test]
    fn update_missing_id_fails() {
        let c = conn();
        assert_eq!(
            update(&c, 99, valid()).err().unwrap(),
            "This entry does not exist any more."
        );
        assert_eq!(
            change_backlog(&c, 99, named("Games")).err().unwrap(),
            "This backlog does not exist any more."
        );
    }

    #[test]
    fn a_failed_group_update_changes_nothing() {
        let mut c = conn();
        let games = add_backlog_named(&c, "Games");
        let id = insert(&c, games, valid()).unwrap().id;
        let changed = |id| Entry {
            id,
            input: EntryInput {
                status: "active".to_string(),
                ..valid()
            },
        };
        assert!(update_many(&mut c, vec![changed(id), changed(99)]).is_err());
        assert_eq!(list(&c, games).unwrap()[0].input.status, "pending");
        update_many(&mut c, vec![changed(id)]).unwrap();
        assert_eq!(list(&c, games).unwrap()[0].input.status, "active");
    }

    #[test]
    fn remove_entries_deletes_only_its_entries() {
        let mut c = conn();
        let games = add_backlog_named(&c, "Games");
        let ids: Vec<i64> = (0..3)
            .map(|_| insert(&c, games, valid()).unwrap().id)
            .collect();
        remove_entries(&mut c, &ids[..2]).unwrap();
        let left: Vec<i64> = list(&c, games).unwrap().iter().map(|e| e.id).collect();
        assert_eq!(left, ids[2..]);
    }

    #[test]
    fn failed_import_keeps_old_data() {
        let mut c = conn();
        let games = add_backlog_named(&c, "Games");
        insert(&c, games, valid()).unwrap();
        let before = export(&c).unwrap();
        assert!(import(&mut c, "not json").is_err());
        let bad_second = r#"{"backlogs":[{"name":"A","unit":null,"entries":[]},{"name":"a","unit":null,"entries":[]}]}"#;
        assert_eq!(
            import(&mut c, bad_second).err().unwrap(),
            "You already have a backlog with the name \"a\"."
        );
        assert_eq!(export(&c).unwrap(), before);
        assert_eq!(list(&c, games).unwrap().len(), 1);
    }

    #[test]
    fn export_then_import_round_trips() {
        let mut c = conn();
        let games = add_backlog_named(&c, "Games");
        let books = add_backlog_named(&c, "Books");
        insert(&c, games, valid()).unwrap();
        insert(
            &c,
            books,
            EntryInput {
                title: "Dune".into(),
                rating: None,
                review: None,
                ..valid()
            },
        )
        .unwrap();
        let json = export(&c).unwrap();
        import(&mut c, &json).unwrap();
        assert_eq!(export(&c).unwrap(), json);
    }

    #[test]
    fn import_errors_name_the_entry() {
        let mut c = conn();
        let games = add_backlog_named(&c, "Games");
        insert(&c, games, valid()).unwrap();
        let bad = export(&c).unwrap().replace("8.7", "0");
        assert_eq!(
            import(&mut c, &bad).err().unwrap(),
            "\"Hades\" in \"Games\": The score must be more than 0."
        );
        let twice = export(&c)
            .unwrap()
            .replace("\"co-op\"", "\"co-op\", \"co-op\"");
        assert_eq!(
            import(&mut c, &twice).err().unwrap(),
            "\"Hades\" in \"Games\": The tag \"co-op\" is there two times, remove one of them."
        );
        let missing = import(&mut c, r#"{"games":[]}"#).err().unwrap();
        assert!(
            missing.starts_with("BackSaw cannot read this file"),
            "{missing}"
        );
    }

    #[test]
    fn a_failed_export_keeps_the_previous_copy() {
        let dir = std::env::temp_dir().join(format!("backsaw-export-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("backsaw.json");
        write_export(&file, "old").unwrap();
        // A folder in the place of the temporary file makes the write fail.
        std::fs::create_dir(dir.join("backsaw.json.tmp")).unwrap();
        assert!(write_export(&file, "new").is_err());
        assert_eq!(std::fs::read_to_string(&file).unwrap(), "old");
        std::fs::remove_dir(dir.join("backsaw.json.tmp")).unwrap();
        write_export(&file, "new").unwrap();
        assert_eq!(std::fs::read_to_string(&file).unwrap(), "new");
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn a_second_window_cannot_open_the_data_file() {
        let dir = std::env::temp_dir().join(format!("backsaw-lock-test-{}", std::process::id()));
        let file = dir.join("backsaw.db");
        let first = open_file(&file).unwrap();
        assert!(open_file(&file)
            .err()
            .unwrap()
            .contains("A different program uses your data"));

        add_backlog_named(&first, "Games");
        assert!(open_file(&file).is_err());

        drop(first);
        assert_eq!(
            list_all_backlogs(&open_file(&file).unwrap()).unwrap().len(),
            1
        );
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn an_entry_needs_no_score_and_no_duration() {
        let mut c = conn();
        let json = r#"{"backlogs":[{"name":"A","unit":null,"entries":[{"title":"T","status":"pending","interest":"low"}]}]}"#;
        let backlogs = import(&mut c, json).unwrap();
        let entries = list(&c, backlogs[0].id).unwrap();
        assert!(entries[0].input.score.is_none());
        assert!(entries[0].input.duration.is_none());
    }

    #[test]
    fn an_unknown_sql_error_shows_no_technical_text() {
        let c = Connection::open_in_memory().unwrap();
        let e = c.execute("INSERT INTO missing VALUES (1)", []).unwrap_err();
        assert!(sql_err(e).starts_with("Something went wrong"));
    }

    #[test]
    fn a_data_file_that_does_not_load_explains_why() {
        let dir = std::env::temp_dir().join(format!("backsaw-test-{}", std::process::id()));
        let file = dir.join("backsaw.db");
        drop(open_file(&file).unwrap());
        assert!(open_file(&file).is_ok());

        std::fs::write(
            &file,
            "not a database, but long enough to have a header ".repeat(20),
        )
        .unwrap();
        assert!(open_file(&file).err().unwrap().contains("damaged"));

        std::fs::remove_file(&file).unwrap();
        let old = Connection::open(&file).unwrap();
        old.execute_batch(
            "CREATE TABLE backlogs (id INTEGER PRIMARY KEY, name TEXT, position INTEGER)",
        )
        .unwrap();
        assert!(open_file(&file)
            .err()
            .unwrap()
            .contains("different version"));

        // Windows does not delete an open file.
        drop(old);
        std::fs::remove_dir_all(&dir).unwrap();
        std::fs::write(&dir, "").unwrap();
        assert!(open_file(&file).err().unwrap().contains("folder"));
        std::fs::remove_file(&dir).unwrap();
    }

    #[test]
    fn an_update_keeps_the_data_and_a_copy() {
        let dir = std::env::temp_dir().join(format!("backsaw-update-test-{}", std::process::id()));
        let file = dir.join("backsaw.db");
        let mut c = open_file(&file).unwrap();
        let games = add_backlog_named(&c, "Games");
        insert(&c, games, valid()).unwrap();
        // A copy that a failed update left.
        std::fs::write(dir.join("backsaw-v3.db"), "partial").unwrap();

        // The most dangerous change, because the entries belong to the table that goes away.
        let replace_table = "CREATE TABLE new AS SELECT * FROM backlogs;
            DROP TABLE backlogs; ALTER TABLE new RENAME TO backlogs";
        let bad = [MIGRATIONS, &["DROP TABLE entries; not sql"]].concat();
        assert!(migrate(&mut c, &bad).is_err());
        migrate(&mut c, &[MIGRATIONS, &[replace_table]].concat()).unwrap();
        assert_eq!(list(&c, games).unwrap().len(), 1);
        drop(c);

        assert!(open_file(&file).err().unwrap().contains("newer version"));
        let copy = open_file(&dir.join("backsaw-v3.db")).unwrap();
        assert_eq!(list(&copy, games).unwrap().len(), 1);
        drop(copy);
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn the_user_can_undo_an_import() {
        let dir = std::env::temp_dir().join(format!("backsaw-undo-test-{}", std::process::id()));
        let mut c = open_file(&dir.join("backsaw.db")).unwrap();
        assert!(undo_last_import(&mut c)
            .err()
            .unwrap()
            .contains("does not exist"));
        // A folder in the place of the copy exists, but it does not open.
        let copy = import_copy(&c).unwrap();
        std::fs::create_dir(&copy).unwrap();
        assert!(undo_last_import(&mut c)
            .err()
            .unwrap()
            .contains("cannot open"));
        std::fs::remove_dir(&copy).unwrap();
        add_backlog_named(&c, "Games");
        let books = r#"{"version":1,"backlogs":[{"name":"Books","entries":[]}]}"#;
        let names = |backlogs: Vec<Backlog>| backlogs[0].input.name.clone();
        assert_eq!(names(import(&mut c, books).unwrap()), "Books");
        // A file that fails does not replace the copy.
        assert!(import(&mut c, r#"{"backlogs":[{"name":" ","entries":[]}]}"#).is_err());
        assert_eq!(names(undo_last_import(&mut c).unwrap()), "Games");
        assert_eq!(names(undo_last_import(&mut c).unwrap()), "Books");
        drop(c);
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn a_failed_undo_keeps_the_copy() {
        let dir = std::env::temp_dir().join(format!("backsaw-copy-test-{}", std::process::id()));
        let mut c = open_file(&dir.join("backsaw.db")).unwrap();
        add_backlog_named(&c, "Games");
        // The broken reference makes only the commit fail, as a full disk can.
        c.execute_batch(
            "CREATE TABLE parent (id INTEGER PRIMARY KEY);
            CREATE TABLE child (id REFERENCES parent(id) DEFERRABLE INITIALLY DEFERRED);
            CREATE TRIGGER broken AFTER INSERT ON backlogs BEGIN INSERT INTO child VALUES (1); END",
        )
        .unwrap();
        let books = r#"{"version":1,"backlogs":[{"name":"Books","entries":[]}]}"#;
        assert!(import(&mut c, books).is_err());
        assert!(!import_copy(&c).unwrap().exists());

        c.execute_batch("INSERT INTO parent VALUES (1)").unwrap();
        import(&mut c, books).unwrap();
        c.execute_batch("PRAGMA foreign_keys = OFF; DELETE FROM parent; DELETE FROM child; PRAGMA foreign_keys = ON")
            .unwrap();
        assert!(undo_last_import(&mut c).is_err());
        let copy = std::fs::read_to_string(import_copy(&c).unwrap()).unwrap();
        assert!(copy.contains("Games"));
        drop(c);
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn a_newer_file_says_to_update() {
        let e = import(&mut conn(), r#"{"version":4,"lists":[]}"#).err();
        assert!(e.unwrap().contains("update the app"));
    }

    // Three entries, each one after the previous one.
    fn chain(c: &Connection) -> [i64; 3] {
        let games = add_backlog_named(c, "Games");
        let mut after = None;
        [(); 3].map(|()| {
            let id = insert(c, games, EntryInput { after, ..valid() })
                .unwrap()
                .id;
            after = Some(id);
            id
        })
    }

    fn afters(c: &Connection) -> Vec<Option<i64>> {
        let backlog = list_all_backlogs(c).unwrap()[0].id;
        list(c, backlog)
            .unwrap()
            .iter()
            .map(|e| e.input.after)
            .collect()
    }

    #[test]
    fn a_deleted_entry_leaves_the_others_in_order() {
        let mut c = conn();
        let [first, second, _] = chain(&c);
        remove_entries(&mut c, &[second]).unwrap();
        assert_eq!(afters(&c), [None, Some(first)]);
        remove_entries(&mut c, &[first]).unwrap();
        assert_eq!(afters(&c), [None]);

        let mut c = conn();
        let [first, second, _] = chain(&c);
        remove_entries(&mut c, &[first, second]).unwrap();
        assert_eq!(afters(&c), [None]);
    }

    #[test]
    fn the_order_survives_an_export_and_an_import() {
        let mut c = conn();
        let [first, second, _] = chain(&c);
        // The first one goes last, so that a position points forward in the file.
        let third = second + 1;
        c.execute_batch(&format!(
            "UPDATE entries SET after = NULL WHERE id = {second}; UPDATE entries SET after = {third} WHERE id = {first};"
        ))
        .unwrap();
        let json = export(&c).unwrap();
        import(&mut c, &json).unwrap();
        assert_eq!(export(&c).unwrap(), json);
        let new = afters(&c);
        assert!(new[0] > new[2] && new[1].is_none(), "{new:?}");
    }

    #[test]
    fn an_import_rejects_an_impossible_order() {
        assert!(verify_order(&[None, Some(0), Some(1)], 2).is_ok());
        assert!(verify_order(&[Some(0)], 0).unwrap_err().contains("itself"));
        assert!(verify_order(&[Some(1), Some(0)], 0).is_err());
        for position in [-1, 5] {
            assert!(verify_order(&[Some(position)], 0)
                .unwrap_err()
                .contains("not in the file"));
        }
    }
}
