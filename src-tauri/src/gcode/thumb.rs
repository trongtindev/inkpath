//! Thumbnail embedding for GCode files.
//!
//! Renders the document's flattened paths to a PNG image, base64-encodes
//! it, and wraps it in the `; thumbnail begin`/`; thumbnail end` block
//! that Moonraker/Mainsail, Fluidd, and other Klipper frontends read to
//! display a preview in their job list. The format matches what
//! Moonraker's metadata parser expects: lowercase markers, three
//! integers on the begin line (width, height, base64 data length),
//! 78-char base64 line width, `; ` prefix on every line.
//!
//! This module owns thumbnail rendering and encoding — the core pipeline
//! (`format.rs`) stays kind-agnostic and never branches on thumbnail
//! logic. `mod.rs` calls [`generate_thumbnail_block`] once in the header
//! section; failure is non-fatal (logged + skipped, GCode still exports).

use base64::{engine::general_purpose::STANDARD, Engine};
use image::codecs::png::PngEncoder;
use image::{ImageBuffer, ImageEncoder, Rgba, RgbaImage};
use serde::Serialize;

use crate::error::AppError;

use super::firmware::GcodeErrorCode;
use super::vectorize::FlattenedPath;

/// Base64 line width for the thumbnail block. Matches the PrusaSlicer/Orca
/// Slicer convention that Mainsail/Fluidd read.
const BASE64_LINE_WIDTH: usize = 78;

/// Padding (in pixels) between the artwork bounding box and the thumbnail
/// edge, so the preview isn't flush against the border.
const THUMBNAIL_PADDING_PX: f64 = 8.0;

/// Minimum thumbnail edge size in pixels — guards against a user setting
/// it to 0 or 1, which would produce a useless or degenerate image.
pub const THUMBNAIL_MIN_SIZE_PX: u32 = 16;
/// Maximum thumbnail edge size in pixels — caps memory/size for the
/// embedded base64 block.
pub const THUMBNAIL_MAX_SIZE_PX: u32 = 1024;

/// White background pixel (RGBA).
const BG_PIXEL: Rgba<u8> = Rgba([255, 255, 255, 255]);
/// Black foreground pixel (RGBA) — pen strokes.
const FG_PIXEL: Rgba<u8> = Rgba([0, 0, 0, 255]);

/// Clamps the thumbnail edge size to the allowed range.
pub fn clamp_size(size: u32) -> u32 {
    size.clamp(THUMBNAIL_MIN_SIZE_PX, THUMBNAIL_MAX_SIZE_PX)
}

/// Min/max bounds for the thumbnail edge size, exposed to the frontend
/// via the `thumbnail_bounds` command so the settings dialog's input
/// validation stays in sync with the backend's clamping range. Same
/// "expose values via a real command" pattern as `machine_options`.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ThumbnailBounds {
    pub min_size_px: u32,
    pub max_size_px: u32,
}

#[tauri::command]
pub fn thumbnail_bounds() -> ThumbnailBounds {
    ThumbnailBounds {
        min_size_px: THUMBNAIL_MIN_SIZE_PX,
        max_size_px: THUMBNAIL_MAX_SIZE_PX,
    }
}

/// Renders the given flattened paths (in bed-mm coordinates) to a PNG
/// thumbnail, base64-encodes it, and wraps it in a Mainsail-compatible
/// `; thumbnail begin` block. Returns an empty string when there are no
/// paths (nothing to preview).
///
/// `size` is the square edge in pixels; it's clamped to
/// [`THUMBNAIL_MIN_SIZE_PX`]..=[`THUMBNAIL_MAX_SIZE_PX`].
pub fn generate_thumbnail_block(
    paths: &[&FlattenedPath],
    size: u32,
) -> Result<String, AppError<GcodeErrorCode>> {
    if paths.is_empty() {
        return Ok(String::new());
    }
    let size = clamp_size(size);

    let png = render_png(paths, size)?;
    let b64 = STANDARD.encode(&png);
    Ok(format_block(&b64, size, size))
}

