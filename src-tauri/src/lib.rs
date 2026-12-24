mod db;
mod window_size;

use tauri::webview::PageLoadEvent;
use tauri::{Manager, RunEvent, WindowEvent};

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
            for window in app.webview_windows().values() {
                // On Wayland, Tauri adds a tall GTK bar. Without it, the desktop draws its own.
                #[cfg(target_os = "linux")]
                gtk::prelude::GtkWindowExt::set_titlebar(
                    &window.gtk_window()?,
                    None::<&gtk::Widget>,
                );
                // A lost size must not stop the start of the app.
                let _ = window_size::restore(window);
            }
            Ok(())
        })
        .on_page_load(|webview, payload| {
            // Before the page loads, the window would show a white background.
            if payload.event() == PageLoadEvent::Finished {
                let _ = webview.window().show();
            }
        })
        .invoke_handler(tauri::generate_handler![
            db::init_db,
            db::list_backlogs,
            db::add_backlog,
            db::update_backlog,
            db::reorder_backlogs,
            db::delete_backlog,
            db::list_entries,
            db::list_recommenders,
            db::add_entry,
            db::update_entries,
            db::delete_entries,
            db::import_backlogs,
            db::can_undo_import,
            db::undo_import,
            db::export_backlogs
        ])
        .build(context)
        .expect("error while running tauri application")
        .run(|app, event| {
            // On macOS, Quit in the Dock exits with no request to close the window.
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
