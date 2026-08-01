# Overlay images

Overlay images are a reference layer behind document objects on the editor
canvas, for users to map objects onto.

## What it does

- **Frontend-only state**: overlay state (position, dimensions, opacity) is
  session-only, not persisted, not part of the GCode pipeline.
- The only IPC interaction is `read_image_file` — Rust reads an image file
  from disk and returns a `data:` URL string the frontend uses directly as
  an SVG `<image href>` value. All state mutations after that are local.
- Images render as SVG `<image>` elements behind document objects.

## Key files

- `src-tauri/src/overlay.rs` — `read_image_file` command, MIME detection,
  `OverlayErrorCode`
- `src/lib/overlay/store.ts` — `useOverlayStore` (images) +
  `usePageSetupUiStore` (dialog open/closed)
- `src/lib/overlay/types.ts` — `OverlayImage` type
- `src/lib/overlay/actions.ts` — `pageSetup.open` action registration
