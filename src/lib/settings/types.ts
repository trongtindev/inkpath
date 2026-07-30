import type { MachineSettings } from "@/lib/machine/types";

/**
 * App-wide preferences, mirrored from the Rust `AppSettings` struct
 * (src-tauri/src/settings.rs). Other features add their own section here as
 * a field when they need something persisted globally - give it a default
 * in both `DEFAULT_APP_SETTINGS` (store.ts) and the Rust struct so older
 * settings files resolve cleanly instead of failing to parse.
 *
 * This is the canonical shape of app state: the backend owns and persists
 * it, the frontend only ever holds a read-through copy plus its own
 * UI-only state (dialog open/closed, form drafts, etc).
 */
export interface AppSettings {
  schemaVersion: number;
  machine: MachineSettings;
}
