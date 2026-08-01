/**
 * Named visual constants for the editor canvas. Every stroke width, dash
 * length, and opacity that was a magic number inline in JSX lives here,
 * organized by the component that uses it. Scale-invariant values
 * (stroke widths, dash lengths) are in bed-mm and divided by
 * `transform.k` at the use site so they stay constant on screen
 * regardless of zoom level.
 */

// --- EditorCanvas: bed border (dashed rect around the plotter bed) ---
export const BED_BORDER_STROKE_WIDTH = 2;
export const BED_BORDER_DASH: readonly [number, number] = [4, 4];

// --- EditorCanvas: page border (dashed rect showing page/media size) ---
export const PAGE_BORDER_STROKE_WIDTH = 1.5;
export const PAGE_BORDER_DASH: readonly [number, number] = [6, 3];
export const PAGE_BORDER_OPACITY = 0.5;

// --- CanvasGrid ---
export const GRID_LINE_STROKE_WIDTH = 1;
export const GRID_EXTENT_MM = 10000;
// Minor grid lines: dimmer lines drawn between major lines at
// `majorStep / minorDivisions`. Lower opacity so major lines (5/10/15…)
// stay visually dominant.
export const GRID_MINOR_LINE_STROKE_WIDTH = 0.3;
export const GRID_MINOR_LINE_OPACITY = 0.15;

// --- OriginAxisGizmo ---
export const ORIGIN_AXIS_LENGTH_MM = 12;
export const ORIGIN_AXIS_STROKE_WIDTH = 1.5;
export const ORIGIN_DOT_RADIUS_MM = 4;
export const ORIGIN_ARROW_HEAD_MM = 4;

// --- SelectionOverlay ---
export const SELECTION_PADDING_MM = 1;
export const SELECTION_STROKE_WIDTH = 1;
export const SELECTION_DASH: readonly [number, number] = [4, 2];

// --- TextObjectNode ---
export const TEXT_STROKE_WIDTH = 0.2;
export const OUTLINE_DEBOUNCE_MS = 300;

// --- Ruler ---
export const RULER_THICKNESS_PX = 24;
export const RULER_TICK_LENGTH_PX = 8;
export const RULER_TICK_STROKE_WIDTH = 1;
export const RULER_FONT_SIZE_PX = 9;
export const RULER_TEXT_X_OFFSET_PX = 2;
export const RULER_TEXT_Y_OFFSET_PX = 10;

// --- OverlayTab (default overlay image placement) ---
export const OVERLAY_DEFAULT_OPACITY = 0.5;
export const OVERLAY_FIT_RATIO = 0.8;
