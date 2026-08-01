use std::path::PathBuf;

use crate::error::{AppError, ErrorCode};
use crate::editor::EditorPreferences;
use crate::machine::MachineSettings;
use crate::page::PageSetup;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::{AppHandle, Manager};

const SETTINGS_FILE_NAME: &str = "settings.json";

/// Identifies a class of settings-domain failure the frontend can translate
/// and display, without the backend ever shipping English text itself.
/// Owned here, not in `error.rs` - only this module's own logic knows what
/// these mean; `error.rs` just provides the generic `AppError<C>` envelope
/// any domain plugs its own code enum into via `ErrorCode`. Each variant
/// has an explicit `#[serde(rename)]` for the same reason as
/// `OriginCorner`/`Firmware` in `machine.rs`: tauri-typegen's plain-TS
/// generator doesn't apply `rename_all`'s case conversion to enum variants.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub enum SettingsErrorCode {
    #[serde(rename = "config-dir-resolve-failed")]
    ConfigDirResolveFailed,
    #[serde(rename = "settings-read-failed")]
    SettingsReadFailed,
    #[serde(rename = "settings-dir-create-failed")]
    SettingsDirCreateFailed,
    #[serde(rename = "settings-serialize-failed")]
    SettingsSerializeFailed,
    #[serde(rename = "settings-write-failed")]
    SettingsWriteFailed,
}

impl ErrorCode for SettingsErrorCode {}

impl SettingsErrorCode {
    pub const ALL: [SettingsErrorCode; 5] = [
        SettingsErrorCode::ConfigDirResolveFailed,
        SettingsErrorCode::SettingsReadFailed,
        SettingsErrorCode::SettingsDirCreateFailed,
        SettingsErrorCode::SettingsSerializeFailed,
        SettingsErrorCode::SettingsWriteFailed,
    ];
}

/// Exists solely so tauri-typegen - which only introspects `Ok` return
/// types, never `Err` - emits `SettingsErrorCode` into
/// `src/generated/types.ts`. Same "expose every variant via a real command"
/// trick `machine_options` uses for `OriginCorner`/`Firmware`.
#[tauri::command]
pub fn settings_error_codes() -> Vec<SettingsErrorCode> {
    SettingsErrorCode::ALL.to_vec()
}

/// Current on-disk schema version. Bump this and add a migration arm in
/// `migrate_value` below whenever `AppSettings` changes shape in a way
/// older files can't just be defaulted into (renamed/removed/restructured
/// fields). Purely additive fields don't need a bump - `#[serde(default)]`
/// on the struct already resolves those.
pub const CURRENT_SCHEMA_VERSION: u32 = 1;

/// App-wide preferences, persisted to disk and shared across features.
/// Other features add their own preference sections here as fields (each
/// should have a sensible `Default` so older settings files on disk
/// resolve cleanly instead of failing to parse). The frontend's
/// `AppSettings` type (`src/lib/settings/types.ts`) is generated from this
/// struct rather than hand-mirrored - see AGENTS.md's "Generated
/// TypeScript bindings".
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct AppSettings {
    pub schema_version: u32,
    pub machine: MachineSettings,
    pub editor: EditorPreferences,
    pub page_setup: PageSetup,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            schema_version: CURRENT_SCHEMA_VERSION,
            machine: MachineSettings::default(),
            editor: EditorPreferences::default(),
            page_setup: PageSetup::default(),
        }
    }
}

fn settings_path(app: &AppHandle) -> Result<PathBuf, AppError<SettingsErrorCode>> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| AppError::from_source(SettingsErrorCode::ConfigDirResolveFailed, e))?;
    Ok(dir.join(SETTINGS_FILE_NAME))
}

