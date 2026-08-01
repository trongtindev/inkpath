//! Hershey vector font rendering for single-line (centerline) text.
//!
//! The Hershey fonts are a collection of vector fonts developed circa 1967
//! by Dr. A. V. Hershey at the U.S. National Bureau of Standards. They are
//! in the public domain. Each glyph is stored as a set of polylines (pen
//! up/down moves), making them ideal for pen plotters — the pen follows
//! single-stroke paths, no fill needed.
//!
//! The .jhf format (James Hurt's packed format) stores one glyph per line:
//! - Chars 0-4: glyph number (ignored — lines map to ASCII 32+ sequentially)
//! - Chars 5-7: vertex count (including the bearing pair)
//! - Char 8: left bearing (ASCII, offset from 'R' = 0)
//! - Char 9: right bearing (ASCII, offset from 'R' = 0)
//! - Chars 10+: coordinate pairs, each pair = (X, Y) where value = ASCII - 'R'
//!   A pair starting with space (' ') is a pen-up marker (lift pen, next
//!   pair starts a new subpath).
//!
//! Coordinate system: X positive = right, Y positive = up, baseline at Y=0.
//! Characters span roughly Y = -9 (descender) to Y = +12 (cap height).

use kurbo::BezPath;
use serde::Serialize;
use std::sync::OnceLock;

/// Total height of a Hershey glyph in font units (descender to cap height).
/// Used as the "em" for scaling to `font_size_mm`.
const HERSHEY_EM_UNITS: f64 = 21.0;

/// Metadata for a bundled Hershey font: `id` is stored in the text object's
/// `font_family` field when `single_line` is true; `family` is the display
/// name shown in the font picker.
struct HersheyFontDef {
    id: &'static str,
    family: &'static str,
    data: &'static str,
}

const ALL_FONT_DEFS: &[HersheyFontDef] = &[
    HersheyFontDef {
        id: "futuram",
        family: "Hershey Sans",
        data: include_str!("../../resources/hershey/futuram.jhf"),
    },
    HersheyFontDef {
        id: "timesrb",
        family: "Hershey Serif",
        data: include_str!("../../resources/hershey/timesrb.jhf"),
    },
    HersheyFontDef {
        id: "scriptc",
        family: "Hershey Script",
        data: include_str!("../../resources/hershey/scriptc.jhf"),
    },
    HersheyFontDef {
        id: "rowmans",
        family: "Hershey Roman",
        data: include_str!("../../resources/hershey/rowmans.jhf"),
    },
];

/// Serializable font metadata for the frontend font picker.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HersheyFontInfo {
    pub id: String,
    pub family: String,
}

/// List all bundled Hershey fonts for the frontend picker.
#[tauri::command]
pub fn list_hershey_fonts() -> Vec<HersheyFontInfo> {
    ALL_FONT_DEFS
        .iter()
        .map(|def| HersheyFontInfo {
            id: def.id.to_string(),
            family: def.family.to_string(),
        })
        .collect()
}

struct HersheyGlyph {
    /// Polylines in font units (baseline at Y=0, X shifted so left bearing = 0).
    paths: Vec<Vec<(f64, f64)>>,
    /// Advance width in font units (right bearing - left bearing).
    advance_width: f64,
}

struct HersheyFont {
    /// Indexed by ASCII code (32-127). Entries outside that range are empty.
    glyphs: Vec<HersheyGlyph>,
}

fn hershey_val(c: u8) -> i32 {
    c as i32 - b'R' as i32
}

