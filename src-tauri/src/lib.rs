mod db;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| db::open(app))
        .invoke_handler(tauri::generate_handler![
            db::init_db,
            db::list_backlogs,
            db::add_backlog,
            db::update_backlog,
            db::delete_backlog,
            db::list_entries,
            db::add_entry,
            db::update_entry,
            db::delete_entry,
            db::import_backlogs,
            db::export_backlogs
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
