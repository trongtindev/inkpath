# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

InkPath is a GCode generator for pen plotter machines. It's a native desktop
app only, wrapped in Tauri v2 (React + TypeScript frontend, Rust backend) —
there is no supported standalone web build/deployment. Settings/prefs are
resolved via real Tauri IPC calls (`src/lib/settings/store.ts`), so the app
requires the Tauri shell to boot; it does not run stand-alone in a plain
browser tab.

## Commands

Package manager is pnpm (see `pnpm-workspace.yaml`).

```bash
pnpm install

# Desktop app (opens native window via Tauri; runs Vite dev server underneath)
pnpm dev

# Frontend only, in a regular browser — UI/layout iteration only: there's no
# Tauri IPC outside the Tauri shell, so settings never boot and BootGate
# never leaves its loading state. Not a supported way to run the app.
pnpm frontend:dev

# Frontend build (tsc typecheck + vite build) -> dist/, bundled into the
# Tauri app by `pnpm build` below. Not a deployable artifact on its own.
pnpm frontend:build

# Desktop installers/binaries
pnpm build          # alias for `tauri build`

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

## Clean up after a refactor, in the same change

When a change moves logic somewhere else, splits a file, or replaces one
mechanism with another, finish the job: delete what's no longer used
(functions, files, exports, comments referencing the old approach) rather
than leaving it alongside the replacement "just in case." A stale copy of
something is worse than no copy — it's a second, silently-drifting source
of the same logic, exactly what ["No hardcoded copies of shared/derived
data"](#no-hardcoded-copies-of-sharedderived-data) below is about. Before
considering a refactor done, grep for the old name/import path to confirm
nothing still points at it, and check the file you just edited doesn't
still contain a leftover value/helper that belongs in whatever new module
you just created for it (e.g. a default value left behind in a `types.ts`
after the type it went with was split out).

This applies to docs and comments too, not just code: once a feature or
mechanism is removed, stop mentioning it anywhere unless the user
explicitly asks for a migration note. Don't leave "there's no X anymore"
or "used to be Y" asides in AGENTS.md or comments to explain an absence —
describe the current design only. A sentence explaining what's no longer
there is still a trace of the old approach, just inverted, and it rots the
same way a leftover comment does.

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

### No hardcoded copies of shared/derived data

If a value, type, or derived list (option lists for a `<Select>`, lookup
tables, constants a Rust type also knows about) is needed in more than one
place, or mirrors something already defined elsewhere (especially on the
Rust side), it gets one canonical definition in a dedicated module under
`src/lib/<domain>/` (e.g. [`src/lib/machine/options.ts`](src/lib/machine/options.ts)),
not copy-pasted or re-declared inline in whichever component happens to
need it first. Concretely:

- Types/shapes that exist on the Rust side are generated into
  `src/generated/` and re-exported, never hand-declared a second time in
  TypeScript — see "Generated TypeScript bindings" below.
- Frontend-only derived data over those generated unions (e.g. the
  `value`/`label` pairs a `<Select>` needs) lives in one `options.ts` /
  `constants.ts` per domain, typed so the compiler enforces coverage of
  every variant (a `Record<SomeUnion, string>` won't compile if a variant's
  missing), and every consumer imports from there.

This is the same reasoning as the action pipeline above (ownership
shouldn't spread to whichever caller needs it first), applied to data
instead of behavior.

### Model absence explicitly - never assume, never paper over

If a value genuinely might not exist yet (not loaded, failed to load,
optional by nature), its type must say so (`T | null`, not `T` with a
non-null assertion `!` bolted on at every call site) and every place that
needs the value must handle the absent case explicitly - either a real
branch, or a guard that throws a clear error naming what wasn't ready.
Don't reach for a fallback/default value to make the "might be missing"
case go away instead: that hides a real failure behind output that looks
successful, which is worse than an error, because whoever's downstream
(the user, another feature) has no way to tell the difference. See
`settings/store.ts`: `settings` is `AppSettings | null` until `boot()`
resolves, and `useAppSettings()`/`getAppSettings()` throw rather than
assert non-null if called too early or after a failed boot - `BootGate` is
what turns "not ready yet" into a loading state and "failed to load" into
a retryable error state (see "App settings/prefs and boot" below), not a
silent default - a failed boot is always a real error, never something to
swallow with fake settings the user never chose.

### Custom window chrome

The Tauri window has native OS decorations turned off
(`window.set_decorations(false)` in [`src-tauri/src/lib.rs`](src-tauri/src/lib.rs)).
[`AppTitleBar`](src/components/layout/AppTitleBar.tsx) + [`WindowControls`](src/components/layout/WindowControls.tsx)
implement the replacement titlebar/min-max-close controls, driven by
[`use-window-state.ts`](src/hooks/use-window-state.ts) and
[`tauri-window.ts`](src/lib/tauri-window.ts), which call the real
`@tauri-apps/api/window` APIs directly — no runtime check gating this,
since InkPath is native-only (see "What this is" above). Tauri
capabilities/permissions for the main window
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
`types.ts` re-exports the generated `AppSettings` shape (see "Generated
TypeScript bindings" below — it's not hand-declared), `store.ts` is a
Zustand store exposing `boot()`, `useAppSettings()`, `useBootStatus()`, and
`setAppSettings()`. This is the sync layer through which all persisted,
cross-feature state flows — see "State ownership" above. A feature that
needs a globally-persisted setting adds a field to the Rust `AppSettings`
struct (with a default), rebuilds once to regenerate the frontend type,
rather than inventing a new persistence mechanism, reaching for
localStorage directly, or hand-declaring the field's TS type.

Settings are resolved and persisted entirely in Rust
([`src-tauri/src/settings.rs`](src-tauri/src/settings.rs)) as
`<app config dir>/settings.json` — Rust is the source of truth, the
frontend only ever holds a read-through copy (see "State ownership"
above): `store.ts`'s `boot()` either succeeds with real settings or
surfaces a real error, never something to paper over with fake settings
the user never chose. The schema is
versioned (`schema_version` / `CURRENT_SCHEMA_VERSION`): `migrate_value`
walks a raw JSON value forward version-by-version before it's deserialized,
and anything that still fails to parse (corrupt file, wrong types, a
version with no migration path) falls back to `AppSettings::default()`
rather than failing boot — a corrupt-on-disk `settings.json` the app itself
wrote is low-stakes to reset. Add a new migration arm there — not a rename
in place — when a future field change needs more than `#[serde(default)]`
to resolve safely from an older file.

