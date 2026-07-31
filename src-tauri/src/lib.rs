use tauri::Manager;

mod error;
mod machine;
mod settings;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

/// `tracing`'s `log` feature (see `Cargo.toml`) redirects every
/// `tracing::error!`/etc. call (e.g. `AppError::from_source` in `error.rs`)
/// into the `log` facade, which this plugin's `fern` backend picks up and
/// writes to the OS log directory - so backend failures are diagnosable
/// after the fact instead of only reaching the frontend as a bare code.
fn log_plugin<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    #[cfg(debug_assertions)]
    let level = tauri_plugin_log::log::LevelFilter::Debug;
    #[cfg(not(debug_assertions))]
    let level = tauri_plugin_log::log::LevelFilter::Info;

    tauri_plugin_log::Builder::new()
        .level(level)
        .targets([tauri_plugin_log::Target::new(tauri_plugin_log::TargetKind::LogDir { file_name: None })])
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(log_plugin())
        .invoke_handler(tauri::generate_handler![
            greet,
            settings::boot,
            settings::get_settings,
            settings::save_settings,
            settings::settings_error_codes,
            machine::machine_options,
        ])
        .setup(|app| {
            let window = app
                .get_webview_window("main")
                .expect("main window not found during setup");

            // Custom titlebar (AppTitleBar) replaces the OS chrome, so drop it here.
            window.set_decorations(false)?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
