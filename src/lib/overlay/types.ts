/**
 * Overlay image type — frontend-only, hand-declared (not generated from
 * Rust). Overlay state is session-only, not persisted, not part of the
 * GCode pipeline. The only Rust interaction is `readImageFile` which
 * bridges the file system to the webview; everything else (position,
 * dimensions, opacity) lives and dies in the frontend store.
 */
export interface OverlayImage {
  id: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  opacity: number;
  /** `data:` URL from `readImageFile`, used directly as SVG `<image href>`. */
  srcUrl: string;
}
