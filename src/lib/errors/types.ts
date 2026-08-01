// SettingsErrorCode and DocumentErrorCode are generated from
// src-tauri/src/settings.rs and src-tauri/src/document.rs by tauri-typegen
// (see src/generated/) - the Rust domains are the source of truth for which
// codes exist, don't hand-declare them here. Rebuild once (`pnpm dev` or
// `cargo build` in src-tauri) and commit the result after adding a new
// variant.
export type {
	DocumentErrorCode,
	GcodeErrorCode,
	OverlayErrorCode,
	SettingsErrorCode,
} from "@/generated/types";
