pub mod coords;
pub mod fill;
pub mod firmware;
pub mod font;
pub mod format;
pub mod vectorize;

use std::sync::Mutex;

use tauri::{AppHandle, State};

use crate::document::DocumentState;
use crate::error::AppError;
use crate::settings;

use firmware::{get_firmware_profile, GcodeErrorCode};
use format::format_coord;
use vectorize::{object_to_outlines, FlattenedPath};

#[tauri::command]
pub fn export_gcode(
    app: AppHandle,
    state: State<'_, Mutex<DocumentState>>,
    db: State<'_, Mutex<fontdb::Database>>,
    path: String,
) -> Result<(), AppError<GcodeErrorCode>> {
    let settings = settings::read_settings_from_disk(&app).map_err(|e| {
        tracing::error!(source = %format!("{:?}", e), "failed to read settings for gcode export");
        AppError::new(GcodeErrorCode::FontLoadFailed)
    })?;
    let machine = &settings.machine;
    let precision = machine.gcode_coord_precision;

    let profile = get_firmware_profile(machine.firmware);

    let pen_down = {
        let macro_cmd = machine.gcode_macros.pen_down_command.trim();
        if !macro_cmd.is_empty() {
            Some(macro_cmd.to_string())
        } else {
            profile.pen_down_command(&machine.pen_lift, precision)
        }
    };
    let pen_up = {
        let macro_cmd = machine.gcode_macros.pen_up_command.trim();
        if !macro_cmd.is_empty() {
            Some(macro_cmd.to_string())
        } else {
            profile.pen_up_command(&machine.pen_lift, precision)
        }
    };

    let (pen_down, pen_up) = match (pen_down, pen_up) {
        (Some(d), Some(u)) => (d, u),
        _ => {
            return Err(AppError::new(GcodeErrorCode::MissingPenCommands));
        }
    };

    let travel_feed = profile.travel_feed_suffix(machine.travel_velocity_mm_s);
    let draw_feed = profile.draw_feed_suffix(machine.draw_velocity_mm_s);
    let accel_setup = if machine.acceleration_mm_s2 > 0.0 {
        profile.acceleration_setup(machine.acceleration_mm_s2, precision)
    } else {
        None
    };

    let macros = &machine.gcode_macros;
    let mut gcode = String::new();

    if !macros.job_start.is_empty() {
        gcode.push_str(&macros.job_start);
        gcode.push('\n');
    }
    if let Some(ref accel) = accel_setup {
        gcode.push_str(accel);
    }

    let state = state.lock().expect("DocumentState mutex poisoned");
    let db = db.lock().expect("fontdb mutex poisoned");

    let mut objects: Vec<&crate::document::DocumentObject> =
        state.objects.iter().filter(|o| !o.is_deleted).collect();
    objects.sort_by_key(|o| o.pen_id);

    let mut current_pen: Option<u32> = None;
    for object in &objects {
        if current_pen.is_some() && current_pen.unwrap() != object.pen_id {
            if !macros.tool_change.is_empty() {
                gcode.push_str(&macros.tool_change);
                gcode.push('\n');
            }
            if let Some(tc) = profile.default_tool_change_command(object.pen_id) {
                gcode.push_str(&tc);
                gcode.push('\n');
            }
        }
        current_pen = Some(object.pen_id);

        let outlines = object_to_outlines(object, &db)
            .map_err(|e| AppError::new(e.code))?;

        let paths: Vec<FlattenedPath> = if object.fill {
            outlines
                .iter()
                .flat_map(|outline| {
                    fill::hatch_fill(
                        outline,
                        machine.pen.nib_size_mm,
                        object.hatch_angle_deg,
                        machine.flatten_tolerance_mm,
                    )
                })
                .collect()
        } else {
            outlines
                .iter()
                .flat_map(|outline| {
                    vectorize::flatten_bezpath(outline, machine.flatten_tolerance_mm)
                })
                .collect()
        };

        let paths = coords::transform_paths(paths, machine);

        for path in &paths {
            if path.points.is_empty() {
                continue;
            }
            let first = path.points[0];
            gcode.push_str(&format!(
                "G00 X{} Y{}{}\n",
                format_coord(first.0, precision),
                format_coord(first.1, precision),
                travel_feed
            ));
            if !macros.before_pen_down.is_empty() {
                gcode.push_str(&macros.before_pen_down);
                gcode.push('\n');
            }
            gcode.push_str(&pen_down);
            gcode.push('\n');

            for &(x, y) in &path.points[1..] {
                gcode.push_str(&format!(
                    "G01 X{} Y{}{}\n",
                    format_coord(x, precision),
                    format_coord(y, precision),
                    draw_feed
                ));
            }

            gcode.push_str(&pen_up);
            gcode.push('\n');
            if !macros.after_pen_up.is_empty() {
                gcode.push_str(&macros.after_pen_up);
                gcode.push('\n');
            }
        }
    }

    if !macros.job_end.is_empty() {
        gcode.push_str(&macros.job_end);
        gcode.push('\n');
    }

    std::fs::write(&path, gcode)
        .map_err(|e| AppError::from_source(GcodeErrorCode::GcodeWriteFailed, e))?;

    Ok(())
}
