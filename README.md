# InkPath

GCode generator for pen plotter machines. A native desktop app built with
[Tauri](https://tauri.app) — there is no standalone web deployment.

## Stack

- Tauri v2 (Rust)
- React 19 + TypeScript + Vite
- Tailwind CSS v4 + [shadcn/ui](https://ui.shadcn.com)
- pnpm

## Development

```bash
pnpm install

# Desktop app (opens a native window)
pnpm dev
```

`pnpm frontend:dev` runs the Vite dev server on its own for quick UI/layout
iteration, but the app won't fully boot outside the Tauri shell — settings
are loaded via real Tauri IPC calls (`src/lib/settings/store.ts`), which
aren't available in a plain browser tab.

## Build

```bash
pnpm build          # Desktop installers/binaries (alias for `tauri build`)
```

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
