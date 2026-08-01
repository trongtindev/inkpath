# Settings & boot

App-wide settings are resolved and persisted entirely in Rust. The frontend
only ever holds a read-through copy.

## What it does

- **Rust is source of truth**: settings live in
  `<app config dir>/settings.json`, managed by `settings.rs`.
- **Versioned schema**: `schema_version` / `CURRENT_SCHEMA_VERSION`.
  `migrate_value` walks a raw JSON value forward version-by-version before
  deserialization. Add a new migration arm (not a rename in place) when a
  future field change needs more than `#[serde(default)]` to resolve safely.
- **Corrupt-file fallback**: anything that fails to parse (corrupt file,
  wrong types, a version with no migration path) falls back to
  `AppSettings::default()` rather than failing boot.
- **BootGate**: `BootGate` (in `App.tsx`, inside `AppShell`) calls the
  store's `boot()` on startup, which invokes the Rust `boot` command
  (migrates + normalizes the on-disk file) followed by `get_settings`.
  Renders a loading spinner while booting, a retryable error state if IPC
  throws, and only renders children when `"ready"`.
- **No fake defaults**: `settings` is `AppSettings | null` until `boot()`
  resolves. `useAppSettings()`/`getAppSettings()` throw rather than assert
  non-null if called too early or after a failed boot.

## Settings structure

`AppSettings` embeds domain sections:
- `machine` — see [machine-settings.md](machine-settings.md)
- `page_setup` — see [page-setup.md](page-setup.md)
- `editor` — see [preferences.md](preferences.md)
- output/editor defaults (flatten tolerance, coord precision, defaults,
  thumbnail settings)

## Key files

- `src-tauri/src/settings.rs` — `AppSettings`, migration, `boot` /
  `get_settings` / `save_settings` commands, `SettingsErrorCode`
- `src-tauri/src/error.rs` — `AppError<C>` envelope, shape constructors
- `src/lib/settings/store.ts` — Zustand store: `boot()`,
  `useAppSettings()`, `useBootStatus()`, `setAppSettings()`
- `src/lib/settings/types.ts` — re-exports generated `AppSettings`
- `src/components/layout/BootGate.tsx` — boot loading/error gate
- `src/lib/errors/` — `parse.ts`, `messages.ts`, `translate.ts`

## Adding a new persisted setting

Add a field to the Rust struct (with `#[serde(default)]` + a default
function), rebuild once to regenerate the frontend type, then read/write it
through the settings store. Never invent a new persistence mechanism or
reach for localStorage.
