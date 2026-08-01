# Preferences

Application and editor preferences, persisted as backend state.

## What it does

- **Editor preferences** (`AppSettings.editor`): `auto_center_on_select` —
  when true, clicking an object in the object list pans the editor canvas
  to center on that object.
- **About tab**: app name, version, description.

## Key files

- `src-tauri/src/editor.rs` — `EditorPreferences` struct
- `src/lib/preferences/store.ts` — read/write view over
  `AppSettings.editor` + non-persisted UI store (dialog open/closed,
  center-on-selection nonce)
- `src/lib/preferences/actions.ts` — `preferences.open` action registration
- `src/components/editor/PreferencesDialog.tsx` — preferences dialog

## Center-on-selection mechanism

`ObjectListPanel` bumps `centerOnSelectionNonce` when auto-center is on;
`EditorCanvas` watches this nonce to pan to the selected object.
