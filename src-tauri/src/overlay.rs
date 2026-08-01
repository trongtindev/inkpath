use base64::{engine::general_purpose, Engine};
use std::path::Path;

use crate::error::{AppError, ErrorCode};

/// Error codes for the overlay domain — the only backend interaction is
/// reading an image file from disk; overlay *state* itself is frontend-only
/// (session-only, not persisted, not part of GCode pipeline).
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
pub enum OverlayErrorCode {
    #[serde(rename = "image-read-failed")]
    ImageReadFailed,
}

impl ErrorCode for OverlayErrorCode {}

impl OverlayErrorCode {
    pub const ALL: [OverlayErrorCode; 1] = [OverlayErrorCode::ImageReadFailed];
}

/// Exists solely so tauri-typegen emits `OverlayErrorCode` into
/// `src/generated/types.ts` — same "expose every variant via a real command"
/// trick other domains use.
#[tauri::command]
pub fn overlay_error_codes() -> Vec<OverlayErrorCode> {
    OverlayErrorCode::ALL.to_vec()
}

fn mime_from_extension(path: &str) -> &'static str {
    let ext = Path::new(path)
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_lowercase())
        .unwrap_or_default();
    match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "bmp" => "image/bmp",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        _ => "application/octet-stream",
    }
}

/// Reads an image file from disk and returns it as a `data:` URL string the
/// frontend can use directly as an SVG `<image href>` value. Overlay state
/// (position, dimensions, opacity) is frontend-only — this command just
/// bridges the file system to the webview.
#[tauri::command]
pub fn read_image_file(path: String) -> Result<String, AppError<OverlayErrorCode>> {
    let bytes = std::fs::read(&path)
        .map_err(|e| AppError::from_source(OverlayErrorCode::ImageReadFailed, e))?;
    let mime = mime_from_extension(&path);
    let b64 = general_purpose::STANDARD.encode(&bytes);
    Ok(format!("data:{};base64,{}", mime, b64))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn overlay_error_code_serializes_to_kebab_case() {
        assert_eq!(
            serde_json::to_string(&OverlayErrorCode::ImageReadFailed).unwrap(),
            "\"image-read-failed\""
        );
    }

    #[test]
    fn overlay_error_codes_covers_every_variant() {
        assert_eq!(overlay_error_codes().len(), OverlayErrorCode::ALL.len());
    }

    #[test]
    fn mime_from_extension_known_types() {
        assert_eq!(mime_from_extension("foo.png"), "image/png");
        assert_eq!(mime_from_extension("foo.jpg"), "image/jpeg");
        assert_eq!(mime_from_extension("foo.JPEG"), "image/jpeg");
        assert_eq!(mime_from_extension("foo.svg"), "image/svg+xml");
        assert_eq!(
            mime_from_extension("foo.unknown"),
            "application/octet-stream"
        );
        assert_eq!(mime_from_extension("noext"), "application/octet-stream");
    }
}
