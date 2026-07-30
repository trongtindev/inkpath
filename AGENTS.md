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

### State ownership: backend holds the app, frontend holds the UI

The frontend only keeps state that is genuinely its own and never needs to
persist or be reasoned about outside a single render tree: dialog
open/closed, in-progress form drafts, zoom/pan transform, canvas layout
measurements. Everything else — app-wide settings/prefs, and any future
domain state a feature needs to persist or share — is owned and resolved on
the backend (Rust) and the frontend only ever holds a read-through copy of
it, written back through the sync layer in
[`src/lib/settings/store.ts`](src/lib/settings/store.ts) rather than
reimplementing its own persistence. See "App settings/prefs and boot" below
for the mechanism, and "Machine settings" for a worked example of a
domain store split along this line. When adding a new feature, default to
putting its logic and canonical state in Rust; reach for frontend-only
state only for things that are inherently ephemeral/UI-local.

### Action pipeline: features own their own actions

Nothing that triggers a feature's behavior - a menubar item today, a
toolbar button, keyboard shortcut, another feature, or any future caller -
imports that feature's store or calls its logic directly. That's what
would spread ownership of "what should this action do" across whichever
caller happens to trigger it, for every feature as the app grows, not just
the UI layer. Instead there's a small pipeline in
[`src/lib/actions/`](src/lib/actions/): `types.ts` declares the catalog of
`ActionId`s, `registry.ts` exposes `registerAction(id, handler)` and
`runAction(id)`. Every feature - present and future - registers its own
handler for its own action id(s) in a co-located `actions.ts` (e.g.
[`src/lib/machine/actions.ts`](src/lib/machine/actions.ts) registers
`"machine.openSettings"` against
[`useMachineSettingsUiStore`](src/lib/machine/store.ts)), so the feature -
never the caller - owns what its action does.
[`bootstrap.ts`](src/lib/actions/bootstrap.ts) is the single place that
imports every feature's `actions.ts` for its registration side effect, and
is itself imported once in `main.tsx` before the app renders.
[`AppMenubar`](src/components/layout/AppMenubar.tsx) only calls
`runAction("machine.openSettings")` - it doesn't import or know what
handles it, and any other caller (a new toolbar, a keyboard shortcut, one
feature invoking another) should follow the same shape. When adding a new
feature action: add its id to `ActionId`, register a handler in that
feature's own `actions.ts`, add the import to `bootstrap.ts`, and reference
it by id from wherever it's triggered rather than importing the feature's
store or module into the caller.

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

### App settings/prefs and boot

App-wide preferences live in [`src/lib/settings/`](src/lib/settings/):
`types.ts` defines the `AppSettings` shape, `store.ts` is a Zustand store
exposing `boot()`, `useAppSettings()`, `useBootStatus()`, and
`setAppSettings()`. This is the sync layer through which all persisted,
cross-feature state flows — see "State ownership" above. A feature that
needs a globally-persisted setting adds a field to `AppSettings` (with a
default) and a matching field on the Rust struct, rather than inventing a
new persistence mechanism or reaching for localStorage directly.

On the Tauri desktop build, settings are resolved and persisted in Rust
([`src-tauri/src/settings.rs`](src-tauri/src/settings.rs)) as
`<app config dir>/settings.json`, not in localStorage — Rust is the source
of truth here, not a cache in front of frontend state. The schema is
versioned (`schema_version` / `CURRENT_SCHEMA_VERSION`): `migrate_value`
walks a raw JSON value forward version-by-version before it's deserialized,
and anything that still fails to parse (corrupt file, wrong types, a
version with no migration path) falls back to `AppSettings::default()`
rather than failing boot. Add a new migration arm there — not a rename in
place — when a future field change needs more than `#[serde(default)]` to
resolve safely from an older file. In the browser build (no Rust runtime),
`resolveWebSettings` in `store.ts` is the equivalent fallback-to-defaults
step against localStorage; it's intentionally simpler (no multi-version
migration) since only one schema version exists so far.

