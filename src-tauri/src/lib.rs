mod db;
mod window_size;

use tauri::webview::PageLoadEvent;
use tauri::{Manager, RunEvent, WindowEvent};

// The Quit item of macOS ends the app at once. This one closes the window,
// so that the frontend saves the last changes first.
#[cfg(target_os = "macos")]
fn quit_through_window(app: &tauri::AppHandle) -> tauri::Result<()> {
    use tauri::menu::{Menu, MenuItem};

    let menu = Menu::default(app)?;
    // Quit is the last item of the first menu.
    if let Some(first) = menu.items()?.first().and_then(|item| item.as_submenu()) {
        first.remove_at(first.items()?.len() - 1)?;
        first.append(&MenuItem::with_id(
            app,
            "quit",
            "Quit BackSaw",
            true,
            Some("Cmd+Q"),
        )?)?;
    }
    app.set_menu(menu)?;
    app.on_menu_event(|app, event| {
        if event.id() == "quit" {
            for window in app.webview_windows().values() {
                let _ = window.close();
            }
        }
    });
    Ok(())
}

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
            #[cfg(target_os = "macos")]
            quit_through_window(app.handle())?;
            for window in app.webview_windows().values() {
                // On Wayland, Tauri adds a tall GTK bar. Without it, the desktop draws its own.
                #[cfg(target_os = "linux")]
                gtk::prelude::GtkWindowExt::set_titlebar(
                    &window.gtk_window()?,
                    None::<&gtk::Widget>,
                );
                window_size::restore(window)?;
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
