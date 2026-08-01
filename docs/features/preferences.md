# Preferences

Application and editor preferences, persisted as backend state.

## What it does

- **Editor preferences** (`AppSettings.editor`):
  - `auto_center_on_select` — when true, clicking an object in the object
    list pans the editor canvas to center on that object.
  - **Snap settings** — `snap_enabled` (master toggle), `snap_to_objects`
    (also snap to other objects' positions), `snap_mode` (`zoom-level`
    adaptive step or `fixed-mm` user-supplied step), `snap_step_mm`.
  - **Grid settings** — `grid_minor_lines_enabled` (dimmed minor lines
    between major lines), `grid_minor_divisions` (minor cells per major).
- **About tab**: app name, version, description.

## Key files

- `src-tauri/src/editor.rs` — `EditorPreferences` struct + `SnapMode` enum
- `src/lib/preferences/store.ts` — read/write view over
  `AppSettings.editor` + non-persisted UI store (dialog open/closed,
  center-on-selection nonce)
- `src/lib/editor/snap.ts` — snap logic + `SnapContext` + `SNAP_MODES`
- `src/lib/preferences/actions.ts` — `preferences.open` action registration
- `src/components/editor/PreferencesDialog.tsx` — preferences dialog shell
- `src/components/editor/preferences/EditorTab.tsx` — editor tab content
- `src/components/editor/preferences/AboutTab.tsx` — about tab content

## Center-on-selection mechanism

`ObjectListPanel` bumps `centerOnSelectionNonce` when auto-center is on;
`EditorCanvas` watches this nonce to pan to the selected object.
