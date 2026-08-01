# InkPath

InkPath is a GCode generator for pen plotter machines. Native desktop app
built with [Tauri](https://tauri.app) v2 (Rust + React). Place text on a
visual plotter bed, configure firmware / pen-lift / motion settings, and
export ready-to-run GCode with true glyph outlines, optional hatch fills,
Klipper exclude-object metadata, and embedded PNG thumbnails.

## Stack

- Tauri v2 (Rust)
- React 19 + TypeScript + Vite
- Tailwind CSS v4 + [shadcn/ui](https://ui.shadcn.com)
- pnpm

## Features

- **Editor canvas** — SVG plotter bed with zoom/pan, grid, ruler, and origin
  gizmo. Place, drag, snap, select, and edit objects visually.
  See [docs/features/editor-canvas.md](docs/features/editor-canvas.md).
- **Document objects** — Text objects rendered as true glyph outlines
  (WYSIWYG with export). Undo/redo, clone, soft-delete. Session-only state.
  See [docs/features/document-objects.md](docs/features/document-objects.md).
- **Machine settings** — Bed size, origin corner, firmware
  (Grbl/Klipper/Marlin/Custom), pen-lift mechanism (Z-axis/servo/custom),
  pen config, motion/velocity, GCode macros.
  See [docs/features/machine-settings.md](docs/features/machine-settings.md).
- **GCode generation** — Hardcoded pipeline: text → glyph outlines →
  flatten → (optional hatch fill) → coordinate transform → GCode. Firmware
  profiles, Klipper exclude-object metadata, embedded PNG thumbnail.
  See [docs/features/gcode-generation.md](docs/features/gcode-generation.md).
- **Page setup** — ISO 216 A-series page sizes plus page offset (positions
  the page on the bed; GCode output is relative to the page origin).
  See [docs/features/page-setup.md](docs/features/page-setup.md).
- **Overlay images** — Reference image layer behind objects for tracing.
  See [docs/features/overlay-images.md](docs/features/overlay-images.md).
- **Preferences** — Editor preferences (auto-center on select) and about.
  See [docs/features/preferences.md](docs/features/preferences.md).
- **Settings & boot** — Versioned settings persisted in Rust, schema
  migration, BootGate loading/error states.
  See [docs/features/settings-and-boot.md](docs/features/settings-and-boot.md).
- **Custom window chrome** — Native OS decorations off; custom titlebar
  and window controls.
  See [docs/features/window-chrome.md](docs/features/window-chrome.md).
- **Internationalization** — `react-i18next` with compiler-checked keys.
  English only today.
  See [docs/features/internationalization.md](docs/features/internationalization.md).
- **Action pipeline** — Decoupled action dispatch so callers (menubar,
  toolbar, shortcuts) never import a feature's store directly.
  See [docs/features/action-pipeline.md](docs/features/action-pipeline.md).

## Development

```bash
pnpm install

# Desktop app (opens a native window)
pnpm dev
```

`pnpm frontend:dev` runs the Vite dev server on its own for quick UI/layout
iteration, but the app won't fully boot outside the Tauri shell — settings
are loaded via real Tauri IPC calls (`src/lib/settings/store.ts`), which
require the Tauri runtime.

## Build

```bash
pnpm build          # Desktop installers/binaries (alias for `tauri build`)
```

## CI/CD

- **CI** (`.github/workflows/ci.yml`) — on push/PR to `main`: Biome lint,
  typecheck, Vitest, frontend build, Rust fmt/clippy/test.
- **Release** (`.github/workflows/release.yml`) — on push to `release`
  branch: builds Windows installer via `tauri-action`, uploads to a draft
  GitHub release with `latest.json` updater manifest. macOS/Linux targets
  are commented out in the matrix.

Push to the `release` branch to trigger a release build. The release is
created as a **draft** — publish it from GitHub's Releases page when
ready. Once published, the Tauri updater endpoint
(`releases/latest/download/latest.json`) resolves and existing installs
can auto-update (frontend update UI not wired yet).

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