On startup, [`BootGate`](src/components/layout/BootGate.tsx) (wrapped
around the main content in `App.tsx`, inside `AppShell` so the titlebar/menu
stay usable while booting) calls the store's `boot()`, which invokes the
Rust `boot` command (migrates + normalizes the on-disk file) followed by
`get_settings`. `BootGate` renders a loading spinner while `useBootStatus()`
is `"loading"`, and — if that IPC call throws for any reason — a retryable
error state instead of falling back to default settings the user never
chose; only `"ready"` renders `BootGate`'s children. `useAppSettings()`/
`useMachineSettings()` are only safe to call from within those children,
since `settings` is `null` until boot succeeds. New Tauri settings commands
go through `tauri::generate_handler!` in
[`src-tauri/src/lib.rs`](src-tauri/src/lib.rs); they don't need capability
entries in `default.json` since that ACL only gates plugin-provided
commands, not app-defined ones.

### Machine settings

Machine config (bed width/height in mm, origin corner, an origin offset in
mm, and firmware; default origin is back-left with zero offset, default
firmware is Grbl) is backend state: the
`MachineSettings`/`OriginCorner`/`Firmware` types live
in [`src-tauri/src/machine.rs`](src-tauri/src/machine.rs) and are embedded
as the `machine` field on `AppSettings`
([`src-tauri/src/settings.rs`](src-tauri/src/settings.rs)), persisted and
migrated by the settings engine above.
[`src/lib/machine/store.ts`](src/lib/machine/store.ts) is a thin read/write
view over that — `useMachineSettings()` reads `AppSettings.machine` from
the settings store, `setMachineSettings()` writes it back through
`setAppSettings()` — plus a separate, non-persisted Zustand store
(`useMachineSettingsUiStore`) that owns only the settings dialog's
open/closed state
([`MachineSettingsDialog`](src/components/editor/MachineSettingsDialog.tsx)).
[`src/lib/machine/types.ts`](src/lib/machine/types.ts) re-exports
`OriginCorner`/`Firmware`/`MachineSettings` generated from `machine.rs`
rather than hand-declaring them (pure type re-exports only — no runtime
values in this file).
`MachineSettingsDialog`'s dropdowns get their option lists (value +
display label) from the Rust `machine_options` command
([`src-tauri/src/machine.rs`](src-tauri/src/machine.rs)), which pairs each
`OriginCorner`/`Firmware` variant with its label via `OriginCorner::ALL`/
`Firmware::ALL` and `.label()` - adding a variant there is the only place
that needs to change, rather than a hand-typed `Record<OriginCorner, string>`
on the frontend that could silently miss one.
[`src/lib/machine/options.ts`](src/lib/machine/options.ts) fetches this
once via a Zustand store (`useMachineOptionsStore`), gated by `BootGate`
the same way as app settings, and exposes it through `useMachineOptions()`
- the one place any new consumer imports the option lists from rather than
redeclaring its own copy. `originOffsetXMm`/`originOffsetYMm`
are measured in mm from `originCorner`, inward along each axis, to the
plotter's actual physical zero — for machines whose travel area is larger
than the bed, this lets the origin sit away from (including outside) the bed
rect; both `EditorCanvas` and `Ruler` account for the offset when placing
the origin marker and tick labels. This backend-owns-state /
frontend-owns-UI split is the pattern for future domain state — see "State
ownership" above.

