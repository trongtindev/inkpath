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

## Keeping feature docs and README current

Feature overviews live in [`docs/features/`](docs/features/) (one file per
feature) and are linked from the Features section of [`README.md`](README.md).
Whenever a code change adds, removes, or changes a user-facing feature —
new capability, renamed dialog, removed tool, changed behavior — update the
matching `docs/features/<feature>.md` and the README Features list in the
same change, the same discipline as keeping AGENTS.md current (above). A
new feature gets a new `docs/features/<feature>.md` file and a new bullet
in the README Features list; a removed feature has its doc file deleted and
its README bullet removed. Don't leave a doc that describes a feature that
no longer exists, and don't leave a feature undocumented. The feature docs
are overviews (what it does, key files, how it fits) — AGENTS.md remains the
detailed agent-facing implementation guide; don't duplicate AGENTS.md's
implementation detail into the feature docs, point to it instead.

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

### Document state

Document state (the objects placed on the canvas) is session-only,
in-memory on the Rust side — the first piece of non-settings app state in
the codebase, and the first use of `app.manage(...)` with a
`Mutex<DocumentState>` (see [`src-tauri/src/document.rs`](src-tauri/src/document.rs)).
It is not persisted to `settings.json` and does not survive app restart —
no project save/open exists yet. `DocumentState` holds the `objects` vector
and `selected_id`, but only `objects` (wrapped in `Arc`) participates in
undo/redo — selection is ephemeral and deliberately excluded from
`HistoryEntry`, so undo/redo never clobsters the user's current selection.
Undo/redo uses an Arc-snapshot stack: `mark_history()` takes an
`Arc::clone` of the current objects vector (O(1)), the stack caps at 100
entries, and undo/redo swaps the `Arc` pointer rather than cloning the
data — the rnote pattern. Delete is soft (`is_deleted: bool` flag on
`DocumentObject`, not a vector splice) so undo resurrects by unflagging —
the Excalidraw pattern. `bail_to_mark()` discards all history entries
since the last mark, used by Escape during drag to snap back to the
gesture boundary.

The frontend store
([`src/lib/document/store.ts`](src/lib/document/store.ts)) is a
read-through view with a sync contract tuned per operation type:
pessimistic `await` for mutations that must confirm (add/delete/clone —
the Mutex is instant, no perceptible tele), optimistic fire-and-forget
for ephemeral state (selection, `markHistory` — never blocks the UI), and
local `useState` during drag (0 IPC per tick — the drag gesture updates a
local position state on every `d3-drag` "drag" event, committing to the
backend only on "end"). Per-keystroke text edits are pessimistic `await`
(Mutex instant) but outline regeneration is debounced 300ms so the
canvas doesn't re-fetch glyph paths on every keystroke. This split is
the pattern for future domain state that needs both responsiveness and
correctness — see "State ownership" above.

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

The current `ActionId` catalog includes `machine.openSettings`,
`tools.addText` (adds a text object at bed center — registered in
[`src/lib/editor/actions.ts`](src/lib/editor/actions.ts)), and
`document.exportGcode`/`document.undo`/`document.redo` (registered in
[`src/lib/document/actions.ts`](src/lib/document/actions.ts)). Delete and
clone from the object list panel are the explicit carve-out: they call
the document store directly (`useDocumentStore.getState().deleteObject()`
/ `cloneObject()`) rather than going through `runAction`, because the
panel is in the same feature area as the store — the action pipeline
exists to keep *cross-feature* callers decoupled, not to force a feature
to route through an indirection layer to reach its own store.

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
rather than CSS. Pan is bound to the right mouse button (left-click is
reserved for object selection/drag — the `d3-zoom` filter passes only
`button === 2`, wheel, and touch events, and the context menu is
suppressed). The zoom behavior's pan extent is deliberately sized off
`minScale` (not the current scale) to avoid a "jump to center" bug on the
first interaction — see the comment in that file before changing extent
logic. Bed size and origin corner come from machine settings (below); origin
corner determines which corner of the SVG rect the origin marker is drawn
at.

