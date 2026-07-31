use serde::{Deserialize, Serialize};

/// Which corner of the bed is GCode origin (0, 0). The frontend never
/// hand-declares this union - `src/lib/machine/types.ts` re-exports the
/// generated binding in `src/generated/` (see AGENTS.md's "Generated
/// TypeScript bindings"), so this enum is the sole source of truth.
// Each variant has an explicit `#[serde(rename)]` rather than a single
// `#[serde(rename_all = "kebab-case")]`: tauri-typegen's vanilla-TS
// generator doesn't apply rename_all's PascalCase->kebab-case conversion
// to enum variants (only explicit per-variant rename), so the generated
// union in src/generated/types.ts would otherwise silently drift from the
// actual wire values and break deserialization.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum OriginCorner {
    #[serde(rename = "back-left")]
    BackLeft,
    #[serde(rename = "back-right")]
    BackRight,
    #[serde(rename = "front-left")]
    FrontLeft,
    #[serde(rename = "front-right")]
    FrontRight,
}

impl Default for OriginCorner {
    fn default() -> Self {
        OriginCorner::BackLeft
    }
}

impl OriginCorner {
    pub const ALL: [OriginCorner; 4] = [
        OriginCorner::BackLeft,
        OriginCorner::BackRight,
        OriginCorner::FrontLeft,
        OriginCorner::FrontRight,
    ];

    pub fn label(&self) -> &'static str {
        match self {
            OriginCorner::BackLeft => "Back-left",
            OriginCorner::BackRight => "Back-right",
            OriginCorner::FrontLeft => "Front-left",
            OriginCorner::FrontRight => "Front-right",
        }
    }
}

/// Which GCode dialect the plotter's controller speaks. The frontend union
/// type is generated from this enum (see the module doc comment on
/// `OriginCorner` above for the mechanism). Each variant has a corresponding
/// profile class on the frontend (`src/lib/gcode/firmware/`) that future
/// GCode generation dispatches to for firmware-specific overrides.
// See the comment on `OriginCorner` above for why each variant has an
// explicit rename instead of `#[serde(rename_all = "kebab-case")]`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Firmware {
    #[serde(rename = "grbl")]
    Grbl,
    #[serde(rename = "klipper")]
    Klipper,
    #[serde(rename = "marlin")]
    Marlin,
    #[serde(rename = "custom")]
    Custom,
}

impl Default for Firmware {
    fn default() -> Self {
        Firmware::Grbl
    }
}

impl Firmware {
    pub const ALL: [Firmware; 4] = [Firmware::Grbl, Firmware::Klipper, Firmware::Marlin, Firmware::Custom];

    pub fn label(&self) -> &'static str {
        match self {
            Firmware::Grbl => "Grbl",
            Firmware::Klipper => "Klipper",
            Firmware::Marlin => "Marlin",
            Firmware::Custom => "Custom",
        }
    }
}

/// Plotter bed configuration. Owned by the backend as part of `AppSettings`
/// - the frontend only holds a read-through view of this plus its own
/// settings-dialog open/closed UI state.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct MachineSettings {
    pub bed_width_mm: f64,
    pub bed_height_mm: f64,
    pub origin_corner: OriginCorner,
    /// Offset in mm from `origin_corner`, measured inward along each axis,
    /// to the plotter's actual physical zero (GCode 0,0). Lets the origin
    /// sit away from the bed corner - including outside the bed rect
    /// entirely (negative or beyond bed size) - for machines whose travel
    /// area is larger than the bed.
    pub origin_offset_x_mm: f64,
    pub origin_offset_y_mm: f64,
    pub firmware: Firmware,
    pub gcode_macros: GcodeMacros,
}

impl Default for MachineSettings {
    fn default() -> Self {
        Self {
            bed_width_mm: 300.0,
            bed_height_mm: 300.0,
            origin_corner: OriginCorner::default(),
            origin_offset_x_mm: 0.0,
            origin_offset_y_mm: 0.0,
            firmware: Firmware::default(),
            gcode_macros: GcodeMacros::default(),
        }
    }
}