fn parse_glyph(line: &str) -> HersheyGlyph {
    let bytes = line.as_bytes();
    if bytes.len() < 10 {
        return HersheyGlyph {
            paths: Vec::new(),
            advance_width: 0.0,
        };
    }

    let nverts: usize = std::str::from_utf8(&bytes[5..8])
        .unwrap_or("0")
        .trim()
        .parse()
        .unwrap_or(0);

    if nverts == 0 {
        return HersheyGlyph {
            paths: Vec::new(),
            advance_width: 0.0,
        };
    }

    let left = hershey_val(bytes[8]);
    let right = hershey_val(bytes[9]);
    let advance_width = (right - left) as f64;

    let coord_bytes = &bytes[10..];
    let nverts_actual = nverts - 1; // first pair is bearings, not a drawing coord

    if coord_bytes.len() < nverts_actual * 2 {
        return HersheyGlyph {
            paths: Vec::new(),
            advance_width,
        };
    }

    let mut paths: Vec<Vec<(f64, f64)>> = Vec::new();
    let mut current: Vec<(f64, f64)> = Vec::new();

    let mut j = 0;
    for i in 1..=nverts_actual {
        let is_end = i == nverts_actual;
        let is_pen_up = !is_end
            && coord_bytes.get(i * 2).copied() == Some(b' ')
            && coord_bytes.get(i * 2 + 1).copied() == Some(b'R');

        if is_end || is_pen_up {
            for k in j..i {
                let x = hershey_val(coord_bytes[k * 2]) as f64 - left as f64;
                let y = hershey_val(coord_bytes[k * 2 + 1]) as f64;
                current.push((x, y));
            }
            if current.len() > 1 {
                paths.push(std::mem::take(&mut current));
            } else {
                current.clear();
            }
            j = i + 1;
        }
    }

    HersheyGlyph {
        paths,
        advance_width,
    }
}

fn parse_jhf(data: &str) -> HersheyFont {
    let mut glyphs: Vec<HersheyGlyph> = Vec::with_capacity(96);
    for line in data.lines() {
        glyphs.push(parse_glyph(line));
    }
    HersheyFont { glyphs }
}

static FONTS: OnceLock<Vec<(&'static str, HersheyFont)>> = OnceLock::new();

fn fonts() -> &'static [(&'static str, HersheyFont)] {
    FONTS.get_or_init(|| {
        ALL_FONT_DEFS
            .iter()
            .map(|def| (def.id, parse_jhf(def.data)))
            .collect()
    })
}

fn font_by_id(id: &str) -> Option<&'static HersheyFont> {
    fonts().iter().find(|(fid, _)| *fid == id).map(|(_, f)| f)
}

fn glyph_for_char(font: &HersheyFont, c: char) -> Option<&HersheyGlyph> {
    let code = c as usize;
    if code < 32 {
        return None;
    }
    let index = code - 32;
    if index < font.glyphs.len() {
        Some(&font.glyphs[index])
    } else {
        None
    }
}