/// Renders paths to a PNG byte buffer. Bed-mm coordinates map directly to
/// pixel coordinates (Y+ down in both bed/canvas-SVG and image space, so
/// no vertical flip is needed — the thumbnail matches what the user sees
/// on the editor canvas).
fn render_png(paths: &[&FlattenedPath], size: u32) -> Result<Vec<u8>, AppError<GcodeErrorCode>> {
    let mut min_x = f64::INFINITY;
    let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY;
    let mut max_y = f64::NEG_INFINITY;

    for path in paths {
        for &(x, y) in &path.points {
            if x < min_x {
                min_x = x;
            }
            if y < min_y {
                min_y = y;
            }
            if x > max_x {
                max_x = x;
            }
            if y > max_y {
                max_y = y;
            }
        }
    }

    if !min_x.is_finite() || !min_y.is_finite() {
        return Ok(empty_png(size));
    }

    let bw = max_x - min_x;
    let bh = max_y - min_y;
    let avail = (size as f64) - 2.0 * THUMBNAIL_PADDING_PX;
    let scale = if bw >= bh {
        if bw > 0.0 {
            avail / bw
        } else {
            1.0
        }
    } else {
        if bh > 0.0 {
            avail / bh
        } else {
            1.0
        }
    };

    let draw_w = bw * scale;
    let draw_h = bh * scale;
    let offset_x = ((size as f64) - draw_w) / 2.0;
    let offset_y = ((size as f64) - draw_h) / 2.0;

    let mut img: RgbaImage = ImageBuffer::from_pixel(size, size, BG_PIXEL);

    for path in paths {
        if path.points.len() < 2 {
            continue;
        }
        for window in path.points.windows(2) {
            let (x0, y0) = window[0];
            let (x1, y1) = window[1];
            let px0 = ((x0 - min_x) * scale + offset_x).round() as i32;
            let py0 = ((y0 - min_y) * scale + offset_y).round() as i32;
            let px1 = ((x1 - min_x) * scale + offset_x).round() as i32;
            let py1 = ((y1 - min_y) * scale + offset_y).round() as i32;
            draw_line_segment(&mut img, px0, py0, px1, py1);
        }
    }

    encode_png(&img, size)
}

/// Encodes an `RgbaImage` to PNG bytes.
fn encode_png(img: &RgbaImage, size: u32) -> Result<Vec<u8>, AppError<GcodeErrorCode>> {
    let mut buf = Vec::new();
    PngEncoder::new(&mut buf)
        .write_image(img.as_raw(), size, size, image::ExtendedColorType::Rgba8)
        .map_err(|e| {
            tracing::error!(source = %format!("{:?}", e), "failed to encode thumbnail PNG");
            AppError::new(GcodeErrorCode::ThumbnailRenderFailed)
        })?;
    Ok(buf)
}

/// Produces a blank white PNG of the given size (for the degenerate case
/// where paths exist but have no finite points).
fn empty_png(size: u32) -> Vec<u8> {
    let img: RgbaImage = ImageBuffer::from_pixel(size, size, BG_PIXEL);
    encode_png(&img, size).unwrap_or_default()
}

/// Draws a 1px Bresenham line segment on the image, clamped to bounds.
fn draw_line_segment(img: &mut RgbaImage, x0: i32, y0: i32, x1: i32, y1: i32) {
    let dx = (x1 - x0).abs();
    let dy = (y1 - y0).abs();
    let sx = if x0 < x1 { 1 } else { -1 };
    let sy = if y0 < y1 { 1 } else { -1 };
    let mut err = dx - dy;
    let (mut x, mut y) = (x0, y0);
    let w = img.width() as i32;
    let h = img.height() as i32;

    loop {
        if x >= 0 && x < w && y >= 0 && y < h {
            img.put_pixel(x as u32, y as u32, FG_PIXEL);
        }
        if x == x1 && y == y1 {
            break;
        }
        let e2 = 2 * err;
        if e2 > -dy {
            err -= dy;
            x += sx;
        }
        if e2 < dx {
            err += dx;
            y += sy;
        }
    }
}

