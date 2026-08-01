# Page setup

Page setup configures the page size and its position on the plotter bed.

## What it does

- **ISO 216 A-series page sizes**: A0–A6 plus a `Custom` variant whose
  dimensions come from user-supplied width/height fields.
- The page renders as a rectangle on the editor canvas as a visual
  reference for sizing objects to a physical page.
- `custom_width_mm` / `custom_height_mm` are always present (even when a
  preset is selected) so the UI can round-trip them without losing the
  user's values when switching between preset and custom.
- **Page offset** (`pageOffsetXMm`/`pageOffsetYMm`): X/Y mm from the
  machine's origin corner, inward along each axis, to the page origin on
  the bed. For machines whose travel area is larger than the bed, this
  lets the page origin sit away from (including outside) the bed rect.
  The offset is a visual guide only — `EditorCanvas` and `Ruler` account
  for it when placing the page rect and tick labels, but it does NOT
  enter GCode. Objects are placed in bed-space already, so the bed corner
  is always the GCode origin (0,0); `origin_corner` only selects which
  physical bed corner that is.

## Key files

- `src-tauri/src/page.rs` — `PageSetup`, `PageSize`, `page_options` command
- `src/lib/page/store.ts` — read/write view over `AppSettings.pageSetup`
- `src/lib/page/types.ts` — re-exports generated types
- `src/lib/page/options.ts` — value list for the dropdown
- `src/components/editor/PageSetupDialog.tsx` — settings dialog
- `src/components/editor/page-setup/` — tab content components