Document objects render as SVG children of the zoom/pan `<g>` group.
[`TextObjectNode`](src/components/editor/objects/TextObjectNode.tsx)
renders text objects as `<path>` elements (not `<text>`) using glyph
outline data from the Rust `get_text_outlines` command — WYSIWYG with
export, no browser font rendering. Drag-to-move is `d3-drag` wired in
[`use-object-drag.ts`](src/hooks/use-object-drag.ts): local `useState`
during drag (0 IPC per tick), commit to backend only on "end". Live grid
snap during drag — the object jumps to grid lines as the pointer moves,
not only on release. d3-drag's `event.x`/`event.y` are the pointer's
position in the **container's** coordinate system — the container is the
drag-bound element's `parentNode` (the zoom/pan `<g>`), so they are
absolute bed-mm, used directly (NOT relative to the object — adding the
object's start position double-counts and causes a teleport). The
drag-bound outer `<g>` transform stays fixed at the object's position
for the entire gesture; the drag offset is applied to a child `<g>`
instead. A `dragged` flag prevents the "end" handler from firing on a
pure click (no pointer movement), so clicking to select doesn't teleport
the object to a snap point. [`SelectionOverlay`](src/components/editor/objects/SelectionOverlay.tsx)
draws the dashed bounding box around the selected object.
[`OriginAxisGizmo`](src/components/editor/OriginAxisGizmo.tsx) draws the
X/Y axis arrows at the origin corner. The left sidebar
([`ObjectListPanel`](src/components/editor/ObjectListPanel.tsx) +
[`ObjectPropertiesPanel`](src/components/editor/ObjectPropertiesPanel.tsx))
and the toolbar
([`EditorToolbar`](src/components/editor/EditorToolbar.tsx)) are composed
by [`EditorLayout`](src/components/editor/EditorLayout.tsx).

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
mm, firmware, pen-lift mechanism, pen settings, motion/velocity settings,
and output/editor defaults; default origin is back-left with zero offset,
default firmware is Grbl, default pen-lift is ZAxis with `down_z: 0.0`/
`up_z: 5.0` — universal, works on any GCode firmware including Klipper 3D
printers with a pen on the Z-axis) is backend state: the
`MachineSettings`/`OriginCorner`/`Firmware`/`PenLiftKind`/`PenLiftConfig`/
`PenConfig` types live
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
`OriginCorner`/`Firmware`/`MachineSettings`/`PenLiftKind`/`PenLiftConfig`/
`PenConfig` generated from `machine.rs` rather than hand-declaring them
(pure type re-exports only — no runtime values in this file).
`MachineSettingsDialog`'s dropdowns get their value lists from the Rust
`machine_options` command ([`src-tauri/src/machine.rs`](src-tauri/src/machine.rs)),
which returns every `OriginCorner`/`Firmware`/`PenLiftKind` variant via
their respective `::ALL` arrays - adding a variant there is the only
place that needs to change on the Rust side. Rust ships values only, not
display text (see "Internationalization (i18n)" below for why);
`src/lib/machine/options.ts` fetches the value lists once via a Zustand
store (`useMachineOptionsStore`), gated by `BootGate` the same way as
app settings, exposes them through `useMachineOptions()`, and resolves
each value to a translated label via `getOriginCornerLabel()`/
`getFirmwareLabel()`/`getPenLiftKindLabel()` - the compiler-checked
`Record<OriginCorner | Firmware | PenLiftKind, string>` key maps in that
same file are the one place any new consumer should read labels from,
rather than redeclaring its own copy. `originOffsetXMm`/`originOffsetYMm`
are measured in mm from `originCorner`, inward along each axis, to the
plotter's actual physical zero — for machines whose travel area is larger
than the bed, this lets the origin sit away from (including outside) the bed
rect; both `EditorCanvas` and `Ruler` account for the offset when placing
the origin marker and tick labels. This backend-owns-state /
frontend-owns-UI split is the pattern for future domain state — see "State
ownership" above.

`PenLiftConfig` (`PenLiftKind::ZAxis { down_z, up_z }` /
`PenLiftKind::Servo { pin, down_angle, up_angle }` /
`PenLiftKind::Custom`) owns the pen up/down mechanism — separate from
firmware dialect, since a Klipper 3D printer with a pen on Z uses the same
`G0 Z` commands as a Grbl DIY plotter. The GCode pipeline's
`FirmwareGcodeProfile` trait dispatches pen-lift commands through
`PenLiftConfig` (see "GCode generation" below). Non-empty
`gcodeMacros.penDownCommand`/`penUpCommand` override the derived default
for any mechanism. `PenConfig` (nib size in mm) drives hatch-fill line
spacing — `fill.rs` uses it as the scan-line interval. Motion settings
(`travel_velocity_mm_per_min`, `draw_velocity_mm_per_min`,
`travel_accel_mm_per_s2`, `draw_accel_mm_per_s2`) and output/editor
defaults (`flatten_tolerance_mm`, `gcode_coord_precision`, `default_text`,
`default_font_size_mm`, `clone_offset_mm`, `embed_thumbnail`,
`thumbnail_size_px`) all live on `MachineSettings`
with defaults from named constants, not magic numbers.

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

