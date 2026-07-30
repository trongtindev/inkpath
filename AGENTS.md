# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

InkPath is a GCode generator for pen plotter machines. It's a single frontend
codebase (React + TypeScript) that ships two ways: wrapped in Tauri v2 as a
native desktop app, and built standalone as a plain web app. Native-only
capabilities (filesystem, serial port to the plotter, native dialogs) must
degrade gracefully in the browser build.

## Commands

Package manager is pnpm (see `pnpm-workspace.yaml`).

```bash
pnpm install

# Desktop app (opens native window via Tauri; runs Vite dev server underneath)
pnpm dev

# Frontend only, in a regular browser — no Rust/Tauri involved
pnpm frontend:dev

# Web build (tsc typecheck + vite build) -> dist/
pnpm frontend:build

# Desktop installers/binaries
pnpm build          # alias for `tauri build`

# Preview the web build
pnpm frontend:preview
```

There is no test suite or lint script configured yet. Type-checking happens
as part of `pnpm frontend:build` (`tsc && vite build`); run `tsc --noEmit`
directly for a faster standalone typecheck.

Rust side (`src-tauri/`) builds via the standard `tauri dev` / `tauri build`
flow invoked by the pnpm scripts above — no need to run `cargo build`
directly for normal frontend work.

## Keeping AGENTS.md current

[`AGENTS.md`](AGENTS.md) is the source of agent-facing instructions for this
repo. Whenever a code change adds, removes, or changes something AGENTS.md
documents (commands, architecture, conventions, workflows), update
AGENTS.md in the same change — do not leave it to drift out of sync with
the code.

## Architecture

### Web/desktop duality

The entire app is one React codebase. Whether native features are available
is decided at runtime, not at build time: [`src/lib/platform.ts`](src/lib/platform.ts)
exports `isTauri()`, which checks for `__TAURI_INTERNALS__` on `window`. Any
code touching native APIs must branch on this and provide a web fallback
(e.g. native file dialogs -> browser file download, serial port -> Web
Serial API). See [`src/lib/tauri-window.ts`](src/lib/tauri-window.ts) for the
pattern: every exported function checks `isTauri()` first and no-ops (or
returns a default) otherwise, and the Tauri window API is dynamically
`import()`ed so it's never pulled into the web bundle path.

### Custom window chrome

The Tauri window has native OS decorations turned off
(`window.set_decorations(false)` in [`src-tauri/src/lib.rs`](src-tauri/src/lib.rs)).
[`AppTitleBar`](src/components/layout/AppTitleBar.tsx) + [`WindowControls`](src/components/layout/WindowControls.tsx)
implement the replacement titlebar/min-max-close controls, driven by
[`use-window-state.ts`](src/hooks/use-window-state.ts) and `tauri-window.ts`.
`WindowControls` only renders when `isTauri()` — the web build has no window
chrome to manage. Tauri capabilities/permissions for the main window
(close/minimize/toggle-maximize/start-dragging) are declared in
[`src-tauri/capabilities/default.json`](src-tauri/capabilities/default.json);
new Tauri commands or window permissions need to be added there.

### Editor canvas

[`EditorCanvas`](src/components/editor/EditorCanvas.tsx) renders the plotter
bed as an SVG, with [`CanvasGrid`](src/components/editor/CanvasGrid.tsx) and
[`Ruler`](src/components/editor/Ruler.tsx) (ruler tick math in
[`src/lib/editor/ticks.ts`](src/lib/editor/ticks.ts)) as children that read
the shared zoom/pan transform. Pan/zoom itself is `d3-zoom`/`d3-selection`
wired up in [`use-zoom-pan.ts`](src/hooks/use-zoom-pan.ts), which returns an
SVG ref plus a `{x, y, k}` transform applied via SVG `transform` attributes
rather than CSS. The zoom behavior's pan extent is deliberately sized off
`minScale` (not the current scale) to avoid a "jump to center" bug on the
first interaction — see the comment in that file before changing extent
logic. Bed size and origin corner come from machine settings (below); origin
corner determines which corner of the SVG rect the origin marker is drawn
at.

### Machine settings

Global, persisted machine config (bed width/height in mm, origin corner)
lives in a Zustand store: [`src/lib/machine/store.ts`](src/lib/machine/store.ts),
typed in [`src/lib/machine/types.ts`](src/lib/machine/types.ts), persisted to
localStorage under the key `inkpath-machine-settings`. The store also owns
UI state for its own settings dialog
([`MachineSettingsDialog`](src/components/editor/MachineSettingsDialog.tsx))
via `isSettingsDialogOpen`/`openSettingsDialog`/`closeSettingsDialog`. This
is the pattern for other future app-wide state: a Zustand store colocated
under `src/lib/<domain>/` with a plain-object settings type plus store
actions, rather than React context.

### GCode generation

`src/lib/gcode/` is the intended home for GCode generation logic; currently
empty (just a `.gitkeep`) — this is scaffolded but not yet implemented.

### UI components

shadcn/ui (`style: radix-nova`, base color `neutral`, no class prefix) with
Tailwind CSS v4. Generated primitives live in `src/components/ui/` — treat
these as generated/vendored (regenerate via the `shadcn` CLI rather than
hand-editing where possible) and put app-specific composition in
`src/components/editor/` and `src/components/layout/`. Path alias `@/*` ->
`./src/*` is configured in both `vite.config.ts` and `tsconfig.json` and
must be kept in sync if changed. Icons are `lucide-react`; theming goes
through `next-themes`; toasts through `sonner`.
