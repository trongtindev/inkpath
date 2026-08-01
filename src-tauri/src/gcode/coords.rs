use crate::machine::OriginCorner;
use crate::settings::AppSettings;

use super::vectorize::FlattenedPath;

pub fn bed_to_gcode(x_mm: f64, y_mm: f64, settings: &AppSettings) -> (f64, f64) {
    let machine = &settings.machine;
    let page = &settings.page_setup;
    let corner = machine.origin_corner;
    let origin_x = if matches!(corner, OriginCorner::BackRight | OriginCorner::FrontRight) {
        machine.bed_width_mm - page.page_offset_x_mm
    } else {
        page.page_offset_x_mm
    };
    let origin_y = if matches!(corner, OriginCorner::FrontLeft | OriginCorner::FrontRight) {
        machine.bed_height_mm - page.page_offset_y_mm
    } else {
        page.page_offset_y_mm
    };
    let gcode_x = match corner {
        OriginCorner::BackLeft | OriginCorner::FrontLeft => x_mm - origin_x,
        _ => origin_x - x_mm,
    };
    let gcode_y = match corner {
        OriginCorner::BackLeft | OriginCorner::BackRight => y_mm - origin_y,
        _ => origin_y - y_mm,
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

    fn settings_zero_offset(corner: OriginCorner) -> AppSettings {
        let mut s = AppSettings::default();
        s.machine.origin_corner = corner;
        s
    }

    fn settings_nonzero_offset(corner: OriginCorner) -> AppSettings {
        let mut s = settings_zero_offset(corner);
        s.page_setup.page_offset_x_mm = 10.0;
        s.page_setup.page_offset_y_mm = 20.0;
        s
    }

    #[test]
    fn back_left_zero_offset() {
        let s = settings_zero_offset(OriginCorner::BackLeft);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (100.0, 50.0));
    }

    #[test]
    fn back_right_zero_offset() {
        let s = settings_zero_offset(OriginCorner::BackRight);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (200.0, 50.0));
    }

    #[test]
    fn front_left_zero_offset() {
        let s = settings_zero_offset(OriginCorner::FrontLeft);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (100.0, 250.0));
    }

    #[test]
    fn front_right_zero_offset() {
        let s = settings_zero_offset(OriginCorner::FrontRight);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (200.0, 250.0));
    }

    #[test]
    fn back_left_nonzero_offset() {
        let s = settings_nonzero_offset(OriginCorner::BackLeft);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (90.0, 30.0));
    }

    #[test]
    fn back_right_nonzero_offset() {
        let s = settings_nonzero_offset(OriginCorner::BackRight);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (190.0, 30.0));
    }

    #[test]
    fn front_left_nonzero_offset() {
        let s = settings_nonzero_offset(OriginCorner::FrontLeft);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (90.0, 230.0));
    }

    #[test]
    fn front_right_nonzero_offset() {
        let s = settings_nonzero_offset(OriginCorner::FrontRight);
        let (x, y) = bed_to_gcode(100.0, 50.0, &s);
        assert_eq!((x.round(), y.round()), (190.0, 230.0));
    }
}
