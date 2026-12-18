use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{Manager, State};

pub struct Db(pub Mutex<Connection>);

#[derive(Serialize)]
pub struct Entry {
    pub id: i64,
    #[serde(flatten)]
    pub input: EntryInput,
}

#[derive(Serialize, Deserialize)]
struct EntryEnvelope {
    entries: Vec<EntryInput>,
}

#[derive(Deserialize, Serialize)]
pub struct EntryInput {
    pub title: String,
    pub rating: Option<i64>,
    pub status: String,
    pub score: f64,
    pub duration: i64,
    pub interest: String,
    pub comments: Option<String>,
}

impl EntryInput {
    fn verify(&self) -> Result<(), String> {
        if self.title.trim().is_empty() {
            return Err("title is required".to_string());
        }
        if let Some(r) = self.rating {
            if !(1..=7).contains(&r) {
                return Err(format!("invalid rating: {r}"));
            }
        }
        if !STATUSES.contains(&self.status.as_str()) {
            return Err(format!("invalid status: {}", self.status));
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
        Ok(())
    }
}

const STATUSES: &[&str] = &["pending", "active", "dropped", "finished", "completed"];
const INTERESTS: &[&str] = &["neutral", "high", "low"];

const SCHEMA: &str = "CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    rating INTEGER,
    status TEXT NOT NULL DEFAULT 'pending',
    score REAL NOT NULL,
    duration INTEGER NOT NULL,
    interest TEXT NOT NULL DEFAULT 'neutral',
    comments TEXT
)";

const SEED: &[(&str, f64, i64)] = &[
    ("The Pragmatic Programmer", 8.4, 12),
    ("Disco Elysium", 9.1, 25),
    ("Dune: Part Two", 8.0, 3),
    ("Hades", 8.7, 30),
    ("Project Hail Mary", 8.6, 16),
];

const INSERT: &str = "INSERT INTO entries (title, rating, status, score, duration, interest, comments) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)";

fn sql_err(e: rusqlite::Error) -> String {
    e.to_string()
}

fn insert(conn: &Connection, input: EntryInput) -> Result<Entry, String> {
    input.verify()?;
    conn.execute(
        INSERT,
        params![
            input.title,
            input.rating,
            input.status,
            input.score,
            input.duration,
            input.interest,
            input.comments
        ],
    )
    .map_err(sql_err)?;
    Ok(Entry {
        id: conn.last_insert_rowid(),
        input,
    })
}

fn init(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(SCHEMA).map_err(sql_err)?;
    let count: i64 = conn
        .query_row("SELECT COUNT(*) FROM entries", [], |r| r.get(0))
        .map_err(sql_err)?;
    if count == 0 {
        for (title, score, duration) in SEED {
            insert(
                conn,
                EntryInput {
                    title: title.to_string(),
                    rating: None,
                    status: "pending".to_string(),
                    score: *score,
                    duration: *duration,
                    interest: "neutral".to_string(),
                    comments: None,
                },
            )?;
        }
    }
    Ok(())
}

