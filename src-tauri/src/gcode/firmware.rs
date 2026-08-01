use crate::error::ErrorCode;
use crate::machine::{Firmware, PenLiftConfig, PenLiftKind, SERVO_ANGLE_MAX, SERVO_ANGLE_MIN};
use serde::Serialize;

pub const GRBL_SPINDLE_SPEED_MIN: f64 = 0.0;
pub const GRBL_SPINDLE_SPEED_MAX: f64 = 1000.0;

fn servo_angle_to_speed(angle: f64) -> f64 {
    let range = SERVO_ANGLE_MAX - SERVO_ANGLE_MIN;
    let speed_range = GRBL_SPINDLE_SPEED_MAX - GRBL_SPINDLE_SPEED_MIN;
    GRBL_SPINDLE_SPEED_MIN + (angle - SERVO_ANGLE_MIN) / range * speed_range
}

pub trait FirmwareGcodeProfile: Send + Sync {
    fn pen_down_command(&self, pen_lift: &PenLiftConfig, precision: usize) -> Option<String>;
    fn pen_up_command(&self, pen_lift: &PenLiftConfig, precision: usize) -> Option<String>;

    fn draw_feed_suffix(&self, mm_s: f64) -> String {
        super::format::format_feed(super::format::mm_s_to_mm_min(mm_s))
    }
    fn travel_feed_suffix(&self, mm_s: f64) -> String {
        super::format::format_feed(super::format::mm_s_to_mm_min(mm_s))
    }
    fn acceleration_setup(&self, _mm_s2: f64, _precision: usize) -> Option<String> {
        None
    }
    fn default_tool_change_command(&self, _pen_id: u32) -> Option<String> {
        None
    }
    /// Firmware-specific marker emitted before an object's first path, so the
    /// controller can track/skip individual objects at the machine. `index` is
    /// the 0-based object position in the job; `name` is a short description.
    /// Returns `None` when the firmware has no native exclude-object support.
    fn exclude_object_start(&self, _index: u32, _name: &str) -> Option<String> {
        None
    }
    /// Firmware-specific marker emitted after an object's last path. Returns
    /// `None` when the firmware has no native exclude-object support.
    fn exclude_object_end(&self) -> Option<String> {
        None
    }
    /// Firmware-specific command that declares an object's geometry in the
    /// GCode header, so the controller can power exclude-object UI and
    /// adaptive bed mesh. `center` and `polygon` are in GCode output
    /// coordinates (post origin-corner/offset transform). Returns `None`
    /// when the firmware has no native exclude-object support.
    fn exclude_object_define(
        &self,
        _index: u32,
        _name: &str,
        _center: (f64, f64),
        _polygon: &[(f64, f64)],
        _precision: usize,
    ) -> Option<String> {
        None
    }
}

pub struct GrblProfile;
impl FirmwareGcodeProfile for GrblProfile {
    fn pen_down_command(&self, pen_lift: &PenLiftConfig, precision: usize) -> Option<String> {
        match pen_lift.kind {
            PenLiftKind::ZAxis => Some(format!(
                "G0 Z{}",
                super::format::format_coord(pen_lift.z_down_mm + pen_lift.z_offset_mm, precision)
            )),
            PenLiftKind::Servo => Some(format!(
                "M3 S{}",
                servo_angle_to_speed(pen_lift.servo_down_angle)
            )),
            PenLiftKind::Custom => None,
        }
    }
    fn pen_up_command(&self, pen_lift: &PenLiftConfig, precision: usize) -> Option<String> {
        match pen_lift.kind {
            PenLiftKind::ZAxis => Some(format!(
                "G0 Z{}",
                super::format::format_coord(pen_lift.z_up_mm + pen_lift.z_offset_mm, precision)
            )),
            PenLiftKind::Servo => Some("M5".to_string()),
            PenLiftKind::Custom => None,
        }
    }
    fn acceleration_setup(&self, mm_s2: f64, precision: usize) -> Option<String> {
        let a = super::format::format_coord(mm_s2, precision);
        Some(format!("$120 X{}\n$121 Y{}\n", a, a))
    }
}

pub struct MarlinProfile;
impl FirmwareGcodeProfile for MarlinProfile {
    fn pen_down_command(&self, pen_lift: &PenLiftConfig, _precision: usize) -> Option<String> {
        match pen_lift.kind {
            PenLiftKind::ZAxis => Some(format!(
                "G0 Z{}",
                super::format::format_coord(pen_lift.z_down_mm + pen_lift.z_offset_mm, _precision)
            )),
            PenLiftKind::Servo => Some(format!(
                "M280 P{} S{}",
                pen_lift.servo_pin, pen_lift.servo_down_angle
            )),
            PenLiftKind::Custom => None,
        }
    }
    fn pen_up_command(&self, pen_lift: &PenLiftConfig, _precision: usize) -> Option<String> {
        match pen_lift.kind {
            PenLiftKind::ZAxis => Some(format!(
                "G0 Z{}",
                super::format::format_coord(pen_lift.z_up_mm + pen_lift.z_offset_mm, _precision)
            )),
            PenLiftKind::Servo => Some(format!(
                "M280 P{} S{}",
                pen_lift.servo_pin, pen_lift.servo_up_angle
            )),
            PenLiftKind::Custom => None,
        }
    }
    fn acceleration_setup(&self, mm_s2: f64, precision: usize) -> Option<String> {
        Some(format!(
            "M204 P{}\n",
            super::format::format_coord(mm_s2, precision)
        ))
    }
    fn exclude_object_start(&self, index: u32, _name: &str) -> Option<String> {
        Some(format!("M486 T{}", index))
    }
    fn exclude_object_end(&self) -> Option<String> {
        Some("M486 T-1".to_string())
    }
}

