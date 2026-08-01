# Editor canvas

The editor canvas is the central workspace where the plotter bed is rendered
as an SVG, with document objects placed on top.

## What it does

- Renders the plotter bed as an SVG `<rect>`, sized from machine settings
  (bed width/height in mm).
- **Zoom/pan** via `d3-zoom`: wheel to zoom, right mouse button to pan.
  Left-click is reserved for object selection/drag. The transform is applied
  via SVG `transform` attributes, not CSS.
- **Grid** (`CanvasGrid`) and **ruler** (`Ruler`) as children that read the
  shared zoom/pan transform. Ruler tick math lives in `src/lib/editor/ticks.ts`.
  When `gridMinorLinesEnabled` is on, a dimmer minor pattern draws at
  `majorStep / gridMinorDivisions` underneath the major pattern.
- **Origin gizmo** (`OriginAxisGizmo`) draws X/Y axis arrows at the origin
  corner, accounting for page offset.
- **Document objects** render as SVG children of the zoom/pan `<g>` group.
  Text objects render as `<path>` elements (not `<text>`) using glyph outline
  data — WYSIWYG with export.
- **Drag-to-move** via `d3-drag`: local `useState` during drag (0 IPC per
  tick), commits to backend only on "end". Live snap during drag — grid
  lines and optionally nearby objects' positions. Snap is configured by
  `EditorPreferences` (`snapEnabled`, `snapMode`, `snapStepMm`,
  `snapToObjects`).
- **Selection overlay** draws a dashed bounding box around the selected
  object.

## Key files

- `src/components/editor/EditorCanvas.tsx` — canvas root
- `src/components/editor/CanvasGrid.tsx` — grid lines
- `src/components/editor/Ruler.tsx` — ruler ticks
- `src/components/editor/OriginAxisGizmo.tsx` — origin axis arrows
- `src/components/editor/objects/TextObjectNode.tsx` — text object rendering
- `src/components/editor/objects/SelectionOverlay.tsx` — selection box
- `src/hooks/use-zoom-pan.ts` — d3-zoom wiring
- `src/hooks/use-object-drag.ts` — d3-drag wiring
- `src/lib/editor/canvas-constants.ts` — visual constants (no magic numbers)
- `src/lib/editor/snap.ts` — snap logic (grid + object snap)
- `src/lib/editor/ticks.ts` — ruler tick spacing

## Layout

`EditorLayout` composes the canvas with the left sidebar
(`ObjectListPanel` + `ObjectPropertiesPanel`) and the toolbar
(`EditorToolbar`).
