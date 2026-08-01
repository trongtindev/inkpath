# Page setup

Page setup is a visual editor guide — the page does not affect GCode output.

## What it does

- **ISO 216 A-series page sizes**: A0–A6 plus a `Custom` variant whose
  dimensions come from user-supplied width/height fields.
- The page renders as a rectangle on the editor canvas as a visual
  reference for sizing objects to a physical page.
- `custom_width_mm` / `custom_height_mm` are always present (even when a
  preset is selected) so the UI can round-trip them without losing the
  user's values when switching between preset and custom.

## Key files

- `src-tauri/src/page.rs` — `PageSetup`, `PageSize`, `page_options` command
- `src/lib/page/store.ts` — read/write view over `AppSettings.pageSetup`
- `src/lib/page/types.ts` — re-exports generated types
- `src/lib/page/options.ts` — value list for the dropdown
- `src/components/editor/PageSetupDialog.tsx` — settings dialog
- `src/components/editor/page-setup/` — tab content components
