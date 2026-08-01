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
}

/// Which GCode dialect the plotter's controller speaks. The frontend union
/// type is generated from this enum (see the module doc comment on
/// `OriginCorner` above for the mechanism). Firmware dialect differences are
/// handled by the `FirmwareGcodeProfile` trait in `gcode/firmware.rs`
/// (Rust, not frontend).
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
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PenLiftKind {
    #[serde(rename = "z-axis")]
    ZAxis,
    #[serde(rename = "servo")]
    Servo,
    #[serde(rename = "custom")]
    Custom,
}

impl Default for PenLiftKind {
    fn default() -> Self {
        PenLiftKind::ZAxis
    }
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
            z_down_mm: 0.0,
            z_up_mm: 5.0,
            z_offset_mm: 0.0,
            servo_pin: 0,
            servo_down_angle: 90.0,
            servo_up_angle: 0.0,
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
        Self { nib_size_mm: 0.5 }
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
    pub travel_velocity_mm_s: f64,
    pub draw_velocity_mm_s: f64,
    pub acceleration_mm_s2: f64,
    pub pen_lift: PenLiftConfig,
    pub pen: PenConfig,
    pub flatten_tolerance_mm: f64,
    pub gcode_coord_precision: usize,
    pub default_text: String,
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
            bed_width_mm: 300.0,
            bed_height_mm: 300.0,
            origin_corner: OriginCorner::default(),
            origin_offset_x_mm: 0.0,
            origin_offset_y_mm: 0.0,
            firmware: Firmware::default(),
            gcode_macros: GcodeMacros::default(),
            travel_velocity_mm_s: 50.0,
            draw_velocity_mm_s: 30.0,
            acceleration_mm_s2: 500.0,
            pen_lift: PenLiftConfig::default(),
            pen: PenConfig::default(),
            flatten_tolerance_mm: FLATTEN_DEFAULT_TOLERANCE_MM,
            gcode_coord_precision: GCODE_COORD_PRECISION_DEFAULT,
            default_text: "Text".to_string(),
            default_font_size_mm: 10.0,
            clone_offset_mm: 10.0,
            embed_thumbnail: true,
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

    #[test]
    fn pen_lift_kind_serializes_to_kebab_case() {
        assert_eq!(serde_json::to_string(&PenLiftKind::ZAxis).unwrap(), "\"z-axis\"");
        assert_eq!(serde_json::to_string(&PenLiftKind::Servo).unwrap(), "\"servo\"");
        assert_eq!(serde_json::to_string(&PenLiftKind::Custom).unwrap(), "\"custom\"");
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
