use std::sync::Mutex;

use crate::document::{DocumentObject, ObjectKind};
use crate::error::AppError;
use fontdb::{Database, Family, Query, Stretch, Style, Weight};
use rustybuzz::ttf_parser::{GlyphId, OutlineBuilder};
use rustybuzz::{shape, Face as RbFace, UnicodeBuffer};
use tauri::State;

use super::firmware::GcodeErrorCode;

#[derive(Default)]
pub struct FlattenedPath {
    pub points: Vec<(f64, f64)>,
}

pub fn object_to_outlines(
    object: &DocumentObject,
    db: &Database,
) -> Result<Vec<kurbo::BezPath>, AppError<GcodeErrorCode>> {
    let mut outlines = match &object.kind {
        ObjectKind::Text {
            content,
            font_family,
            font_size_mm,
            single_line,
        } => {
            if *single_line {
                super::hershey::text_to_outlines(
                    content,
                    font_family,
                    *font_size_mm,
                    object.x_mm,
                    object.y_mm,
                )
            } else {
                text_to_outlines(
                    content,
                    font_family,
                    *font_size_mm,
                    db,
                    object.x_mm,
                    object.y_mm,
                )?
            }
        }
    };

    if object.rotation_deg != 0.0 {
        let rad = object.rotation_deg as f64;
        let rad = rad.to_radians();
        let affine = kurbo::Affine::translate((object.x_mm, object.y_mm))
            * kurbo::Affine::rotate(rad)
            * kurbo::Affine::translate((-object.x_mm, -object.y_mm));
        for bez in &mut outlines {
            bez.apply_affine(affine);
        }
    }

    Ok(outlines)
}

pub fn flatten_bezpath(bez: &kurbo::BezPath, tolerance: f64) -> Vec<FlattenedPath> {
    let mut paths = Vec::new();
    let mut current = FlattenedPath::default();
    kurbo::flatten(bez, tolerance, |el| match el {
        kurbo::PathEl::MoveTo(p) => {
            if !current.points.is_empty() {
                paths.push(std::mem::take(&mut current));
            }
            current.points.push((p.x, p.y));
        }
        kurbo::PathEl::LineTo(p) => {
            current.points.push((p.x, p.y));
        }
        kurbo::PathEl::ClosePath if !current.points.is_empty() => {
            paths.push(std::mem::take(&mut current));
        }
        _ => {}
    });
    if !current.points.is_empty() {
        paths.push(current);
    }
    paths
}

struct BezPathOutlineBuilder {
    path: kurbo::BezPath,
}

impl BezPathOutlineBuilder {
    fn new() -> Self {
        Self {
            path: kurbo::BezPath::new(),
        }
    }
}

impl OutlineBuilder for BezPathOutlineBuilder {
    fn move_to(&mut self, x: f32, y: f32) {
        self.path.move_to(kurbo::Point::new(x as f64, y as f64));
    }
    fn line_to(&mut self, x: f32, y: f32) {
        self.path.line_to(kurbo::Point::new(x as f64, y as f64));
    }
    fn quad_to(&mut self, x1: f32, y1: f32, x: f32, y: f32) {
        self.path.quad_to(
            kurbo::Point::new(x1 as f64, y1 as f64),
            kurbo::Point::new(x as f64, y as f64),
        );
    }
    fn curve_to(&mut self, x1: f32, y1: f32, x2: f32, y2: f32, x: f32, y: f32) {
        self.path.curve_to(
            kurbo::Point::new(x1 as f64, y1 as f64),
            kurbo::Point::new(x2 as f64, y2 as f64),
            kurbo::Point::new(x as f64, y as f64),
        );
    }
    fn close(&mut self) {
        self.path.close_path();
    }
}

