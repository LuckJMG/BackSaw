use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{Manager, State};

pub struct Db(pub Mutex<Connection>);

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
}

impl BacklogInput {
    fn verify(&self) -> Result<(), String> {
        if self.name.trim().is_empty() {
            return Err("name is required".to_string());
        }
        Ok(())
    }
}

#[derive(Serialize, Deserialize)]
struct FileEnvelope {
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
    pub score: f64,
    pub duration: i64,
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
}

impl EntryInput {
    fn verify(&self) -> Result<(), String> {
        if self.title.trim().is_empty() {
            return Err("title is required".to_string());
        }
        let ratings = self.earlier.iter().map(|run| run.rating);
        for r in ratings.chain([self.rating]).flatten() {
            if !(1..=7).contains(&r) {
                return Err(format!("invalid rating: {r}"));
            }
        }
        if !STATUSES.contains(&self.status.as_str()) {
            return Err(format!("invalid status: {}", self.status));
        }
        for run in &self.earlier {
            if !ENDED_STATUSES.contains(&run.status.as_str()) {
                return Err(format!("invalid status of an earlier run: {}", run.status));
            }
        }
        if self.score <= 0.0 {
            return Err("score must be positive".to_string());
        }
        if self.duration <= 0 {
            return Err("duration must be positive".to_string());
        }
        if !INTERESTS.contains(&self.interest.as_str()) {
            return Err(format!("invalid interest: {}", self.interest));
        }
        let run_dates = self.earlier.iter().flat_map(|r| [&r.started, &r.ended]);
        for date in [&self.added, &self.started, &self.ended]
            .into_iter()
            .chain(run_dates)
            .flatten()
        {
            if !is_date(date) {
                return Err(format!("invalid date: {date}"));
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

// SQLite ignores the foreign_keys pragma inside a transaction, so keep it outside one.
const SCHEMA: &str = "PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS backlogs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    unit TEXT,
    icon TEXT,
    -- The text that a review starts with.
    template TEXT,
    position INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    backlog_id INTEGER NOT NULL REFERENCES backlogs(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    rating INTEGER,
    status TEXT NOT NULL DEFAULT 'pending',
    score REAL NOT NULL,
    duration INTEGER NOT NULL,
    interest TEXT NOT NULL DEFAULT 'neutral',
    review TEXT,
    added TEXT,
    started TEXT,
    ended TEXT,
    -- JSON, because the app always reads and writes the runs with their entry.
    earlier TEXT NOT NULL DEFAULT '[]'
)";

const INSERT: &str = "INSERT INTO entries (backlog_id, title, rating, status, score, duration, interest, review, added, started, ended, earlier) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)";

fn sql_err(e: rusqlite::Error) -> String {
    e.to_string()
}

fn runs_to_json(runs: &[Run]) -> Result<String, String> {
    serde_json::to_string(runs).map_err(|e| e.to_string())
}

fn runs_from_json(json: &str) -> rusqlite::Result<Vec<Run>> {
    serde_json::from_str(json).map_err(|e| {
        rusqlite::Error::FromSqlConversionFailure(11, rusqlite::types::Type::Text, Box::new(e))
    })
}

fn name_err(e: rusqlite::Error) -> String {
    match e {
        rusqlite::Error::SqliteFailure(f, _)
            if f.extended_code.get() == rusqlite::ffi::SQLITE_CONSTRAINT_UNIQUE =>
        {
            "a backlog with this name already exists".to_string()
        }
        e => sql_err(e),
    }
}

fn insert(conn: &Connection, backlog_id: i64, input: EntryInput) -> Result<Entry, String> {
    input.verify()?;
    conn.execute(
        INSERT,
        params![
            backlog_id,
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
            runs_to_json(&input.earlier)?
        ],
    )
    .map_err(sql_err)?;
    Ok(Entry {
        id: conn.last_insert_rowid(),
        input,
    })
}

fn init(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(SCHEMA).map_err(sql_err)
}

fn list_all_backlogs(conn: &Connection) -> Result<Vec<Backlog>, String> {
    let mut stmt = conn
        .prepare("SELECT id, name, unit, icon, template FROM backlogs ORDER BY position, id")
        .map_err(sql_err)?;
    let rows = stmt
        .query_map([], |r| {
            Ok(Backlog {
                id: r.get(0)?,
                input: BacklogInput {
                    name: r.get(1)?,
                    unit: r.get(2)?,
                    icon: r.get(3)?,
                    template: r.get(4)?,
                },
            })
        })
        .map_err(sql_err)?;
    rows.collect::<Result<Vec<_>, _>>().map_err(sql_err)
}

fn insert_backlog(conn: &Connection, input: BacklogInput) -> Result<Backlog, String> {
    input.verify()?;
    conn.execute(
        "INSERT INTO backlogs (name, unit, icon, template, position) VALUES (?1, ?2, ?3, ?4, (SELECT COALESCE(MAX(position), 0) + 1 FROM backlogs))",
        params![input.name, input.unit, input.icon, input.template],
    )
    .map_err(name_err)?;
    Ok(Backlog {
        id: conn.last_insert_rowid(),
        input,
    })
}

fn rename_backlog(conn: &Connection, id: i64, input: BacklogInput) -> Result<Backlog, String> {
    input.verify()?;
    let rows = conn
        .execute(
            "UPDATE backlogs SET name = ?2, unit = ?3, icon = ?4, template = ?5 WHERE id = ?1",
            params![id, input.name, input.unit, input.icon, input.template],
        )
        .map_err(name_err)?;
    if rows == 0 {
        return Err("backlog not found".to_string());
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
    let mut stmt = conn
        .prepare(
            "SELECT id, title, rating, status, score, duration, interest, review, added, started, ended, earlier FROM entries WHERE backlog_id = ?1 ORDER BY id",
        )
        .map_err(sql_err)?;
    let rows = stmt
        .query_map([backlog_id], |r| {
            Ok(Entry {
                id: r.get(0)?,
                input: EntryInput {
                    title: r.get(1)?,
                    rating: r.get(2)?,
                    status: r.get(3)?,
                    score: r.get(4)?,
                    duration: r.get(5)?,
                    interest: r.get(6)?,
                    review: r.get(7)?,
                    added: r.get(8)?,
                    started: r.get(9)?,
                    ended: r.get(10)?,
                    earlier: runs_from_json(&r.get::<_, String>(11)?)?,
                },
            })
        })
        .map_err(sql_err)?;
    rows.collect::<Result<Vec<_>, _>>().map_err(sql_err)
}

fn update(conn: &Connection, id: i64, input: EntryInput) -> Result<Entry, String> {
    input.verify()?;
    let rows = conn
        .execute(
            "UPDATE entries SET title = ?2, rating = ?3, status = ?4, score = ?5, duration = ?6, interest = ?7, review = ?8, added = ?9, started = ?10, ended = ?11, earlier = ?12 WHERE id = ?1",
            params![
                id,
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
                runs_to_json(&input.earlier)?
            ],
        )
        .map_err(sql_err)?;
    if rows == 0 {
        return Err("entry not found".to_string());
    }
    Ok(Entry { id, input })
}

fn update_all(conn: &mut Connection, entries: Vec<Entry>) -> Result<(), String> {
    let tx = conn.transaction().map_err(sql_err)?;
    for entry in entries {
        update(&tx, entry.id, entry.input)?;
    }
    tx.commit().map_err(sql_err)
}

fn delete_all(conn: &mut Connection, ids: &[i64]) -> Result<(), String> {
    let tx = conn.transaction().map_err(sql_err)?;
    for id in ids {
        tx.execute("DELETE FROM entries WHERE id = ?1", params![id])
            .map_err(sql_err)?;
    }
    tx.commit().map_err(sql_err)
}

fn import(conn: &mut Connection, json: &str) -> Result<Vec<Backlog>, String> {
    let payload: FileEnvelope =
        serde_json::from_str(json).map_err(|e| format!("invalid JSON: {e}"))?;
    let tx = conn.transaction().map_err(sql_err)?;
    // The cascade deletes the entries.
    tx.execute("DELETE FROM backlogs", []).map_err(sql_err)?;
    let mut inserted = Vec::new();
    for FileBacklog { backlog, entries } in payload.backlogs {
        let backlog = insert_backlog(&tx, backlog)?;
        for input in entries {
            insert(&tx, backlog.id, input)?;
        }
        inserted.push(backlog);
    }
    tx.commit().map_err(sql_err)?;
    Ok(inserted)
}

fn export(conn: &Connection) -> Result<String, String> {
    let backlogs = list_all_backlogs(conn)?
        .into_iter()
        .map(|b| {
            Ok(FileBacklog {
                entries: list(conn, b.id)?.into_iter().map(|e| e.input).collect(),
                backlog: b.input,
            })
        })
        .collect::<Result<Vec<_>, String>>()?;
    serde_json::to_string_pretty(&FileEnvelope { backlogs }).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn init_db(db: State<'_, Db>) -> Result<(), String> {
    init(&*db.0.lock().map_err(|e| e.to_string())?)
}

#[tauri::command]
pub fn list_backlogs(db: State<'_, Db>) -> Result<Vec<Backlog>, String> {
    list_all_backlogs(&*db.0.lock().map_err(|e| e.to_string())?)
}

#[tauri::command]
pub fn add_backlog(db: State<'_, Db>, input: BacklogInput) -> Result<Backlog, String> {
    insert_backlog(&*db.0.lock().map_err(|e| e.to_string())?, input)
}

#[tauri::command]
pub fn update_backlog(db: State<'_, Db>, id: i64, input: BacklogInput) -> Result<Backlog, String> {
    rename_backlog(&*db.0.lock().map_err(|e| e.to_string())?, id, input)
}

#[tauri::command]
pub fn reorder_backlogs(db: State<'_, Db>, ids: Vec<i64>) -> Result<(), String> {
    order_backlogs(&mut *db.0.lock().map_err(|e| e.to_string())?, &ids)
}

#[tauri::command]
pub fn delete_backlog(db: State<'_, Db>, id: i64) -> Result<(), String> {
    remove_backlog(&*db.0.lock().map_err(|e| e.to_string())?, id)
}

#[tauri::command]
pub fn list_entries(db: State<'_, Db>, backlog_id: i64) -> Result<Vec<Entry>, String> {
    list(&*db.0.lock().map_err(|e| e.to_string())?, backlog_id)
}

#[tauri::command]
pub fn add_entry(db: State<'_, Db>, backlog_id: i64, input: EntryInput) -> Result<Entry, String> {
    insert(&*db.0.lock().map_err(|e| e.to_string())?, backlog_id, input)
}

#[tauri::command]
pub fn update_entries(db: State<'_, Db>, entries: Vec<Entry>) -> Result<(), String> {
    update_all(&mut *db.0.lock().map_err(|e| e.to_string())?, entries)
}

#[tauri::command]
pub fn delete_entries(db: State<'_, Db>, ids: Vec<i64>) -> Result<(), String> {
    delete_all(&mut *db.0.lock().map_err(|e| e.to_string())?, &ids)
}

#[tauri::command]
pub fn import_backlogs(db: State<'_, Db>, json: String) -> Result<Vec<Backlog>, String> {
    import(&mut *db.0.lock().map_err(|e| e.to_string())?, &json)
}

#[tauri::command]
pub fn export_backlogs(db: State<'_, Db>) -> Result<String, String> {
    export(&*db.0.lock().map_err(|e| e.to_string())?)
}

pub fn open(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let dir = app.path().app_data_dir()?;
    std::fs::create_dir_all(&dir)?;
    let conn = Connection::open(dir.join("backsaw.db"))?;
    app.manage(Db(Mutex::new(conn)));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn conn() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        init(&c).unwrap();
        c
    }

    fn named(name: &str) -> BacklogInput {
        BacklogInput {
            name: name.to_string(),
            unit: Some("hours".to_string()),
            icon: Some("puzzle".to_string()),
            template: Some("## Story".to_string()),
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
            score: 8.7,
            duration: 30,
            interest: "neutral".to_string(),
            review: Some("great".to_string()),
            added: Some("2024-03-15".to_string()),
            started: Some("2024-03".to_string()),
            ended: Some("2024".to_string()),
            earlier: vec![run()],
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
                score: 0.0,
                ..valid()
            },
            EntryInput {
                duration: 0,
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
        assert_eq!(listed[0].input.earlier[0].ended.as_deref(), Some("2019"));
        assert!(list(&c, books).unwrap().is_empty());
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
            "name is required"
        );
        let duplicate = "a backlog with this name already exists";
        assert_eq!(insert_backlog(&c, named("games")).err().unwrap(), duplicate);
        assert_eq!(
            rename_backlog(&c, books, named("GAMES")).err().unwrap(),
            duplicate
        );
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
        assert_eq!(update(&c, 99, valid()).err().unwrap(), "entry not found");
        assert_eq!(
            rename_backlog(&c, 99, named("Games")).err().unwrap(),
            "backlog not found"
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
        assert!(update_all(&mut c, vec![changed(id), changed(99)]).is_err());
        assert_eq!(list(&c, games).unwrap()[0].input.status, "pending");
        update_all(&mut c, vec![changed(id)]).unwrap();
        assert_eq!(list(&c, games).unwrap()[0].input.status, "active");
    }

    #[test]
    fn delete_all_deletes_only_its_entries() {
        let mut c = conn();
        let games = add_backlog_named(&c, "Games");
        let ids: Vec<i64> = (0..3)
            .map(|_| insert(&c, games, valid()).unwrap().id)
            .collect();
        delete_all(&mut c, &ids[..2]).unwrap();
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
            "a backlog with this name already exists"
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
}