/// Formats the base64-encoded PNG as a `; thumbnail begin` block.
///
/// Format matches Moonraker's metadata parser: lowercase markers, three
/// integers on the begin line (width, height, base64 data length), `; `
/// prefix on every line, 78-char base64 line width.
fn format_block(b64: &str, width: u32, height: u32) -> String {
    let mut out = String::new();
    out.push_str(&format!(
        "; thumbnail begin {} {} {}\n",
        width,
        height,
        b64.len()
    ));
    for chunk in b64.as_bytes().chunks(BASE64_LINE_WIDTH) {
        out.push_str("; ");
        out.push_str(std::str::from_utf8(chunk).unwrap_or(""));
        out.push('\n');
    }
    out.push_str("; thumbnail end\n");
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_paths_produce_empty_block() {
        let result = generate_thumbnail_block(&[], 220).unwrap();
        assert_eq!(result, "");
    }

    #[test]
    fn block_has_correct_markers() {
        let path = FlattenedPath {
            points: vec![(0.0, 0.0), (10.0, 10.0)],
        };
        let result = generate_thumbnail_block(&[&path], 64).unwrap();
        assert!(result.starts_with("; thumbnail begin 64 64 "));
        assert!(result.ends_with("; thumbnail end\n"));
    }

    #[test]
    fn base64_lines_are_wrapped_and_prefixed() {
        let path = FlattenedPath {
            points: vec![(0.0, 0.0), (100.0, 100.0)],
        };
        let result = generate_thumbnail_block(&[&path], 220).unwrap();
        let lines: Vec<&str> = result.lines().collect();
        for line in &lines[1..lines.len() - 1] {
            assert!(line.starts_with("; "));
            assert!(line.len() <= 2 + BASE64_LINE_WIDTH);
        }
    }

    #[test]
    fn begin_line_has_three_integers() {
        let path = FlattenedPath {
            points: vec![(0.0, 0.0), (10.0, 10.0)],
        };
        let result = generate_thumbnail_block(&[&path], 64).unwrap();
        let begin_line = result.lines().next().unwrap();
        let nums: Vec<u32> = begin_line
            .split_whitespace()
            .filter_map(|s| s.parse::<u32>().ok())
            .collect();
        assert_eq!(nums.len(), 3, "expected 3 integers: width height data_len");
        assert_eq!(nums[0], 64);
        assert_eq!(nums[1], 64);
    }

    #[test]
    fn declared_data_length_matches_actual() {
        let path = FlattenedPath {
            points: vec![(0.0, 0.0), (100.0, 100.0)],
        };
        let result = generate_thumbnail_block(&[&path], 128).unwrap();
        let lines: Vec<&str> = result.lines().collect();
        let begin_line = lines[0];
        let nums: Vec<usize> = begin_line
            .split_whitespace()
            .filter_map(|s| s.parse::<usize>().ok())
            .collect();
        assert_eq!(nums.len(), 3);
        let declared_len = nums[2];
        // Extract base64 data: lines[1..len-1], strip "; " prefix
        let b64_data: String = lines[1..lines.len() - 1]
            .iter()
            .map(|l| l.strip_prefix("; ").unwrap_or(l))
            .collect::<String>();
        assert_eq!(b64_data.len(), declared_len);
    }

    #[test]
    fn size_is_clamped() {
        assert_eq!(clamp_size(0), THUMBNAIL_MIN_SIZE_PX);
        assert_eq!(clamp_size(1), THUMBNAIL_MIN_SIZE_PX);
        assert_eq!(clamp_size(5000), THUMBNAIL_MAX_SIZE_PX);
        assert_eq!(clamp_size(220), 220);
    }

    #[test]
    fn thumbnail_bounds_matches_constants() {
        let bounds = thumbnail_bounds();
        assert_eq!(bounds.min_size_px, THUMBNAIL_MIN_SIZE_PX);
        assert_eq!(bounds.max_size_px, THUMBNAIL_MAX_SIZE_PX);
    }

    #[test]
    fn degenerate_single_point_still_renders() {
        let path = FlattenedPath {
            points: vec![(5.0, 5.0)],
        };
        let result = generate_thumbnail_block(&[&path], 32).unwrap();
        assert!(result.contains("; thumbnail begin 32 32"));
    }

    #[test]
    fn multiple_paths_are_combined() {
        let p1 = FlattenedPath {
            points: vec![(0.0, 0.0), (10.0, 0.0)],
        };
        let p2 = FlattenedPath {
            points: vec![(0.0, 10.0), (10.0, 10.0)],
        };
        let result = generate_thumbnail_block(&[&p1, &p2], 64).unwrap();
        assert!(result.contains("; thumbnail begin 64 64"));
        assert!(result.contains("; thumbnail end"));
    }
}