On startup, [`BootGate`](src/components/layout/BootGate.tsx) (wrapped
around the main content in `App.tsx`, inside `AppShell` so the titlebar/menu
stay usable while booting) calls the store's `boot()`, which on Tauri
invokes the Rust `boot` command (migrates + normalizes the on-disk file)
followed by `get_settings`, and on web reads/normalizes localStorage.
`BootGate` renders a loading spinner until settings resolve, then renders
its children. New Tauri settings commands go through
`tauri::generate_handler!` in [`src-tauri/src/lib.rs`](src-tauri/src/lib.rs);
they don't need capability entries in `default.json` since that ACL only
gates plugin-provided commands, not app-defined ones.

### Machine settings

Machine config (bed width/height in mm, origin corner, an origin offset in
mm, and firmware; default origin is back-left with zero offset, default
firmware is Grbl) is backend state: the
`MachineSettings`/`OriginCorner`/`Firmware` types live
in [`src-tauri/src/machine.rs`](src-tauri/src/machine.rs) and are embedded as
the `machine` field on `AppSettings`, persisted and migrated by the settings
engine above. [`src/lib/machine/store.ts`](src/lib/machine/store.ts) is a
thin read/write view over that — `useMachineSettings()` reads
`AppSettings.machine` from the settings store, `setMachineSettings()` writes
it back through `setAppSettings()` — plus a separate, non-persisted Zustand
store (`useMachineSettingsUiStore`) that owns only the settings dialog's
open/closed state
([`MachineSettingsDialog`](src/components/editor/MachineSettingsDialog.tsx)).
Types are mirrored by hand between [`src/lib/machine/types.ts`](src/lib/machine/types.ts)
and `machine.rs` (camelCase JSON on the wire via `#[serde(rename_all)]`);
keep the two in sync when either changes. `originOffsetXMm`/`originOffsetYMm`
are measured in mm from `originCorner`, inward along each axis, to the
plotter's actual physical zero — for machines whose travel area is larger
than the bed, this lets the origin sit away from (including outside) the bed
rect; both `EditorCanvas` and `Ruler` account for the offset when placing
the origin marker and tick labels. This backend-owns-state /
frontend-owns-UI split is the pattern for future domain state — see "State
ownership" above — not a per-domain Zustand+localStorage store like this
one used to be.

### GCode generation

`src/lib/gcode/` is the intended home for GCode generation logic; the
generation logic itself isn't implemented yet. What does exist is the
firmware dialect extension point, in
[`src/lib/gcode/firmware/`](src/lib/gcode/firmware/):
[`FirmwareProfile`](src/lib/gcode/firmware/FirmwareProfile.ts) is an
abstract base class, one subclass per `Firmware` value (`GrblProfile`,
`KlipperProfile`, `MarlinProfile`, `CustomProfile`) - each currently just
identifies itself via a `firmware` field, with no behavior yet.
`getFirmwareProfile(firmware)` in
[`src/lib/gcode/firmware/index.ts`](src/lib/gcode/firmware/index.ts) is the
factory that resolves `MachineSettings.firmware` to its profile instance.
When GCode generation is implemented, firmware-specific differences (e.g.
command dialect quirks between Grbl/Klipper/Marlin) should become overridden
methods on these subclasses rather than branching on `firmware` inline.

### UI components

shadcn/ui (`style: radix-nova`, base color `neutral`, no class prefix) with
Tailwind CSS v4. Generated primitives live in `src/components/ui/` — treat
these as generated/vendored (regenerate via the `shadcn` CLI rather than
hand-editing where possible) and put app-specific composition in
`src/components/editor/` and `src/components/layout/`. Path alias `@/*` ->
`./src/*` is configured in both `vite.config.ts` and `tsconfig.json` and
must be kept in sync if changed. Icons are `lucide-react`; theming goes
through `next-themes`; toasts through `sonner`.