/// Walks a raw JSON settings value forward from whatever version it was
/// written at up to `CURRENT_SCHEMA_VERSION`, one step at a time. Each match
/// arm below should transform the value from that version to the next and
/// return the version it produced; add new arms for future schema changes
/// rather than editing old ones, so the migration history stays intact.
fn migrate_value(mut value: Value) -> Value {
    let mut version = value
        .get("schemaVersion")
        .and_then(Value::as_u64)
        .unwrap_or(0) as u32;

    while version < CURRENT_SCHEMA_VERSION {
        version = match version {
            // 1 => { ...migrate `value` from v1 to v2 in place...; 2 }
            _ => {
                // Unknown or pre-versioning file: nothing we can safely
                // migrate field-by-field, so stop here and let the
                // `#[serde(default)]` resolve step below fill in the rest.
                CURRENT_SCHEMA_VERSION
            }
        };
    }

    if let Value::Object(map) = &mut value {
        map.insert("schemaVersion".into(), Value::from(CURRENT_SCHEMA_VERSION));
    }

    value
}

/// Parses raw settings bytes into `AppSettings`, migrating older schema
/// versions and falling back to defaults for anything that still can't be
/// understood (corrupt file, unexpected types, hand-edited garbage). A
/// preferences file we can't parse should never block boot.
fn resolve_settings(raw: &str) -> AppSettings {
    let Ok(value) = serde_json::from_str::<Value>(raw) else {
        return AppSettings::default();
    };

    serde_json::from_value(migrate_value(value)).unwrap_or_default()
}

pub(crate) fn read_settings_from_disk(app: &AppHandle) -> Result<AppSettings, AppError<SettingsErrorCode>> {
    let path = settings_path(app)?;

    if !path.exists() {
        return Ok(AppSettings::default());
    }

    let raw = std::fs::read_to_string(&path)
        .map_err(|e| AppError::from_source(SettingsErrorCode::SettingsReadFailed, e))?;
    Ok(resolve_settings(&raw))
}

fn write_settings_to_disk(
    app: &AppHandle,
    settings: &AppSettings,
) -> Result<(), AppError<SettingsErrorCode>> {
    let path = settings_path(app)?;

    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| AppError::from_source(SettingsErrorCode::SettingsDirCreateFailed, e))?;
    }

    let raw = serde_json::to_string_pretty(settings)
        .map_err(|e| AppError::from_source(SettingsErrorCode::SettingsSerializeFailed, e))?;
    std::fs::write(&path, raw)
        .map_err(|e| AppError::from_source(SettingsErrorCode::SettingsWriteFailed, e))
}

/// Runs once at app startup, before the frontend loads any preferences:
/// resolves (and migrates, if needed) whatever settings file is on disk and
/// writes the normalized result back, so every later read/write during this
/// session is already on the current schema.
#[tauri::command]
pub fn boot(app: AppHandle) -> Result<(), AppError<SettingsErrorCode>> {
    let settings = read_settings_from_disk(&app)?;
    write_settings_to_disk(&app, &settings)
}

/// Returns the resolved app settings. Call after `boot` on startup, or any
/// time a feature needs the current preferences.
#[tauri::command]
pub fn get_settings(app: AppHandle) -> Result<AppSettings, AppError<SettingsErrorCode>> {
    read_settings_from_disk(&app)
}

