use crate::machine::OriginCorner;
use crate::settings::AppSettings;

use super::vectorize::FlattenedPath;

/// Transform bed-space coordinates (0,0 = bed BackLeft corner) to GCode
/// output coordinates. The bed corner is always the GCode origin (0,0);
/// `origin_corner` only selects which physical bed corner that is, and
/// mirrors the axes so coordinates stay positive within the bed. Page
/// offset is a visual guide only (positions the page rect on the canvas)
/// and does NOT enter GCode — objects are placed in bed-space already.
pub fn bed_to_gcode(x_mm: f64, y_mm: f64, settings: &AppSettings) -> (f64, f64) {
    let machine = &settings.machine;
    let corner = machine.origin_corner;
    let gcode_x = match corner {
        OriginCorner::BackLeft | OriginCorner::FrontLeft => x_mm,
        _ => machine.bed_width_mm - x_mm,
    };
    let gcode_y = match corner {
        OriginCorner::BackLeft | OriginCorner::BackRight => y_mm,
        _ => machine.bed_height_mm - y_mm,
    };
    (gcode_x, gcode_y)
}

pub fn transform_paths(
    paths: Vec<FlattenedPath>,
    settings: &AppSettings,
) -> Vec<FlattenedPath> {
    paths
        .into_iter()
        .map(|path| FlattenedPath {
            points: path
                .points
                .iter()
                .map(|(x, y)| bed_to_gcode(*x, *y, settings))
                .collect(),
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn settings(corner: OriginCorner) -> AppSettings {
        let mut s = AppSettings::default();
        s.machine.origin_corner = corner;
        s
    }

    #[test]
    fn back_left() {
        let s = settings(OriginCorner::BackLeft);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (100.0, 50.0));
    }

    #[test]
    fn back_right() {
        let s = settings(OriginCorner::BackRight);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (200.0, 50.0));
    }

    #[test]
    fn front_left() {
        let s = settings(OriginCorner::FrontLeft);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (100.0, 250.0));
    }

    #[test]
    fn front_right() {
        let s = settings(OriginCorner::FrontRight);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (200.0, 250.0));
    }

    #[test]
    fn page_offset_does_not_affect_gcode() {
        // Page offset is a visual guide only — it positions the page rect on
        // the canvas but must not shift GCode output. Objects are placed in
        // bed-space already, so the bed corner is the GCode origin.
        let mut s = settings(OriginCorner::BackLeft);
        s.page_setup.page_offset_x_mm = 10.0;
        s.page_setup.page_offset_y_mm = 20.0;
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (100.0, 50.0));
    }
}
