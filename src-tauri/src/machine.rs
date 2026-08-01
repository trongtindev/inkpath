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
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum OriginCorner {
    #[serde(rename = "back-left")]
    #[default]
    BackLeft,
    #[serde(rename = "back-right")]
    BackRight,
    #[serde(rename = "front-left")]
    FrontLeft,
    #[serde(rename = "front-right")]
    FrontRight,
}

impl OriginCorner {
    pub const ALL: [OriginCorner; 4] = [
        OriginCorner::BackLeft,
        OriginCorner::BackRight,
        OriginCorner::FrontLeft,
        OriginCorner::FrontRight,
    ];
}

/// Which GCode dialect the plotter's controller speaks. The frontend union
/// type is generated from this enum (see the module doc comment on
/// `OriginCorner` above for the mechanism). Firmware dialect differences are
/// handled by the `FirmwareGcodeProfile` trait in `gcode/firmware.rs`
/// (Rust, not frontend).
// See the comment on `OriginCorner` above for why each variant has an
// explicit rename instead of `#[serde(rename_all = "kebab-case")]`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum Firmware {
    #[serde(rename = "grbl")]
    #[default]
    Grbl,
    #[serde(rename = "klipper")]
    Klipper,
    #[serde(rename = "marlin")]
    Marlin,
    #[serde(rename = "custom")]
    Custom,
}

impl Firmware {
    pub const ALL: [Firmware; 4] = [
        Firmware::Grbl,
        Firmware::Klipper,
        Firmware::Marlin,
        Firmware::Custom,
    ];

    pub fn as_str(&self) -> &'static str {
        match self {
            Firmware::Grbl => "grbl",
            Firmware::Klipper => "klipper",
            Firmware::Marlin => "marlin",
            Firmware::Custom => "custom",
        }
    }
}

/// How the pen is lifted off the page. Separate from `Firmware` because the
/// pen-lift mechanism is a physical property of the plotter, not a property
/// of the GCode dialect — a Klipper 3D printer with a pen on the Z-axis uses
/// universal `G0 Z` moves, not a Klipper-specific servo command. The
/// `FirmwareGcodeProfile` trait in `gcode/firmware.rs` dispatches on this to
/// derive pen up/down commands; `PenLiftKind::Custom` has no derived default,
/// so the user must supply `gcodeMacros.penDownCommand`/`penUpCommand`.
// See the comment on `OriginCorner` above for why each variant has an
// explicit rename instead of `#[serde(rename_all = "kebab-case")]`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum PenLiftKind {
    #[serde(rename = "z-axis")]
    #[default]
    ZAxis,
    #[serde(rename = "servo")]
    Servo,
    #[serde(rename = "custom")]
    Custom,
}

impl PenLiftKind {
    pub const ALL: [PenLiftKind; 3] = [PenLiftKind::ZAxis, PenLiftKind::Servo, PenLiftKind::Custom];
}

/// Servo angle range in degrees. Physical servo range, not user-configurable.
pub const SERVO_ANGLE_MIN: f64 = 0.0;
pub const SERVO_ANGLE_MAX: f64 = 180.0;

/// Default chord-deviation tolerance (mm) for bezier flattening.
pub const FLATTEN_DEFAULT_TOLERANCE_MM: f64 = 0.05;
/// Default decimal places for GCode coordinate output.
pub const GCODE_COORD_PRECISION_DEFAULT: usize = 3;
/// Default thumbnail edge size in pixels. Matches the large preview size
/// Orca Slicer/PrusaSlicer emit, which Mainsail/Fluidd display in their
/// job list.
pub const THUMBNAIL_DEFAULT_SIZE_PX: u32 = 220;
/// Default bed dimensions in mm. A common mid-size DIY/CNC plotter bed.
pub const BED_DEFAULT_WIDTH_MM: f64 = 300.0;
pub const BED_DEFAULT_HEIGHT_MM: f64 = 300.0;
/// Default travel (pen-up) velocity in mm/s.
pub const TRAVEL_VELOCITY_DEFAULT_MM_S: f64 = 50.0;
/// Default draw (pen-down) velocity in mm/s.
pub const DRAW_VELOCITY_DEFAULT_MM_S: f64 = 30.0;
/// Default acceleration in mm/s^2.
pub const ACCELERATION_DEFAULT_MM_S2: f64 = 500.0;

// --- PenLiftConfig defaults ---
pub const PEN_LIFT_DEFAULT_Z_DOWN_MM: f64 = 0.0;
pub const PEN_LIFT_DEFAULT_Z_UP_MM: f64 = 5.0;
pub const PEN_LIFT_DEFAULT_Z_OFFSET_MM: f64 = 0.0;
pub const PEN_LIFT_DEFAULT_SERVO_PIN: u32 = 0;
pub const PEN_LIFT_DEFAULT_SERVO_DOWN_ANGLE: f64 = 90.0;
pub const PEN_LIFT_DEFAULT_SERVO_UP_ANGLE: f64 = 0.0;