/// Render text as single-stroke BezPaths using the specified Hershey font.
/// Each path is MoveTo + LineTo only (no curves, no fill). Coordinates
/// are in mm, baseline at `y_mm`, text flowing right from `x_mm`.
/// `font_id` selects the Hershey font (e.g. "futuram"); falls back to
/// the first font if not found.
pub fn text_to_outlines(
    content: &str,
    font_id: &str,
    font_size_mm: f64,
    x_mm: f64,
    y_mm: f64,
) -> Vec<BezPath> {
    let font = font_by_id(font_id).unwrap_or_else(|| {
        tracing::warn!(font_id, "Hershey font id not found, falling back to first");
        &fonts()[0].1
    });

    let scale = font_size_mm / HERSHEY_EM_UNITS;
    let mut result: Vec<BezPath> = Vec::new();
    let mut cursor_x = 0.0_f64;

    for c in content.chars() {
        if c == ' ' {
            if let Some(g) = glyph_for_char(font, ' ') {
                cursor_x += g.advance_width * scale;
            }
            continue;
        }

        let Some(glyph) = glyph_for_char(font, c) else {
            tracing::warn!(char = %c, "no Hershey glyph for character, skipping");
            continue;
        };

        for path in &glyph.paths {
            if path.is_empty() {
                continue;
            }
            let mut bez = BezPath::new();
            for (i, &(x, y)) in path.iter().enumerate() {
                let px = x_mm + cursor_x + x * scale;
                let py = y_mm + y * scale;
                if i == 0 {
                    bez.move_to((px, py));
                } else {
                    bez.line_to((px, py));
                }
            }
            result.push(bez);
        }

        cursor_x += glyph.advance_width * scale;
    }

    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_jhf_produces_glyphs() {
        let f = parse_jhf(ALL_FONT_DEFS[0].data);
        assert!(
            f.glyphs.len() >= 95,
            "expected >= 95 glyphs, got {}",
            f.glyphs.len()
        );
    }

    #[test]
    fn all_fonts_parse_successfully() {
        for def in ALL_FONT_DEFS {
            let f = parse_jhf(def.data);
            assert!(
                f.glyphs.len() >= 95,
                "font {} should have >= 95 glyphs, got {}",
                def.id,
                f.glyphs.len()
            );
        }
    }

    #[test]
    fn font_by_id_finds_all_fonts() {
        for def in ALL_FONT_DEFS {
            assert!(
                font_by_id(def.id).is_some(),
                "font_by_id should find {}",
                def.id
            );
        }
    }

    #[test]
    fn font_by_id_returns_none_for_unknown() {
        assert!(font_by_id("nonexistent").is_none());
    }

    #[test]
    fn glyph_for_letter_a_has_paths() {
        let f = parse_jhf(ALL_FONT_DEFS[0].data);
        let g = glyph_for_char(&f, 'A').expect("glyph for 'A' should exist");
        assert!(
            !g.paths.is_empty(),
            "letter A should have at least one path"
        );
        assert!(
            g.advance_width > 0.0,
            "letter A should have positive advance width"
        );
    }

    #[test]
    fn glyph_for_space_has_zero_paths() {
        let f = parse_jhf(ALL_FONT_DEFS[0].data);
        let g = glyph_for_char(&f, ' ').expect("glyph for space should exist");
        assert!(g.paths.is_empty(), "space should have no paths");
    }

    #[test]
    fn text_to_outlines_produces_paths() {
        let paths = text_to_outlines("AB", "futuram", 10.0, 0.0, 0.0);
        assert!(!paths.is_empty(), "text AB should produce paths");
        for path in &paths {
            let segs: Vec<_> = path.iter().collect();
            assert!(segs.len() >= 2, "each path should have >= 2 segments");
        }
    }

    #[test]
    fn text_to_outlines_empty_string_returns_empty() {
        let paths = text_to_outlines("", "futuram", 10.0, 0.0, 0.0);
        assert!(paths.is_empty());
    }

    #[test]
    fn text_to_outlines_advances_cursor() {
        let a_paths = text_to_outlines("A", "futuram", 10.0, 0.0, 0.0);
        let ab_paths = text_to_outlines("AB", "futuram", 10.0, 0.0, 0.0);
        assert!(
            ab_paths.len() > a_paths.len(),
            "AB should produce more paths than A"
        );
    }

    #[test]
    fn text_to_outlines_skips_unsupported_chars() {
        let paths = text_to_outlines("A\x01B", "futuram", 10.0, 0.0, 0.0);
        assert!(!paths.is_empty(), "should still produce paths for A and B");
    }

    #[test]
    fn text_to_outlines_falls_back_for_unknown_font() {
        let paths = text_to_outlines("A", "nonexistent", 10.0, 0.0, 0.0);
        assert!(!paths.is_empty(), "should fall back to first font");
    }

    #[test]
    fn text_to_outlines_different_fonts_produce_different_paths() {
        let sans = text_to_outlines("A", "futuram", 10.0, 0.0, 0.0);
        let serif = text_to_outlines("A", "timesrb", 10.0, 0.0, 0.0);
        assert!(
            sans.len() != serif.len() || sans != serif,
            "different fonts should produce different output for 'A'"
        );
    }

    #[test]
    fn hershey_val_r_is_zero() {
        assert_eq!(hershey_val(b'R'), 0);
    }

    #[test]
    fn hershey_val_a_is_negative() {
        assert_eq!(hershey_val(b'A'), 65 - 82);
        assert!(hershey_val(b'A') < 0);
    }

    #[test]
    fn list_hershey_fonts_returns_all_fonts() {
        let list = list_hershey_fonts();
        assert_eq!(list.len(), ALL_FONT_DEFS.len());
        assert!(list.iter().any(|f| f.id == "futuram"));
        assert!(list.iter().any(|f| f.id == "timesrb"));
        assert!(list.iter().any(|f| f.id == "scriptc"));
        assert!(list.iter().any(|f| f.id == "rowmans"));
    }
}
