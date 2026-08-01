use crate::machine::{MachineSettings, OriginCorner};

use super::vectorize::FlattenedPath;

pub fn bed_to_gcode(x_mm: f64, y_mm: f64, settings: &MachineSettings) -> (f64, f64) {
    let corner = settings.origin_corner;
    let origin_x = if matches!(
        corner,
        OriginCorner::BackRight | OriginCorner::FrontRight
    ) {
        settings.bed_width_mm - settings.origin_offset_x_mm
    } else {
        settings.origin_offset_x_mm
    };
    let origin_y = if matches!(
        corner,
        OriginCorner::FrontLeft | OriginCorner::FrontRight
    ) {
        settings.bed_height_mm - settings.origin_offset_y_mm
    } else {
        settings.origin_offset_y_mm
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
    settings: &MachineSettings,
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
    use crate::machine::{
        FLATTEN_DEFAULT_TOLERANCE_MM, GCODE_COORD_PRECISION_DEFAULT, Firmware, GcodeMacros,
        PenConfig, PenLiftConfig, THUMBNAIL_DEFAULT_SIZE_PX,
    };

    fn settings_zero_offset(corner: OriginCorner) -> MachineSettings {
        MachineSettings {
            bed_width_mm: 300.0,
            bed_height_mm: 300.0,
            origin_corner: corner,
            origin_offset_x_mm: 0.0,
            origin_offset_y_mm: 0.0,
            firmware: Firmware::Grbl,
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

    fn settings_nonzero_offset(corner: OriginCorner) -> MachineSettings {
        let mut s = settings_zero_offset(corner);
        s.origin_offset_x_mm = 10.0;
        s.origin_offset_y_mm = 20.0;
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
