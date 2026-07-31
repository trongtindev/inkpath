use tauri::Manager;

mod machine;
mod settings;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            settings::boot,
            settings::get_settings,
            settings::save_settings,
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
