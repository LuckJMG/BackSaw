use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::{LogicalSize, Manager, WebviewWindow};

#[derive(Deserialize, Serialize)]
struct Saved {
    // The width and the height while the window is not maximized.
    size: Option<(f64, f64)>,
    maximized: bool,
}

fn file(window: &WebviewWindow) -> tauri::Result<PathBuf> {
    Ok(window.path().app_data_dir()?.join("window.json"))
}

fn read(window: &WebviewWindow) -> Option<Saved> {
    let json = std::fs::read_to_string(file(window).ok()?).ok()?;
    serde_json::from_str(&json).ok()
}

// Without a saved size, the window keeps the one from tauri.conf.json.
pub fn restore(window: &WebviewWindow) -> tauri::Result<()> {
    let Some(saved) = read(window) else {
        return Ok(());
    };
    if let Some((width, height)) = saved.size {
        window.set_size(LogicalSize::new(width, height))?;
    }
    if saved.maximized {
        window.maximize()?;
    }
    Ok(())
}

pub fn save(window: &WebviewWindow) -> Result<(), Box<dyn std::error::Error>> {
    // On Windows, a minimized window has a size of 0.
    if window.is_minimized()? {
        return Ok(());
    }
    let maximized = window.is_maximized()?;
    let size = if maximized {
        read(window).and_then(|saved| saved.size)
    } else {
        let scale = window.scale_factor()?;
        Some(window.inner_size()?.to_logical::<f64>(scale).into())
    };
    let json = serde_json::to_string(&Saved { size, maximized })?;
    std::fs::write(file(window)?, json)?;
    Ok(())
}