fn text_to_outlines(
    content: &str,
    font_family: &str,
    font_size_mm: f64,
    db: &Database,
    x_mm: f64,
    y_mm: f64,
) -> Result<Vec<kurbo::BezPath>, AppError<GcodeErrorCode>> {
    let query = Query {
        families: &[Family::Name(font_family)],
        weight: Weight::NORMAL,
        stretch: Stretch::Normal,
        style: Style::Normal,
    };
    let id = db.query(&query).or_else(|| {
        tracing::warn!(family = %font_family, "font family not found, falling back to sans-serif");
        db.query(&Query {
            families: &[Family::SansSerif],
            weight: Weight::NORMAL,
            stretch: Stretch::Normal,
            style: Style::Normal,
        })
    });

    let id = id.ok_or_else(|| AppError::new(GcodeErrorCode::FontLoadFailed))?;

    let mut outlines: Vec<kurbo::BezPath> = Vec::new();

    let face_data_found = db.with_face_data(id, |data, face_index| {
        let rb_face = match RbFace::from_slice(data, face_index) {
            Some(f) => f,
            None => {
                tracing::error!("failed to parse font face from fontdb data");
                return;
            }
        };
        let units_per_em = rb_face.units_per_em().max(1) as f64;
        let scale = font_size_mm / units_per_em;

        let mut buffer = UnicodeBuffer::new();
        buffer.push_str(content);
        buffer.guess_segment_properties();
        let glyph_buffer = shape(&rb_face, &[], buffer);

        let mut cursor_x: f64 = 0.0;
        let mut cursor_y: f64 = 0.0;

        for (info, pos) in glyph_buffer
            .glyph_infos()
            .iter()
            .zip(glyph_buffer.glyph_positions())
        {
            let glyph_x = cursor_x + pos.x_offset as f64 * scale;
            let glyph_y = cursor_y + pos.y_offset as f64 * scale;

            let ttf_face = match rustybuzz::ttf_parser::Face::parse(data, face_index) {
                Ok(f) => f,
                Err(_) => {
                    tracing::error!(glyph_id = info.glyph_id, "failed to parse ttf face");
                    continue;
                }
            };

            let mut builder = BezPathOutlineBuilder::new();
            let glyph_id = GlyphId(info.glyph_id as u16);
            let _ = ttf_face.outline_glyph(glyph_id, &mut builder);

            let mut bez = builder.path;
            bez.apply_affine(kurbo::Affine::scale_non_uniform(scale, -scale));
            bez.apply_affine(kurbo::Affine::translate((x_mm + glyph_x, y_mm - glyph_y)));
            outlines.push(bez);

            cursor_x += pos.x_advance as f64 * scale;
            cursor_y += pos.y_advance as f64 * scale;
        }
    });

    if face_data_found.is_none() {
        return Err(AppError::new(GcodeErrorCode::FontLoadFailed));
    }

    Ok(outlines)
}

fn bezpath_to_svg_path(bez: &kurbo::BezPath) -> String {
    let mut s = String::new();
    for el in bez.iter() {
        match el {
            kurbo::PathEl::MoveTo(p) => {
                s.push_str(&format!("M {:.3} {:.3} ", p.x, p.y));
            }
            kurbo::PathEl::LineTo(p) => {
                s.push_str(&format!("L {:.3} {:.3} ", p.x, p.y));
            }
            kurbo::PathEl::QuadTo(c, p) => {
                s.push_str(&format!("Q {:.3} {:.3} {:.3} {:.3} ", c.x, c.y, p.x, p.y));
            }
            kurbo::PathEl::CurveTo(c1, c2, p) => {
                s.push_str(&format!(
                    "C {:.3} {:.3} {:.3} {:.3} {:.3} {:.3} ",
                    c1.x, c1.y, c2.x, c2.y, p.x, p.y
                ));
            }
            kurbo::PathEl::ClosePath => {
                s.push_str("Z ");
            }
        }
    }
    s.trim_end().to_string()
}

#[tauri::command]
pub fn get_text_outlines(
    content: String,
    font_family: String,
    font_size_mm: f64,
    single_line: bool,
    db: State<'_, Mutex<Database>>,
) -> Result<Vec<String>, AppError<GcodeErrorCode>> {
    let outlines = if single_line {
        super::hershey::text_to_outlines(&content, &font_family, font_size_mm, 0.0, 0.0)
    } else {
        let db = db.lock().expect("fontdb mutex poisoned");
        text_to_outlines(&content, &font_family, font_size_mm, &db, 0.0, 0.0)?
    };
    Ok(outlines.iter().map(bezpath_to_svg_path).collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn load_db() -> Database {
        let mut db = Database::new();
        db.load_system_fonts();
        db
    }

    #[test]
    fn vietnamese_text_does_not_crash() {
        let db = load_db();
        let cases = ["Xin chào", "Tiếng Việt", "Đà Nẵng", "ăâêôơưđ"];
        for content in cases {
            let result = text_to_outlines(content, "Arial", 10.0, &db, 0.0, 0.0);
            let _ = result.expect(&format!("Vietnamese text should not error: {content}"));
        }
    }
}