### Internationalization (i18n)

All user-facing text renders through `react-i18next`'s `t()`, never as a
literal string in JSX/TS. [`src/lib/i18n/index.ts`](src/lib/i18n/index.ts)
initializes `i18next` synchronously with a single static resource bundle
([`src/locales/en/translation.json`](src/locales/en/translation.json)),
imported once for its side effect in `main.tsx` before the app renders;
[`src/lib/i18n/i18next.d.ts`](src/lib/i18n/i18next.d.ts) augments
`CustomTypeOptions` off that bundle so `t()` keys are compiler-checked.
Only `en` exists today - adding a locale later means adding another entry
to the `resources` object in `src/lib/i18n/index.ts` plus its own
`src/locales/<lng>/translation.json`, and eventually a language switcher
(none exists yet, since there's nothing to switch to). Translation keys
are nested by domain (`menubar.*`, `machine.dialog.*`,
`machine.originCorner.*`, `errors.*`, etc.) mirroring the app's feature
structure, not one flat namespace.

Most call sites use the `useTranslation()` hook directly. Two places
resolve a key that's only known as a `string` at the call site rather than
a literal (looked up from a `Record<Union, string>` key map, e.g.
`src/lib/machine/options.ts`'s label maps or
`src/lib/machine/gcodeMacroFields.ts`) - i18next's typed `t()` only accepts
a widened `string` key when a `defaultValue` is supplied, so
`translateKey(t, key)` in `src/lib/i18n/index.ts` centralizes that instead
of every call site remembering to pass one.

The backend never ships display text itself - see "Backend error
convention" below for why - so any value Rust owns that needs a label
(`OriginCorner`, `Firmware`) is resolved to translated text on the
frontend, keyed off the generated union, per "No hardcoded copies of
shared/derived data" above.

### Backend error convention: codes and params, never sentences

Fallible `#[tauri::command]`s return `Result<T, AppError<C>>` directly -
`AppError` is `Serialize`, so Tauri encodes it over IPC on its own; a
rejected `invoke()` call on the frontend already throws the parsed
`{code, params}` object, never a string to re-parse.
[`src-tauri/src/error.rs`](src-tauri/src/error.rs) owns only the generic,
domain-agnostic side of this: `AppError<C: ErrorCode>` (the `{code,
params}` envelope, generic over the code type), the `pub(crate)` `new`
primitive, and a small number of `pub(crate)` constructors - one per
distinct error *shape*, not per code - built on top of it, e.g.
`from_source(code, source)` for "wrap a lower-level source error".
`error.rs` never names a specific failure case and never imports a domain
module - it has no business knowing what can go wrong in `settings.rs` any
more than `error.rs` should know about a future `machine.rs` failure.
Domains never freehand-construct an `AppError` - they call the matching
shape constructor directly at each `map_err` site with their own code.

`params` never carries the underlying error's own text - `from_source`
logs it (see "Backend logging" below) instead of forwarding it, since raw
OS/library error text reads as an English sentence, which the frontend
must never receive. `params` is reserved for structured values a future
shape constructor attaches deliberately (e.g. a setting key), not for
whatever a `source` error happens to say.

Each domain instead owns its *own* error code enum, implementing the
`ErrorCode` marker trait to plug into `AppError<C>`. `settings.rs` defines
`SettingsErrorCode` (with a per-variant `#[serde(rename = "...")]`, same
tauri-typegen limitation as `OriginCorner`/`Firmware` - see "Generated
TypeScript bindings" above) and calls it directly:
`.map_err(|e| AppError::from_source(SettingsErrorCode::SettingsReadFailed, e))?`.
Adding a new settings failure case means adding a variant to
`SettingsErrorCode` (with its `#[serde(rename)]`) and a matching `errors.*`
i18n key - never a wrapper method, and never a new variant on some shared
enum in `error.rs`. A future domain with a differently-shaped failure (e.g.
`field`/`reason` params instead of `source`) gets its own new shape
constructor added alongside `from_source` in `error.rs`, without touching
`from_source` or any existing call site.

Each domain owning its *code type* (not just the specific variant) means
`error.rs` never has a reason to hold every domain's codes in one enum as
the app grows - it only ever owns the shape constructors, never the codes
themselves.

Command signatures still need a real `Ok` type for typegen to introspect,
since it never looks at `Err` - `settings_error_codes()` in `settings.rs`
is a command that exists solely so typegen picks up `SettingsErrorCode`
into `src/generated/types.ts` anyway, the same "expose every variant via a
real command" trick `machine_options` uses for `OriginCorner`/`Firmware`;
it has no frontend caller. A future domain with its own error enum adds
its own equivalent bait command, co-located with that enum, rather than
routing through `error.rs`.

On the frontend, [`src/lib/errors/`](src/lib/errors/) is the one place
that understands this wire format: `parse.ts`'s `parseAppError()` narrows
a rejected `invoke()` call's thrown value down to `{code, params}`
(returning `null` for anything that doesn't match - a non-`AppError`
rejection shouldn't throw), `messages.ts`'s `ERROR_MESSAGE_KEYS` is a
compiler-checked `Record<SettingsErrorCode | DocumentErrorCode | GcodeErrorCode, string>`
mapping each code to its translation key, and `translate.ts`'s
`translateAppError(t, raw)` is what every catch site actually calls to go
from a raw rejection to a translated message - see its use in
`src/lib/settings/store.ts` (`boot()`'s error state, and
`setAppSettings()`'s persist-failure `toast.error(...)` via `sonner`),
`src/lib/machine/options.ts`'s `load()`, and
`src/lib/document/actions.ts`'s export catch. `BootGate` renders
whichever of those translated messages caused the failure it's showing.

This code-plus-params shape is the standing rule for any future
backend→frontend communication that carries user-facing text, not just
command errors - a future Tauri `emit`-based push event should follow the
same convention rather than emitting a display string.

### Backend logging

[`src-tauri/src/lib.rs`](src-tauri/src/lib.rs)'s `log_plugin()` registers
`tauri-plugin-log`, writing to the OS log directory (`LogDir`, one file,
`Debug` level in dev builds / `Info` in release). Rust code never calls
the `log` crate's macros directly - it uses `tracing`'s (`error!`, `info!`,
...), which `tracing`'s `log` feature (enabled in `Cargo.toml`) redirects
into the `log` facade that the plugin's backend actually subscribes to.
This is what makes `AppError::from_source` logging the source error (see
"Backend error convention" above) actually land somewhere: without a
domain writing a single line of logging code itself, every `from_source`
call is diagnosable after the fact from the log file, while the frontend
only ever receives the bare `code`.

### GCode generation

GCode generation lives in [`src-tauri/src/gcode/`](src-tauri/src/gcode/)
(mod, format, firmware, vectorize, coords, fill, font, thumb). The pipeline is
hardcoded and kind-agnostic: it owns the structure (job start → pen down →
draw → pen up → ... → job end), and never branches on `ObjectKind` or
`PenLiftKind` — those are dispatched to the modules that own them.

**Ownership boundaries** (the standing rule for extending the pipeline):
- **Core pipeline** (`format.rs`) owns structure: kind-agnostic,
  firmware-agnostic, never branches on `ObjectKind`/`PenLiftKind`. Adding
  a firmware/pen-lift/object-kind = add a match arm + impl/function, core
  pipeline unchanged.
- **`FirmwareGcodeProfile` trait** (`firmware.rs`) owns firmware syntax:
  accel setup strings, feed-rate format, servo command syntax, exclude-object
  markers (`exclude_object_start`/`exclude_object_end`/`exclude_object_define`).
  One impl per `Firmware` value (Grbl/Klipper/Marlin/Custom), registered via
  factory match on `MachineSettings.firmware`. Servo command syntax +
  accel setup strings are unverified conventions — documented as such;
  user must confirm against their controller. ZAxis pen lift (`G0 Z`) is
  standard GCode, no verification needed. `exclude_object_define` emits
  `EXCLUDE_OBJECT_DEFINE NAME=... CENTER=... POLYGON=[[...]]` (Klipper only)
  in the header with each object's bounding box in GCode output coordinates,
  so Klipper's exclude-object UI and `BED_MESH_CALIBRATE ADAPTIVE=1` have the
  geometry they need — InkPath emits the metadata only, the user adds the
  mesh command in their own start macro when they want adaptive probing.
- **`PenLiftConfig`** (`machine.rs`) owns pen-lift content: the trait
  dispatches pen up/down commands through it. `PenLiftKind::ZAxis` emits
  `G0 Z{down}`/`G0 Z{up}`; `Servo` emits firmware-specific servo
  commands; `Custom` requires user-supplied macros. Non-empty
  `gcodeMacros.penDownCommand`/`penUpCommand` override the derived
  default for any mechanism.
- **`vectorize::object_to_outlines`** (`vectorize.rs`) owns kind-specific
  outline generation: registered via exhaustive match on `ObjectKind`
  (currently `Text` only; `Path`/`Image` future). Text vectorization uses
  `rustybuzz` (full Harfbuzz shaping) + `ttf-parser` (outline extraction)
  + `kurbo` (bezier flattening) — the standard Rust text→path stack
  (same crates `usvg` uses internally), applied directly to
  `DocumentObject` without an SVG layer.
- **`fill::hatch_fill`** (`fill.rs`) owns fill-specific path generation:
  `lyon_algorithms` hatch fill. Core branches on `object.fill` bool, not
  on fill algorithm. `PenConfig` (nib size in mm) drives scan-line
  spacing — `fill.rs` uses it as the interval.
- **`GcodeMacros`** (on `MachineSettings`) owns user-level hooks: 7
  hooks (`jobStart`/`jobEnd`/`beforePenDown`/`afterPenDown`/
  `afterPenUp`/`toolChange`/`layerChange`) mapped to the vpype-gcode
  structure. Non-empty macro = emitted verbatim at the hook point.
- **`thumb`** (`thumb.rs`) owns thumbnail rendering + encoding: renders
  the document's flattened paths (bed-space, pre-coords-transform) to a
  PNG via the `image` crate, base64-encodes it, and wraps it in the
  `; thumbnail begin`/`; thumbnail end` block that Moonraker/Mainsail/
  Fluidd read for their job-list preview. The format matches Moonraker's
  metadata parser: lowercase markers, three integers on the begin line
  (width, height, base64 data length), `; ` prefix on every line, 78-char
  base64 line width. `mod.rs` calls it once in the header; failure is
  non-fatal (logged + skipped, GCode still exports). Gated by
  `MachineSettings.embed_thumbnail`; size by `thumbnail_size_px`
  (clamped to `THUMBNAIL_MIN_SIZE_PX`..=`THUMBNAIL_MAX_SIZE_PX`).

**Coordinate convention**: axes-point-inward. All coordinates are
positive within the bed, regardless of `OriginCorner` — `coords.rs`
transforms object-space coordinates to bed-space based on origin corner
(see the pinned coordinate-transform tests in `document.rs`). Coordinate
precision is controlled by `gcode_coord_precision` (decimal places) on
`MachineSettings`.

**Toolchange future-proofing**: `DocumentObject.pen_id` (default 0)
exists; the pipeline groups objects by `pen_id` and emits the
`toolChange` macro between groups. No multi-pen UI exists yet — palette
UI + per-pen macros deferred. The `pen_id` field + pipeline grouping +
trait slot are ready for when it's needed.

**Font handling**: system fonts load via `fontdb` (no bundled font) —
same approach as Inkscape/vpype. `list_fonts` returns all system font
families as `FontInfo` for the font picker in `ObjectPropertiesPanel`.
`get_text_outlines` returns SVG path data strings per glyph for canvas
WYSIWYG — the same outlines preview and export use, no `<text>`, no
`@font-face`, no browser font rendering. `rustybuzz::ttf_parser` is the
re-export used for outline extraction (not `ttf-parser` directly — version
compat). `font_family` is a field on `ObjectKind::Text`. No font
fallback (missing glyph → visible gap + warning, not silent skip).

**Export flow**: `document.exportGcode` action (registered in
[`src/lib/document/actions.ts`](src/lib/document/actions.ts)) opens a
native save dialog via `tauri-plugin-dialog`, then calls the Rust
`export_gcode` command with the file path. The Rust side reads the
current `DocumentState`, runs the pipeline, and writes the `.gcode`
file. `tauri-plugin-dialog` is registered in
[`src-tauri/Cargo.toml`](src-tauri/Cargo.toml) and its save permission
is declared in
[`src-tauri/capabilities/default.json`](src-tauri/capabilities/default.json).

### UI components

shadcn/ui (`style: radix-nova`, base color `neutral`, no class prefix) with
Tailwind CSS v4. Generated primitives live in `src/components/ui/` — treat
these as generated/vendored (regenerate via the `shadcn` CLI rather than
hand-editing where possible) and put app-specific composition in
`src/components/editor/` and `src/components/layout/`. Path alias `@/*` ->
`./src/*` is configured in both `vite.config.ts` and `tsconfig.json` and
must be kept in sync if changed. Icons are `lucide-react`; theming goes
through `next-themes`; toasts through `sonner`.

### Extract tab content, big conditional blocks, and loop items into their own components

A dialog or panel that uses `<Tabs>` does not inline its `TabsContent`
bodies — each tab's content is its own component in a co-located
subdirectory (e.g. `src/components/editor/page-setup/PageTab.tsx`,
`OverlayTab.tsx`), and the dialog file is just the shell that wires
`<Tabs>`/`<TabsList>`/`<TabsContent>` to those components. The same
applies to any big conditional block (an `if/else` whose branches are
more than a few lines of JSX) and to repeated items inside a `.map()`
loop — the branch body or the loop item is its own component, not
inlined JSX. A component that has grown to inline more than one such
block has mixed too many concerns and needs to be split. The parent
passes data as props; the child owns its own hooks and handlers. This
keeps the shell readable, makes each concern independently testable,
and stops the parent from re-rendering when only one child's state
changes.

### No magic numbers in code

Every stroke width, dash length, opacity, debounce timeout, fit ratio,
font size, tick length, pixel thickness, or similar literal that appears
in JSX or component logic is a named constant from a dedicated constants
module, never an inline number. Canvas visual values live in
[`src/lib/editor/canvas-constants.ts`](src/lib/editor/canvas-constants.ts),
organized by the component that uses each value (bed border, page
border, grid, origin gizmo, selection overlay, text outline, ruler,
overlay placement). Scale-invariant values (stroke widths, dash lengths)
are stored in bed-mm and divided by `transform.k` at the use site so
they stay constant on screen regardless of zoom level. Any other domain
that accumulates its own literals (GCode pipeline, document logic, etc.)
gets its own `constants.ts` / `constants.rs` following the same pattern.
Adding a new visual or domain value means adding it to the constants
module and importing it, not typing a number into JSX or logic. The one
exception is Tailwind class strings like `grid-cols-[24px_1fr]` —
Tailwind's JIT needs static class strings, so the literal stays in the
class but must match the imported constant (e.g. `RULER_THICKNESS_PX`).

<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **inkpath** (1150 symbols, 2710 relationships, 93 execution flows). Use the GitNexus MCP tools to understand code, assess impact, and navigate safely.

> Index stale? Run `node .gitnexus/run.cjs analyze` from the project root — it auto-selects an available runner. No `.gitnexus/run.cjs` yet? `npx gitnexus analyze` (npm 11 crash → `npm i -g gitnexus`; #1939).

## Always Do

- **MUST run impact analysis before editing any symbol.** Before modifying a function, class, or method, run `impact({target: "symbolName", direction: "upstream"})` and report the blast radius (direct callers, affected processes, risk level) to the user.
- **MUST run `detect_changes()` before committing** to verify your changes only affect expected symbols and execution flows. For regression review, compare against the default branch: `detect_changes({scope: "compare", base_ref: "main"})`.
- **MUST warn the user** if impact analysis returns HIGH or CRITICAL risk before proceeding with edits.
- When exploring unfamiliar code, use `query({search_query: "concept"})` to find execution flows instead of grepping. It returns process-grouped results ranked by relevance.
- When you need full context on a specific symbol — callers, callees, which execution flows it participates in — use `context({name: "symbolName"})`.
- For security review, `explain({target: "fileOrSymbol"})` lists taint findings (source→sink flows; needs `analyze --pdg`).

## Never Do

- NEVER edit a function, class, or method without first running `impact` on it.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis.
- NEVER rename symbols with find-and-replace — use `rename` which understands the call graph.
- NEVER commit changes without running `detect_changes()` to check affected scope.

## Resources

| Resource | Use for |
|----------|---------|
| `gitnexus://repo/inkpath/context` | Codebase overview, check index freshness |
| `gitnexus://repo/inkpath/clusters` | All functional areas |
| `gitnexus://repo/inkpath/processes` | All execution flows |
| `gitnexus://repo/inkpath/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
|------|---------------------|
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->
