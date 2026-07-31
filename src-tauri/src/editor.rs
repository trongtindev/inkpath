use serde::{Deserialize, Serialize};

/// Editor-level preferences persisted as the `editor` field on `AppSettings`.
/// Add new editor preferences here with `#[serde(default)]`-resolving defaults
/// so older settings files on disk resolve cleanly.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct EditorPreferences {
    /// When true, clicking an object in the object list pans the editor
    /// canvas to center on that object.
    pub auto_center_on_select: bool,
}

impl Default for EditorPreferences {
    fn default() -> Self {
        Self {
            auto_center_on_select: false,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_auto_center_off() {
        let prefs = EditorPreferences::default();
        assert!(!prefs.auto_center_on_select);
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
    }
}