/// Persists updated settings to disk. Callers should send the full
/// `AppSettings` object (as returned by `get_settings`) with their changes
/// applied, not a partial patch.
#[tauri::command]
pub fn save_settings(
    app: AppHandle,
    settings: AppSettings,
) -> Result<AppSettings, AppError<SettingsErrorCode>> {
    write_settings_to_disk(&app, &settings)?;
    Ok(settings)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn settings_error_code_serializes_to_kebab_case() {
        assert_eq!(
            serde_json::to_string(&SettingsErrorCode::ConfigDirResolveFailed).unwrap(),
            "\"config-dir-resolve-failed\""
        );
        assert_eq!(
            serde_json::to_string(&SettingsErrorCode::SettingsReadFailed).unwrap(),
            "\"settings-read-failed\""
        );
        assert_eq!(
            serde_json::to_string(&SettingsErrorCode::SettingsDirCreateFailed).unwrap(),
            "\"settings-dir-create-failed\""
        );
        assert_eq!(
            serde_json::to_string(&SettingsErrorCode::SettingsSerializeFailed).unwrap(),
            "\"settings-serialize-failed\""
        );
        assert_eq!(
            serde_json::to_string(&SettingsErrorCode::SettingsWriteFailed).unwrap(),
            "\"settings-write-failed\""
        );
    }

    #[test]
    fn settings_error_codes_covers_every_variant() {
        assert_eq!(settings_error_codes().len(), SettingsErrorCode::ALL.len());
    }

    #[test]
    fn resolves_missing_file_to_defaults() {
        let settings = resolve_settings("{}");
        assert_eq!(settings.schema_version, CURRENT_SCHEMA_VERSION);
    }

    #[test]
    fn falls_back_to_defaults_on_corrupt_json() {
        let settings = resolve_settings("not json");
        assert_eq!(settings.schema_version, CURRENT_SCHEMA_VERSION);
    }

    #[test]
    fn falls_back_to_defaults_on_wrong_types() {
        let settings = resolve_settings(r#"{"schemaVersion": "not-a-number"}"#);
        assert_eq!(settings.schema_version, CURRENT_SCHEMA_VERSION);
    }

    #[test]
    fn preserves_current_version_round_trip() {
        let raw = serde_json::to_string(&AppSettings::default()).unwrap();
        let settings = resolve_settings(&raw);
        assert_eq!(settings.schema_version, CURRENT_SCHEMA_VERSION);
    }

    #[test]
    fn defaults_machine_origin_to_back_left() {
        let settings = resolve_settings("{}");
        assert_eq!(settings.machine.origin_corner, crate::machine::OriginCorner::BackLeft);
    }

    #[test]
    fn fills_in_machine_settings_missing_from_an_older_file() {
        // A file written before `machine` existed on `AppSettings` - additive
        // fields like this resolve via `#[serde(default)]`, no migration
        // arm needed.
        let settings = resolve_settings(r#"{"schemaVersion": 1}"#);
        assert_eq!(settings.machine.bed_width_mm, 300.0);
        assert_eq!(settings.machine.bed_height_mm, 300.0);
        assert_eq!(settings.machine.origin_corner, crate::machine::OriginCorner::BackLeft);
        assert_eq!(settings.machine.origin_offset_x_mm, 0.0);
        assert_eq!(settings.machine.origin_offset_y_mm, 0.0);
        assert_eq!(settings.machine.firmware, crate::machine::Firmware::Grbl);
        assert_eq!(settings.machine.travel_velocity_mm_s, 50.0);
        assert_eq!(settings.machine.draw_velocity_mm_s, 30.0);
        assert_eq!(settings.machine.acceleration_mm_s2, 500.0);
        assert_eq!(settings.machine.pen_lift.kind, crate::machine::PenLiftKind::ZAxis);
        assert_eq!(settings.machine.pen_lift.z_down_mm, 0.0);
        assert_eq!(settings.machine.pen_lift.z_up_mm, 5.0);
        assert_eq!(settings.machine.pen_lift.z_offset_mm, 0.0);
        assert_eq!(settings.machine.pen.nib_size_mm, 0.5);
        assert_eq!(settings.machine.flatten_tolerance_mm, 0.05);
        assert_eq!(settings.machine.gcode_coord_precision, 3);
        assert_eq!(settings.machine.default_text, "Text");
        assert_eq!(settings.machine.default_font_size_mm, 10.0);
        assert_eq!(settings.machine.clone_offset_mm, 10.0);
        assert!(settings.machine.embed_thumbnail);
        assert_eq!(settings.machine.thumbnail_size_px, crate::machine::THUMBNAIL_DEFAULT_SIZE_PX);
    }
}
