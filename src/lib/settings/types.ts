/**
 * App-wide preferences. Generated from the Rust `AppSettings` struct
 * (src-tauri/src/settings.rs) by tauri-typegen, which runs automatically
 * from `src-tauri/build.rs` on every `cargo build`/`tauri dev`/`tauri
 * build` (see `src/generated/`) - Rust is the source of truth for this
 * shape, don't hand-declare it here. Other features add their own section
 * as a field on the Rust struct when they need something persisted
 * globally, give it a Rust-side default, then rebuild once to regenerate
 * and commit the result.
 *
 * This is the canonical shape of app state: the backend owns and persists
 * it, the frontend only ever holds a read-through copy plus its own
 * UI-only state (dialog open/closed, form drafts, etc).
 */
export type { AppSettings } from "@/generated/types";
