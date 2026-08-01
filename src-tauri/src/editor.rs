use serde::{Deserialize, Serialize};

/// How the drag-snap step is determined. `ZoomLevel` picks a "nice" step
/// (1/2/5 × 10^n) based on the current zoom so grid lines stay ~60px apart
/// — the pre-existing behavior. `FixedMm` uses a user-supplied fixed step
/// regardless of zoom. The frontend union is generated from this enum (see
// the module doc on `OriginCorner` in `machine.rs` for the per-variant
// rename rationale).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum SnapMode {
    #[serde(rename = "zoom-level")]
    #[default]
    ZoomLevel,
    #[serde(rename = "fixed-mm")]
    FixedMm,
}

/// Default fixed snap step in mm (used when `snap_mode` is `FixedMm`).
pub const SNAP_DEFAULT_STEP_MM: f64 = 1.0;
/// Default number of minor grid cells per major cell. 5 means a 5 mm
/// major line gets minor lines at every 1 mm.
pub const GRID_DEFAULT_MINOR_DIVISIONS: u32 = 5;

fn default_true() -> bool {
    true
}

fn default_snap_step_mm() -> f64 {
    SNAP_DEFAULT_STEP_MM
}

fn default_grid_minor_divisions() -> u32 {
    GRID_DEFAULT_MINOR_DIVISIONS
}

/// Editor-level preferences persisted as the `editor` field on `AppSettings`.
/// Add new editor preferences here with `#[serde(default)]`-resolving defaults
/// so older settings files on disk resolve cleanly.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct EditorPreferences {
    /// When true, clicking an object in the object list pans the editor
    /// canvas to center on that object.
    pub auto_center_on_select: bool,
    /// Master toggle for drag snapping. When false, objects move freely
    /// with no grid or object snapping.
    #[serde(default = "default_true")]
    pub snap_enabled: bool,
    /// When true, dragging also snaps to other objects' origin points
    /// (in addition to grid lines) when the pointer is close enough.
    #[serde(default)]
    pub snap_to_objects: bool,
    /// How the grid snap step is determined — see `SnapMode`.
    #[serde(default)]
    pub snap_mode: SnapMode,
    /// Fixed snap step in mm (used when `snap_mode` is `FixedMm`).
    #[serde(default = "default_snap_step_mm")]
    pub snap_step_mm: f64,
    /// When true, the canvas grid draws dimmed minor lines between major
    /// lines at `major_step / grid_minor_divisions`.
    #[serde(default)]
    pub grid_minor_lines_enabled: bool,
    /// Number of minor cells per major grid cell. E.g. 5 with a 5 mm major
    /// step draws minor lines every 1 mm.
    #[serde(default = "default_grid_minor_divisions")]
    pub grid_minor_divisions: u32,
}

impl Default for EditorPreferences {
    fn default() -> Self {
        Self {
            auto_center_on_select: false,
            snap_enabled: true,
            snap_to_objects: false,
            snap_mode: SnapMode::default(),
            snap_step_mm: SNAP_DEFAULT_STEP_MM,
            grid_minor_lines_enabled: false,
            grid_minor_divisions: GRID_DEFAULT_MINOR_DIVISIONS,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_snap_enabled_with_zoom_level_mode() {
        let prefs = EditorPreferences::default();
        assert!(prefs.snap_enabled);
        assert!(!prefs.snap_to_objects);
        assert_eq!(prefs.snap_mode, SnapMode::ZoomLevel);
        assert_eq!(prefs.snap_step_mm, SNAP_DEFAULT_STEP_MM);
        assert!(!prefs.grid_minor_lines_enabled);
        assert_eq!(prefs.grid_minor_divisions, GRID_DEFAULT_MINOR_DIVISIONS);
    }

    #[test]
    fn snap_mode_serializes_to_kebab_case() {
        assert_eq!(
            serde_json::to_string(&SnapMode::ZoomLevel).unwrap(),
            "\"zoom-level\""
        );
        assert_eq!(
            serde_json::to_string(&SnapMode::FixedMm).unwrap(),
            "\"fixed-mm\""
        );
    }

    #[test]
    fn editor_preferences_default_round_trip() {
        let prefs = EditorPreferences::default();
        let json = serde_json::to_value(&prefs).unwrap();
        assert_eq!(
            json,
            serde_json::json!({
                "autoCenterOnSelect": false,
                "snapEnabled": true,
                "snapToObjects": false,
                "snapMode": "zoom-level",
                "snapStepMm": SNAP_DEFAULT_STEP_MM,
                "gridMinorLinesEnabled": false,
                "gridMinorDivisions": GRID_DEFAULT_MINOR_DIVISIONS,
            })
        );
    }

    #[test]
    fn resolves_missing_editor_section_from_older_file() {
        // A settings file written before `editor` existed on `AppSettings` -
        // additive fields resolve via `#[serde(default)]`, no migration arm.
        let json = r#"{"schemaVersion": 1, "machine": {}}"#;
        let value: serde_json::Value = serde_json::from_str(json).unwrap();
        let prefs: EditorPreferences = serde_json::from_value(
            value
                .get("editor")
                .cloned()
                .unwrap_or(serde_json::Value::Object(serde_json::Map::new())),
        )
        .unwrap();
        assert!(!prefs.auto_center_on_select);
        assert!(prefs.snap_enabled);
        assert_eq!(prefs.snap_mode, SnapMode::ZoomLevel);
    }

    #[test]
    fn resolves_partial_editor_section_with_field_defaults() {
        // A file written before the snap/grid fields existed — only
        // `autoCenterOnSelect` is present. Missing fields must resolve to
        // their field-level defaults, not the type's `Default` (which would
        // give `snap_step_mm = 0.0`, `grid_minor_divisions = 0`).
        let json = r#"{"autoCenterOnSelect": true}"#;
        let prefs: EditorPreferences = serde_json::from_str(json).unwrap();
        assert!(prefs.auto_center_on_select);
        assert!(prefs.snap_enabled);
        assert_eq!(prefs.snap_step_mm, SNAP_DEFAULT_STEP_MM);
        assert_eq!(prefs.grid_minor_divisions, GRID_DEFAULT_MINOR_DIVISIONS);
    }
}
