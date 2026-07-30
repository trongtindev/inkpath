use serde::{Deserialize, Serialize};

/// Which corner of the bed is GCode origin (0, 0). Mirrors the frontend
/// union type in `src/lib/machine/types.ts` - keep the two in sync.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum OriginCorner {
    BackLeft,
    BackRight,
    FrontLeft,
    FrontRight,
}

impl Default for OriginCorner {
    fn default() -> Self {
        OriginCorner::BackLeft
    }
}

/// Plotter bed configuration. Owned by the backend as part of `AppSettings`
/// (see `settings.rs`) - the frontend only holds a read-through view of
/// this plus its own settings-dialog open/closed UI state.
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
}

impl Default for MachineSettings {
    fn default() -> Self {
        Self {
            bed_width_mm: 300.0,
            bed_height_mm: 300.0,
            origin_corner: OriginCorner::default(),
            origin_offset_x_mm: 0.0,
            origin_offset_y_mm: 0.0,
        }
    }
}