### Generated TypeScript bindings

Rust is the source of truth for any type or Tauri command signature the
frontend also needs to know about — never hand-declare a TS type/union
that mirrors a `#[derive(Serialize/Deserialize)]` Rust type, and never
hand-write an `invoke("command_name", ...)` call. Both are generated into
[`src/generated/`](src/generated/) (`types.ts`, `commands.ts`, `index.ts`),
committed (not gitignored, except `.typecache`). Whoever changes a Rust
type/command that affects them must rebuild once (`pnpm dev` or
`cargo build` in `src-tauri` both trigger it) and commit the diff in the
same change, the same discipline as keeping AGENTS.md current (above).

Generation comes from [tauri-typegen](https://crates.io/crates/tauri-typegen),
wired into [`src-tauri/build.rs`](src-tauri/build.rs) via
`tauri_typegen::BuildSystem::generate_at_build_time()`, which runs
automatically on every `cargo build`/`pnpm dev`/`pnpm build` and only
regenerates when the relevant Rust source actually changed (cached via
`src/generated/.typecache`). Config lives under `plugins.typegen` in
[`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json) (`projectPath`/
`outputPath` are relative to `src-tauri/`, not the repo root). `types.ts`
covers types referenced by `#[tauri::command]` functions (e.g.
`MachineSettings`, `AppSettings`); `commands.ts` gives each command a typed
async wrapper (`getSettings()`, `saveSettings(params)`, etc.) with
`AppHandle`/`Window`/`State` params correctly dropped from the frontend
signature, since Tauri injects those at the runtime boundary rather than
the JS caller supplying them.

**Enum variant renames need per-variant `#[serde(rename = "...")]`, not
`#[serde(rename_all = ...)]`.** tauri-typegen's plain-TypeScript generator
(`"validationLibrary": "none"`, what this project uses) doesn't apply
`rename_all`'s PascalCase→other-case conversion to enum variants — it
emits the raw Rust variant name instead, which silently produces a union
type that doesn't match what serde actually puts on the wire. `OriginCorner`
and `Firmware` in [`src-tauri/src/machine.rs`](src-tauri/src/machine.rs)
work around this with an explicit `#[serde(rename = "...")]` on every
variant (see the comment there); its test module has a regression test
(`origin_corner_serializes_to_kebab_case`/`firmware_serializes_to_lowercase`)
that fails if this regresses. Any new serialized enum whose frontend type
comes from `src/generated/` needs the same per-variant treatment — diff
`src/generated/types.ts` after adding one to make sure the union values
actually match the `#[serde(rename)]`s, don't assume `rename_all` "just
works" here the way it does for struct fields (which this bug doesn't
affect).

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