pub struct KlipperProfile;
impl FirmwareGcodeProfile for KlipperProfile {
    fn pen_down_command(&self, pen_lift: &PenLiftConfig, _precision: usize) -> Option<String> {
        match pen_lift.kind {
            PenLiftKind::ZAxis => Some(format!(
                "G0 Z{}",
                super::format::format_coord(pen_lift.z_down_mm + pen_lift.z_offset_mm, _precision)
            )),
            PenLiftKind::Servo => Some(format!(
                "SET_SERVO SERVO=pen ANGLE={}",
                pen_lift.servo_down_angle
            )),
            PenLiftKind::Custom => None,
        }
    }
    fn pen_up_command(&self, pen_lift: &PenLiftConfig, _precision: usize) -> Option<String> {
        match pen_lift.kind {
            PenLiftKind::ZAxis => Some(format!(
                "G0 Z{}",
                super::format::format_coord(pen_lift.z_up_mm + pen_lift.z_offset_mm, _precision)
            )),
            PenLiftKind::Servo => Some(format!(
                "SET_SERVO SERVO=pen ANGLE={}",
                pen_lift.servo_up_angle
            )),
            PenLiftKind::Custom => None,
        }
    }
    fn acceleration_setup(&self, mm_s2: f64, precision: usize) -> Option<String> {
        Some(format!(
            "SET_VELOCITY_LIMIT ACCEL={}\n",
            super::format::format_coord(mm_s2, precision)
        ))
    }
    fn exclude_object_start(&self, _index: u32, name: &str) -> Option<String> {
        Some(format!("EXCLUDE_OBJECT_START NAME={}", name))
    }
    fn exclude_object_end(&self) -> Option<String> {
        Some("EXCLUDE_OBJECT_END".to_string())
    }
    fn exclude_object_define(
        &self,
        _index: u32,
        name: &str,
        center: (f64, f64),
        polygon: &[(f64, f64)],
        precision: usize,
    ) -> Option<String> {
        let poly = polygon
            .iter()
            .map(|(x, y)| {
                format!(
                    "[{},{}]",
                    super::format::format_coord(*x, precision),
                    super::format::format_coord(*y, precision)
                )
            })
            .collect::<Vec<_>>()
            .join(",");
        Some(format!(
            "EXCLUDE_OBJECT_DEFINE NAME={} CENTER={},{} POLYGON=[{}]",
            name,
            super::format::format_coord(center.0, precision),
            super::format::format_coord(center.1, precision),
            poly
        ))
    }
}

pub struct CustomProfile;
impl FirmwareGcodeProfile for CustomProfile {
    fn pen_down_command(&self, _pen_lift: &PenLiftConfig, _precision: usize) -> Option<String> {
        None
    }
    fn pen_up_command(&self, _pen_lift: &PenLiftConfig, _precision: usize) -> Option<String> {
        None
    }
}

pub fn get_firmware_profile(firmware: Firmware) -> Box<dyn FirmwareGcodeProfile> {
    match firmware {
        Firmware::Grbl => Box::new(GrblProfile),
        Firmware::Marlin => Box::new(MarlinProfile),
        Firmware::Klipper => Box::new(KlipperProfile),
        Firmware::Custom => Box::new(CustomProfile),
    }
}

#[derive(Debug, Clone, Copy, Serialize)]
pub enum GcodeErrorCode {
    #[serde(rename = "font-load-failed")]
    FontLoadFailed,
    #[serde(rename = "glyph-outline-failed")]
    GlyphOutlineFailed,
    #[serde(rename = "missing-pen-commands")]
    MissingPenCommands,
    #[serde(rename = "gcode-write-failed")]
    GcodeWriteFailed,
    #[serde(rename = "thumbnail-render-failed")]
    ThumbnailRenderFailed,
}

impl ErrorCode for GcodeErrorCode {}

impl GcodeErrorCode {
    pub const ALL: [GcodeErrorCode; 5] = [
        GcodeErrorCode::FontLoadFailed,
        GcodeErrorCode::GlyphOutlineFailed,
        GcodeErrorCode::MissingPenCommands,
        GcodeErrorCode::GcodeWriteFailed,
        GcodeErrorCode::ThumbnailRenderFailed,
    ];
}

#[tauri::command]
pub fn gcode_error_codes() -> Vec<GcodeErrorCode> {
    GcodeErrorCode::ALL.to_vec()
}