// --- PenConfig defaults ---
pub const PEN_DEFAULT_NIB_SIZE_MM: f64 = 0.5;

// --- MachineSettings output defaults ---
/// Default text content for new text objects.
pub const DEFAULT_TEXT: &str = "Text";
/// Default font family for new text objects.
pub const DEFAULT_FONT_FAMILY: &str = "Arial";
/// Default font size in mm for new text objects.
pub const DEFAULT_FONT_SIZE_MM: f64 = 10.0;
/// Default clone offset in mm.
pub const DEFAULT_CLONE_OFFSET_MM: f64 = 10.0;
/// Default thumbnail embedding toggle.
pub const DEFAULT_EMBED_THUMBNAIL: bool = true;

/// Pen-lift mechanism configuration. Owns the pen up/down *content* — the
/// `FirmwareGcodeProfile` trait owns the *syntax* (servo command format per
/// firmware). ZAxis is the default and works on any GCode firmware out of the
/// box, including Klipper 3D printers with a pen on the Z-axis.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PenLiftConfig {
    pub kind: PenLiftKind,
    pub z_down_mm: f64,
    pub z_up_mm: f64,
    /// Added to both `z_down_mm` and `z_up_mm` when emitting ZAxis pen-lift
    /// commands. Lets the user shift the entire Z range without retuning
    /// `z_down_mm`/`z_up_mm` individually (e.g. a bed-leveling offset or
    /// a toolholder height difference).
    pub z_offset_mm: f64,
    pub servo_pin: u32,
    pub servo_down_angle: f64,
    pub servo_up_angle: f64,
}

impl Default for PenLiftConfig {
    fn default() -> Self {
        Self {
            kind: PenLiftKind::ZAxis,
            z_down_mm: PEN_LIFT_DEFAULT_Z_DOWN_MM,
            z_up_mm: PEN_LIFT_DEFAULT_Z_UP_MM,
            z_offset_mm: PEN_LIFT_DEFAULT_Z_OFFSET_MM,
            servo_pin: PEN_LIFT_DEFAULT_SERVO_PIN,
            servo_down_angle: PEN_LIFT_DEFAULT_SERVO_DOWN_ANGLE,
            servo_up_angle: PEN_LIFT_DEFAULT_SERVO_UP_ANGLE,
        }
    }
}

/// Pen configuration. `nib_size_mm` drives hatch-fill line spacing (distance
/// between parallel scan lines when filling closed contours via
/// `gcode/fill.rs`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PenConfig {
    pub nib_size_mm: f64,
}

impl Default for PenConfig {
    fn default() -> Self {
        Self {
            nib_size_mm: PEN_DEFAULT_NIB_SIZE_MM,
        }
    }
}

/// Plotter bed configuration. Owned by the backend as part of `AppSettings`;
/// the frontend only holds a read-through view of this plus its own
/// settings-dialog open/closed UI state.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct MachineSettings {
    pub bed_width_mm: f64,
    pub bed_height_mm: f64,
    pub origin_corner: OriginCorner,
    pub firmware: Firmware,
    pub gcode_macros: GcodeMacros,
    pub travel_velocity_mm_s: f64,
    pub draw_velocity_mm_s: f64,
    pub acceleration_mm_s2: f64,
    pub pen_lift: PenLiftConfig,
    pub pen: PenConfig,
    pub flatten_tolerance_mm: f64,
    pub gcode_coord_precision: usize,
    pub default_text: String,
    pub default_font_family: String,
    pub default_font_size_mm: f64,
    pub clone_offset_mm: f64,
    /// Whether to embed a base64-encoded PNG thumbnail in the GCode
    /// header. Mainsail/Fluidd read the `; thumbnail begin` block to
    /// show a preview in their job list. Disabled for controllers that
    /// don't support it or when the user prefers a smaller file.
    pub embed_thumbnail: bool,
    /// Edge size in pixels for the embedded thumbnail (square). Clamped
    /// to [`THUMBNAIL_MIN_SIZE_PX`]..=[`THUMBNAIL_MAX_SIZE_PX`] at export
    /// time.
    pub thumbnail_size_px: u32,
}

