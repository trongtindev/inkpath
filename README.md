# InkPath

GCode generator for pen plotter machines. Cross-platform: packaged as a desktop
app with [Tauri](https://tauri.app), and the same frontend also runs as a
plain web app in the browser.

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

# Web only, in a regular browser
pnpm frontend:dev
```

Native-only features (native file dialogs, filesystem, serial port access to
the plotter) are gated behind `isTauri()` in [`src/lib/platform.ts`](src/lib/platform.ts)
and fall back to web equivalents (file download, Web Serial API) when running
outside the Tauri shell.

## Build

```bash
# Web build
pnpm build

# Desktop installers/binaries
pnpm tauri build
```

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
