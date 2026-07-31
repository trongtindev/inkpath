use std::sync::Mutex;

use fontdb::Database;
use serde::Serialize;
use tauri::State;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FontInfo {
    pub family: String,
}

pub fn init_font_db() -> Database {
    let mut db = Database::new();
    db.load_system_fonts();
    db
}

#[tauri::command]
pub fn list_fonts(db: State<'_, Mutex<Database>>) -> Vec<FontInfo> {
    let db = db.lock().expect("fontdb mutex poisoned");
    let mut families: std::collections::BTreeSet<String> = Default::default();
    for face in db.faces() {
        if let Some((name, _)) = face.families.first() {
            families.insert(name.clone());
        }
    }
    families
        .into_iter()
        .map(|family| FontInfo { family })
        .collect()
}
