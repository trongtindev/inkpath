use std::sync::Mutex;

use tauri::Manager;

mod document;
mod editor;
mod error;
mod gcode;
mod machine;
mod overlay;
mod page;
mod settings;

fn log_plugin<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    #[cfg(debug_assertions)]
    let level = tauri_plugin_log::log::LevelFilter::Debug;
    #[cfg(not(debug_assertions))]
    let level = tauri_plugin_log::log::LevelFilter::Info;

    tauri_plugin_log::Builder::new()
        .level(level)
        .targets([tauri_plugin_log::Target::new(
            tauri_plugin_log::TargetKind::LogDir { file_name: None },
        )])
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(log_plugin())
        .invoke_handler(tauri::generate_handler![
            settings::boot,
            settings::get_settings,
            settings::save_settings,
            settings::settings_error_codes,
            machine::machine_options,
            page::page_options,
            document::document_error_codes,
            document::list_objects,
            document::add_text_object,
            document::update_object,
            document::delete_object,
            document::clone_object,
            document::set_selection,
            document::undo,
            document::redo,
            document::mark_history,
            document::bail_to_mark,
            gcode::firmware::gcode_error_codes,
            gcode::export_gcode,
            gcode::vectorize::get_text_outlines,
            gcode::font::list_fonts,
            gcode::hershey::list_hershey_fonts,
            gcode::thumb::thumbnail_bounds,
            overlay::overlay_error_codes,
            overlay::read_image_file,
        ])
        .setup(|app| {
            app.manage(Mutex::new(document::DocumentState::default()));
            app.manage(Mutex::new(gcode::font::init_font_db()));

            let window = app
                .get_webview_window("main")
                .expect("main window not found during setup");

            window.set_decorations(false)?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