impl Default for MachineSettings {
    fn default() -> Self {
        Self {
            bed_width_mm: BED_DEFAULT_WIDTH_MM,
            bed_height_mm: BED_DEFAULT_HEIGHT_MM,
            origin_corner: OriginCorner::default(),
            firmware: Firmware::default(),
            gcode_macros: GcodeMacros::default(),
            travel_velocity_mm_s: TRAVEL_VELOCITY_DEFAULT_MM_S,
            draw_velocity_mm_s: DRAW_VELOCITY_DEFAULT_MM_S,
            acceleration_mm_s2: ACCELERATION_DEFAULT_MM_S2,
            pen_lift: PenLiftConfig::default(),
            pen: PenConfig::default(),
            flatten_tolerance_mm: FLATTEN_DEFAULT_TOLERANCE_MM,
            gcode_coord_precision: GCODE_COORD_PRECISION_DEFAULT,
            default_text: DEFAULT_TEXT.to_string(),
            default_font_family: DEFAULT_FONT_FAMILY.to_string(),
            default_font_size_mm: DEFAULT_FONT_SIZE_MM,
            clone_offset_mm: DEFAULT_CLONE_OFFSET_MM,
            embed_thumbnail: DEFAULT_EMBED_THUMBNAIL,
            thumbnail_size_px: THUMBNAIL_DEFAULT_SIZE_PX,
        }
    }
}

/// User-authored raw GCode snippets injected at fixed points in the
/// generation pipeline (see `src-tauri/src/gcode/format.rs`). Each field
/// is verbatim GCode text with no templating - the hook name alone
/// determines when it runs.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
#[derive(Default)]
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
    /// Raw GCode that lowers the pen, overriding the pen-lift mechanism's
    /// derived default (see `PenLiftConfig` + `FirmwareGcodeProfile` in
    /// `gcode/firmware.rs`); `PenLiftKind::Custom` has no default, so these
    /// are required in that case. For the other mechanisms it's an optional
    /// override of their derived default.
    pub pen_down_command: String,
    /// Raw GCode that raises the pen, overriding the pen-lift mechanism's
    /// derived default. Same required-for-custom/optional-otherwise rule as
    /// `pen_down_command`.
    pub pen_up_command: String,
}

/// Value lists for the `MachineSettingsDialog` dropdowns. Rust remains the
/// single source of truth for which variants exist (adding/removing a
/// variant here is the only place that needs to change), but display
/// labels are not shipped from here - `src/lib/machine/options.ts` resolves
/// each value to a translated label via i18n instead, so all user-facing
/// text stays in one place (see AGENTS.md's "Internationalization" section).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MachineOptions {
    pub origin_corners: Vec<OriginCorner>,
    pub firmwares: Vec<Firmware>,
    pub pen_lifts: Vec<PenLiftKind>,
}

#[tauri::command]
pub fn machine_options() -> MachineOptions {
    MachineOptions {
        origin_corners: OriginCorner::ALL.to_vec(),
        firmwares: Firmware::ALL.to_vec(),
        pen_lifts: PenLiftKind::ALL.to_vec(),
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
        assert_eq!(
            serde_json::to_string(&OriginCorner::BackLeft).unwrap(),
            "\"back-left\""
        );
        assert_eq!(
            serde_json::to_string(&OriginCorner::BackRight).unwrap(),
            "\"back-right\""
        );
        assert_eq!(
            serde_json::to_string(&OriginCorner::FrontLeft).unwrap(),
            "\"front-left\""
        );
        assert_eq!(
            serde_json::to_string(&OriginCorner::FrontRight).unwrap(),
            "\"front-right\""
        );
    }

    #[test]
    fn firmware_serializes_to_lowercase() {
        assert_eq!(serde_json::to_string(&Firmware::Grbl).unwrap(), "\"grbl\"");
        assert_eq!(
            serde_json::to_string(&Firmware::Klipper).unwrap(),
            "\"klipper\""
        );
        assert_eq!(
            serde_json::to_string(&Firmware::Marlin).unwrap(),
            "\"marlin\""
        );
        assert_eq!(
            serde_json::to_string(&Firmware::Custom).unwrap(),
            "\"custom\""
        );
    }

    #[test]
    fn pen_lift_kind_serializes_to_kebab_case() {
        assert_eq!(
            serde_json::to_string(&PenLiftKind::ZAxis).unwrap(),
            "\"z-axis\""
        );
        assert_eq!(
            serde_json::to_string(&PenLiftKind::Servo).unwrap(),
            "\"servo\""
        );
        assert_eq!(
            serde_json::to_string(&PenLiftKind::Custom).unwrap(),
            "\"custom\""
        );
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
    fn machine_options_covers_every_variant() {
        let options = machine_options();
        assert_eq!(options.origin_corners.len(), OriginCorner::ALL.len());
        assert_eq!(options.firmwares.len(), Firmware::ALL.len());
        assert_eq!(options.pen_lifts.len(), PenLiftKind::ALL.len());
    }
}