fn list(conn: &Connection) -> Result<Vec<Entry>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, title, rating, status, score, duration, interest, comments FROM entries",
        )
        .map_err(sql_err)?;
    let rows = stmt
        .query_map([], |r| {
            Ok(Entry {
                id: r.get(0)?,
                input: EntryInput {
                    title: r.get(1)?,
                    rating: r.get(2)?,
                    status: r.get(3)?,
                    score: r.get(4)?,
                    duration: r.get(5)?,
                    interest: r.get(6)?,
                    comments: r.get(7)?,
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
            "UPDATE entries SET title = ?2, rating = ?3, status = ?4, score = ?5, duration = ?6, interest = ?7, comments = ?8 WHERE id = ?1",
            params![
                id,
                input.title,
                input.rating,
                input.status,
                input.score,
                input.duration,
                input.interest,
                input.comments
            ],
        )
        .map_err(sql_err)?;
    if rows == 0 {
        return Err("entry not found".to_string());
    }
    Ok(Entry { id, input })
}

fn delete(conn: &Connection, id: i64) -> Result<(), String> {
    conn.execute("DELETE FROM entries WHERE id = ?1", params![id])
        .map_err(sql_err)?;
    Ok(())
}

fn import(conn: &mut Connection, json: &str) -> Result<Vec<Entry>, String> {
    let payload: EntryEnvelope =
        serde_json::from_str(json).map_err(|e| format!("invalid JSON: {e}"))?;
    let tx = conn.transaction().map_err(sql_err)?;
    tx.execute("DELETE FROM entries", []).map_err(sql_err)?;
    let inserted = payload
        .entries
        .into_iter()
        .map(|input| insert(&tx, input))
        .collect::<Result<Vec<_>, _>>()?;
    tx.commit().map_err(sql_err)?;
    Ok(inserted)
}

fn export(conn: &Connection) -> Result<String, String> {
    let entries = list(conn)?.into_iter().map(|e| e.input).collect();
    serde_json::to_string_pretty(&EntryEnvelope { entries }).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn init_db(db: State<'_, Db>) -> Result<(), String> {
    init(&*db.0.lock().map_err(|e| e.to_string())?)
}

#[tauri::command]
pub fn list_entries(db: State<'_, Db>) -> Result<Vec<Entry>, String> {
    list(&*db.0.lock().map_err(|e| e.to_string())?)
}

#[tauri::command]
pub fn add_entry(db: State<'_, Db>, input: EntryInput) -> Result<Entry, String> {
    insert(&*db.0.lock().map_err(|e| e.to_string())?, input)
}

#[tauri::command]
pub fn update_entry(db: State<'_, Db>, id: i64, input: EntryInput) -> Result<Entry, String> {
    update(&*db.0.lock().map_err(|e| e.to_string())?, id, input)
}

#[tauri::command]
pub fn delete_entry(db: State<'_, Db>, id: i64) -> Result<(), String> {
    delete(&*db.0.lock().map_err(|e| e.to_string())?, id)
}

#[tauri::command]
pub fn import_entries(db: State<'_, Db>, json: String) -> Result<Vec<Entry>, String> {
    import(&mut *db.0.lock().map_err(|e| e.to_string())?, &json)
}

#[tauri::command]
pub fn export_entries(db: State<'_, Db>) -> Result<String, String> {
    export(&*db.0.lock().map_err(|e| e.to_string())?)
}

pub fn open(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let dir = app.path().app_data_dir()?;
    std::fs::create_dir_all(&dir)?;
    let conn = Connection::open(dir.join("backlog.db"))?;
    app.manage(Db(Mutex::new(conn)));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn conn() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        c.execute_batch(SCHEMA).unwrap();
        c
    }

    fn valid() -> EntryInput {
        EntryInput {
            title: "Hades".to_string(),
            rating: Some(7),
            status: "pending".to_string(),
            score: 8.7,
            duration: 30,
            interest: "neutral".to_string(),
            comments: Some("great".to_string()),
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
        ];
        for input in invalid {
            assert!(input.verify().is_err());
        }
    }

    #[test]
    fn add_then_list_returns_entry() {
        let c = conn();
        let added = insert(&c, valid()).unwrap();
        let listed = list(&c).unwrap();
        assert_eq!(listed.len(), 1);
        assert_eq!(listed[0].id, added.id);
        assert_eq!(listed[0].input.title, "Hades");
        assert_eq!(listed[0].input.rating, Some(7));
    }

    #[test]
    fn update_missing_id_fails() {
        assert_eq!(
            update(&conn(), 99, valid()).err().unwrap(),
            "entry not found"
        );
    }

    #[test]
    fn failed_import_keeps_old_rows() {
        let mut c = conn();
        insert(&c, valid()).unwrap();
        assert!(import(&mut c, "not json").is_err());
        let bad_entry = r#"{"entries":[{"title":"A","rating":null,"status":"pending","score":1.0,"duration":1,"interest":"neutral","comments":null},{"title":"","rating":null,"status":"pending","score":1.0,"duration":1,"interest":"neutral","comments":null}]}"#;
        assert!(import(&mut c, bad_entry).is_err());
        let listed = list(&c).unwrap();
        assert_eq!(listed.len(), 1);
        assert_eq!(listed[0].input.title, "Hades");
    }

    #[test]
    fn export_then_import_round_trips() {
        let mut c = conn();
        insert(&c, valid()).unwrap();
        insert(
            &c,
            EntryInput {
                title: "Dune".into(),
                rating: None,
                comments: None,
                ..valid()
            },
        )
        .unwrap();
        let json = export(&c).unwrap();
        import(&mut c, &json).unwrap();
        assert_eq!(export(&c).unwrap(), json);
    }
}
