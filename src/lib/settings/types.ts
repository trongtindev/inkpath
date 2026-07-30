/**
 * App-wide preferences, mirrored from the Rust `AppSettings` struct
 * (src-tauri/src/settings.rs). Other features add their own section here as
 * a field when they need something persisted globally - give it a default
 * in both `DEFAULT_APP_SETTINGS` (store.ts) and the Rust struct so older
 * settings files resolve cleanly instead of failing to parse.
 */
export interface AppSettings {
  schemaVersion: number;
}