/// User-authored raw GCode snippets injected at fixed points in a future
/// generation pipeline (see `src/lib/gcode/firmware/` on the frontend for
/// the intended consumer once generation exists). Each field is verbatim
/// GCode text with no templating - the hook name alone determines when it
/// runs.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct GcodeMacros {
    /// Runs once, after homing/units setup, before the first move.
    pub job_start: String,
    /// Runs once, after the last move, before the program ends.
    pub job_end: String,
    /// Runs before each pen-down move (before a path starts drawing).
    pub before_pen_down: String,
    /// Runs after each pen-up move, before traveling to the next path.
    pub after_pen_up: String,
    /// Runs when switching pens or colors (e.g. pause for a manual swap).
    pub tool_change: String,
    /// Raw GCode that lowers the pen, overriding the firmware profile's
    /// built-in pen-down command. There is no built-in command for
    /// `Firmware::Custom`, so this is required in that case; for the other
    /// firmwares it's an optional override of their default.
    pub pen_down_command: String,
    /// Raw GCode that raises the pen, overriding the firmware profile's
    /// built-in pen-up command. Same required-for-custom/optional-otherwise
    /// rule as `pen_down_command`.
    pub pen_up_command: String,
}

impl Default for GcodeMacros {
    fn default() -> Self {
        Self {
            job_start: String::new(),
            job_end: String::new(),
            before_pen_down: String::new(),
            after_pen_up: String::new(),
            tool_change: String::new(),
            pen_down_command: String::new(),
            pen_up_command: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OriginCornerOption {
    pub value: OriginCorner,
    pub label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FirmwareOption {
    pub value: Firmware,
    pub label: String,
}

/// Option lists for the `MachineSettingsDialog` dropdowns. Rust owns the
/// display label alongside the value it labels - rather than the frontend
/// hand-declaring its own `Record<OriginCorner, string>` that could drift
/// from this enum - so adding/removing a variant here is the only place
/// that needs to change; `src/lib/machine/options.ts` just renders whatever
/// this returns.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MachineOptions {
    pub origin_corners: Vec<OriginCornerOption>,
    pub firmwares: Vec<FirmwareOption>,
}

#[tauri::command]
pub fn machine_options() -> MachineOptions {
    MachineOptions {
        origin_corners: OriginCorner::ALL
            .iter()
            .map(|value| OriginCornerOption { value: *value, label: value.label().to_string() })
            .collect(),
        firmwares: Firmware::ALL
            .iter()
            .map(|value| FirmwareOption { value: *value, label: value.label().to_string() })
            .collect(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Locks in the exact wire values the frontend's generated `OriginCorner`/
    /// `Firmware` unions must match. Guards against reintroducing
    /// `#[serde(rename_all = "kebab-case")]` in place of the per-variant
    /// renames above, which would silently desync src/generated/types.ts
    /// from what's actually sent over the wire (see the comment on
    /// `OriginCorner`).
    #[test]
    fn origin_corner_serializes_to_kebab_case() {
        assert_eq!(serde_json::to_string(&OriginCorner::BackLeft).unwrap(), "\"back-left\"");
        assert_eq!(serde_json::to_string(&OriginCorner::BackRight).unwrap(), "\"back-right\"");
        assert_eq!(serde_json::to_string(&OriginCorner::FrontLeft).unwrap(), "\"front-left\"");
        assert_eq!(serde_json::to_string(&OriginCorner::FrontRight).unwrap(), "\"front-right\"");
    }

    #[test]
    fn firmware_serializes_to_lowercase() {
        assert_eq!(serde_json::to_string(&Firmware::Grbl).unwrap(), "\"grbl\"");
        assert_eq!(serde_json::to_string(&Firmware::Klipper).unwrap(), "\"klipper\"");
        assert_eq!(serde_json::to_string(&Firmware::Marlin).unwrap(), "\"marlin\"");
        assert_eq!(serde_json::to_string(&Firmware::Custom).unwrap(), "\"custom\"");
    }

    /// Locks in the camelCase field names `GcodeMacros` serializes to, since
    /// the frontend's generated type must match these exactly.
    #[test]
    fn gcode_macros_default_to_empty_strings_with_camel_case_keys() {
        let json = serde_json::to_value(GcodeMacros::default()).unwrap();
        assert_eq!(
            json,
            serde_json::json!({
                "jobStart": "",
                "jobEnd": "",
                "beforePenDown": "",
                "afterPenUp": "",
                "toolChange": "",
                "penDownCommand": "",
                "penUpCommand": "",
            })
        );
    }

    #[test]
    fn machine_options_covers_every_variant_with_a_label() {
        let options = machine_options();
        assert_eq!(options.origin_corners.len(), OriginCorner::ALL.len());
        assert_eq!(options.firmwares.len(), Firmware::ALL.len());
        assert!(options.origin_corners.iter().all(|o| !o.label.is_empty()));
        assert!(options.firmwares.iter().all(|f| !f.label.is_empty()));
    }
}
