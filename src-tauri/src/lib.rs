mod db;
mod window_size;

use tauri::{Manager, RunEvent, WindowEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut context = tauri::generate_context!();
    if cfg!(debug_assertions) {
        // The identifier names the data folder, so development never touches the real backlogs.
        context.config_mut().identifier.push_str(".dev");
    }
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            db::open(app)?;
            for window in app.webview_windows().values() {
                // On Wayland, Tauri adds a tall GTK bar. Without it, the desktop draws its own.
                #[cfg(target_os = "linux")]
                gtk::prelude::GtkWindowExt::set_titlebar(
                    &window.gtk_window()?,
                    None::<&gtk::Widget>,
                );
                window_size::restore(window)?;
                window.show()?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db::init_db,
            db::list_backlogs,
            db::add_backlog,
            db::update_backlog,
            db::reorder_backlogs,
            db::delete_backlog,
            db::list_entries,
            db::add_entry,
            db::update_entries,
            db::delete_entries,
            db::import_backlogs,
            db::export_backlogs
        ])
        .build(context)
        .expect("error while running tauri application")
        .run(|app, event| {
            // On macOS, Cmd+Q exits with no request to close the window.
            let closes = matches!(
                event,
                RunEvent::Exit
                    | RunEvent::WindowEvent {
                        event: WindowEvent::CloseRequested { .. },
                        ..
                    }
            );
            if closes {
                for window in app.webview_windows().values() {
                    // A lost size is not worth an error while the app closes.
                    let _ = window_size::save(window);
                }
            }
        });
}
