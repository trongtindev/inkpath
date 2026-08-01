# Custom window chrome

The Tauri window has native OS decorations turned off; InkPath implements its
own titlebar and window controls.

## What it does

- `window.set_decorations(false)` in `src-tauri/src/lib.rs` removes native
  OS titlebar/borders.
- `AppTitleBar` + `WindowControls` implement the replacement titlebar and
  minimize/maximize/restore/close controls, driven by real
  `@tauri-apps/api/window` APIs.
- Tauri capabilities/permissions for the main window
  (close/minimize/toggle-maximize/start-dragging) are declared in
  `src-tauri/capabilities/default.json`.

## Key files

- `src-tauri/src/lib.rs` — `set_decorations(false)` on window setup
- `src-tauri/capabilities/default.json` — window permissions
- `src/components/layout/AppTitleBar.tsx` — custom titlebar
- `src/components/layout/WindowControls.tsx` — window control buttons
- `src/hooks/use-window-state.ts` — window state (maximized/normal)
- `src/lib/tauri-window.ts` — `@tauri-apps/api/window` wrappers

InkPath is native-only — no runtime check gating the window API calls.
