use serde::{Deserialize, Serialize};

/// ISO 216 A-series page sizes, plus a user-defined `Custom` variant whose
/// dimensions come from `PageSetup::custom_width_mm` /
/// `custom_height_mm`. Each variant has an explicit `#[serde(rename)]` for
/// the same reason as `OriginCorner`/`Firmware` in `machine.rs`:
/// tauri-typegen's plain-TS generator doesn't apply `rename_all`'s case
/// conversion to enum variants.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PageSize {
    #[serde(rename = "a0")]
    A0,
    #[serde(rename = "a1")]
    A1,
    #[serde(rename = "a2")]
    A2,
    #[serde(rename = "a3")]
    A3,
    #[serde(rename = "a4")]
    A4,
    #[serde(rename = "a5")]
    A5,
    #[serde(rename = "a6")]
    A6,
    #[serde(rename = "custom")]
    Custom,
}

impl PageSize {
    pub const ALL: [PageSize; 8] = [
        PageSize::A0,
        PageSize::A1,
        PageSize::A2,
        PageSize::A3,
        PageSize::A4,
        PageSize::A5,
        PageSize::A6,
        PageSize::Custom,
    ];

    /// Returns `(width_mm, height_mm)` for this size. `Custom` uses the
    /// provided `custom_width` / `custom_height`; presets ignore them.
    pub fn dimensions_mm(self, custom_width: f32, custom_height: f32) -> (f32, f32) {
        match self {
            PageSize::A0 => (841.0, 1189.0),
            PageSize::A1 => (594.0, 841.0),
            PageSize::A2 => (420.0, 594.0),
            PageSize::A3 => (297.0, 420.0),
            PageSize::A4 => (210.0, 297.0),
            PageSize::A5 => (148.0, 210.0),
            PageSize::A6 => (105.0, 148.0),
            PageSize::Custom => (custom_width, custom_height),
        }
    }
}

/// A single entry in the `page_options()` list — the variant plus its
/// preset dimensions (0.0, 0.0 for `Custom`, which uses the user's
/// custom fields instead).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PageSizeOption {
    pub size: PageSize,
    pub width_mm: f32,
    pub height_mm: f32,
}

/// Page/media setup persisted as the `page_setup` field on `AppSettings`.
/// `custom_width_mm` / `custom_height_mm` are only used when `page_size`
/// is `Custom`, but are always present so the UI can round-trip them
/// without losing the user's values when switching between preset and
/// custom. `page_offset_x_mm` / `page_offset_y_mm` position the page
/// origin on the bed (measured inward from `MachineSettings::origin_corner`
/// along each axis). The offset is a visual guide only — `EditorCanvas`
/// and `Ruler` account for it when placing the page rect and tick labels,
/// but it does NOT enter GCode. Objects are placed in bed-space already,
/// so the bed corner is always the GCode origin (0,0).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PageSetup {
    pub page_size: PageSize,
    pub custom_width_mm: f32,
    pub custom_height_mm: f32,
    pub page_offset_x_mm: f64,
    pub page_offset_y_mm: f64,
}

fn default_page_size() -> PageSize {
    PageSize::A4
}

fn default_custom_width() -> f32 {
    210.0
}

fn default_custom_height() -> f32 {
    297.0
}

impl Default for PageSetup {
    fn default() -> Self {
        Self {
            page_size: default_page_size(),
            custom_width_mm: default_custom_width(),
            custom_height_mm: default_custom_height(),
            page_offset_x_mm: 0.0,
            page_offset_y_mm: 0.0,
        }
    }
}

/// Returns every `PageSize` variant with its preset dimensions, for the
/// Page Setup dialog's dropdown. Same "expose every variant via a real
/// command" pattern as `machine_options`.
#[tauri::command]
pub fn page_options() -> Vec<PageSizeOption> {
    PageSize::ALL
        .iter()
        .map(|&s| {
            let (w, h) = s.dimensions_mm(0.0, 0.0);
            PageSizeOption {
                size: s,
                width_mm: w,
                height_mm: h,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn page_size_serializes_to_kebab_case() {
        assert_eq!(serde_json::to_string(&PageSize::A0).unwrap(), "\"a0\"");
        assert_eq!(serde_json::to_string(&PageSize::A1).unwrap(), "\"a1\"");
        assert_eq!(serde_json::to_string(&PageSize::A2).unwrap(), "\"a2\"");
        assert_eq!(serde_json::to_string(&PageSize::A3).unwrap(), "\"a3\"");
        assert_eq!(serde_json::to_string(&PageSize::A4).unwrap(), "\"a4\"");
        assert_eq!(serde_json::to_string(&PageSize::A5).unwrap(), "\"a5\"");
        assert_eq!(serde_json::to_string(&PageSize::A6).unwrap(), "\"a6\"");
        assert_eq!(
            serde_json::to_string(&PageSize::Custom).unwrap(),
            "\"custom\""
        );
    }

    #[test]
    fn page_options_covers_every_variant() {
        assert_eq!(page_options().len(), PageSize::ALL.len());
    }

    #[test]
    fn preset_dimensions_match_iso_216() {
        assert_eq!(PageSize::A0.dimensions_mm(0.0, 0.0), (841.0, 1189.0));
        assert_eq!(PageSize::A1.dimensions_mm(0.0, 0.0), (594.0, 841.0));
        assert_eq!(PageSize::A2.dimensions_mm(0.0, 0.0), (420.0, 594.0));
        assert_eq!(PageSize::A3.dimensions_mm(0.0, 0.0), (297.0, 420.0));
        assert_eq!(PageSize::A4.dimensions_mm(0.0, 0.0), (210.0, 297.0));
        assert_eq!(PageSize::A5.dimensions_mm(0.0, 0.0), (148.0, 210.0));
        assert_eq!(PageSize::A6.dimensions_mm(0.0, 0.0), (105.0, 148.0));
    }

    #[test]
    fn custom_uses_custom_fields() {
        assert_eq!(PageSize::Custom.dimensions_mm(100.0, 200.0), (100.0, 200.0));
    }

    #[test]
    fn defaults_to_a4() {
        let setup = PageSetup::default();
        assert_eq!(setup.page_size, PageSize::A4);
        assert_eq!(setup.custom_width_mm, 210.0);
        assert_eq!(setup.custom_height_mm, 297.0);
        assert_eq!(setup.page_offset_x_mm, 0.0);
        assert_eq!(setup.page_offset_y_mm, 0.0);
    }

    #[test]
    fn resolves_missing_page_setup_from_older_file() {
        let json = r#"{"schemaVersion": 1, "machine": {}}"#;
        let value: serde_json::Value = serde_json::from_str(json).unwrap();
        let setup: PageSetup = serde_json::from_value(
            value
                .get("pageSetup")
                .cloned()
                .unwrap_or(serde_json::Value::Object(serde_json::Map::new())),
        )
        .unwrap();
        assert_eq!(setup.page_size, PageSize::A4);
        assert_eq!(setup.custom_width_mm, 210.0);
        assert_eq!(setup.custom_height_mm, 297.0);
        assert_eq!(setup.page_offset_x_mm, 0.0);
        assert_eq!(setup.page_offset_y_mm, 0.0);
    }
}
