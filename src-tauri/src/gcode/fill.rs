use kurbo::BezPath;
use lyon_algorithms::hatching::{HatchSegment, Hatcher, HatchingOptions, RegularHatchingPattern};
use lyon_algorithms::math::{point, Angle};
use lyon_path::Path as LyonPath;

use super::vectorize::FlattenedPath;

fn kurbo_to_lyon(kb: &BezPath) -> LyonPath {
    let mut b = LyonPath::builder();
    for el in kb.iter() {
        match el {
            kurbo::PathEl::MoveTo(p) => {
                b.begin(point(p.x as f32, p.y as f32));
            }
            kurbo::PathEl::LineTo(p) => {
                b.line_to(point(p.x as f32, p.y as f32));
            }
            kurbo::PathEl::QuadTo(c, p) => {
                b.quadratic_bezier_to(point(c.x as f32, c.y as f32), point(p.x as f32, p.y as f32));
            }
            kurbo::PathEl::CurveTo(c1, c2, p) => {
                b.cubic_bezier_to(
                    point(c1.x as f32, c1.y as f32),
                    point(c2.x as f32, c2.y as f32),
                    point(p.x as f32, p.y as f32),
                );
            }
            kurbo::PathEl::ClosePath => {
                b.close();
            }
        }
    }
    b.build()
}

pub fn hatch_fill(
    outline: &BezPath,
    nib_size_mm: f64,
    angle_deg: f32,
    tolerance_mm: f64,
) -> Vec<FlattenedPath> {
    // Skip empty or degenerate paths (e.g. combining marks / .notdef glyphs
    // with no outline). lyon panics on such input: `build() called before
    // end()` for a move-only path, and `unwrap()` on `None` for an empty one.
    let has_segment = outline.iter().any(|el| {
        matches!(
            el,
            kurbo::PathEl::LineTo(_)
                | kurbo::PathEl::QuadTo(..)
                | kurbo::PathEl::CurveTo(..)
                | kurbo::PathEl::ClosePath
        )
    });
    if !has_segment {
        return Vec::new();
    }

    let lyon_path = kurbo_to_lyon(outline);
    let mut segments: Vec<FlattenedPath> = Vec::new();
    let mut hatcher = Hatcher::new();

    hatcher.hatch_path(
        lyon_path.iter(),
        &HatchingOptions::DEFAULT
            .with_angle(Angle::degrees(angle_deg))
            .with_tolerance(tolerance_mm as f32),
        &mut RegularHatchingPattern {
            interval: nib_size_mm as f32,
            callback: &mut |seg: &HatchSegment| {
                segments.push(FlattenedPath {
                    points: vec![
                        (seg.a.position.x as f64, seg.a.position.y as f64),
                        (seg.b.position.x as f64, seg.b.position.y as f64),
                    ],
                });
            },
        },
    );

    sort_segments_nn(&mut segments);
    segments
}

fn sort_segments_nn(segments: &mut Vec<FlattenedPath>) {
    if segments.len() <= 1 {
        return;
    }
    let mut out = vec![segments.remove(0)];
    while !segments.is_empty() {
        let last_end = *out.last().unwrap().points.last().unwrap();
        let mut best_i = 0;
        let mut best_d = f64::MAX;
        let mut reverse = false;
        for (i, seg) in segments.iter().enumerate() {
            let start = seg.points[0];
            let end = *seg.points.last().unwrap();
            let d_fwd = ((start.0 - last_end.0).powi(2) + (start.1 - last_end.1).powi(2)).sqrt();
            let d_rev = ((end.0 - last_end.0).powi(2) + (end.1 - last_end.1).powi(2)).sqrt();
            if d_fwd < best_d {
                best_d = d_fwd;
                best_i = i;
                reverse = false;
            }
            if d_rev < best_d {
                best_d = d_rev;
                best_i = i;
                reverse = true;
            }
        }
        let mut seg = segments.remove(best_i);
        if reverse {
            seg.points.reverse();
        }
        out.push(seg);
    }
    *segments = out;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hatch_fill_empty_path_does_not_crash() {
        let empty = BezPath::new();
        let result = hatch_fill(&empty, 0.5, 0.0, 0.01);
        assert!(result.is_empty(), "empty path should produce no segments");
    }

    #[test]
    fn hatch_fill_move_only_path_does_not_crash() {
        let mut path = BezPath::new();
        path.move_to((0.0, 0.0));
        let result = hatch_fill(&path, 0.5, 0.0, 0.01);
        assert!(result.is_empty());
    }
}
