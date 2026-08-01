import { ERROR_MESSAGE_KEYS } from "./messages";
import type {
	DocumentErrorCode,
	GcodeErrorCode,
	OverlayErrorCode,
	SettingsErrorCode,
} from "./types";

export type KnownErrorCode =
	| SettingsErrorCode
	| DocumentErrorCode
	| GcodeErrorCode
	| OverlayErrorCode;

export interface AppError {
	code: KnownErrorCode;
	params: Record<string, string>;
}

function isKnownErrorCode(value: unknown): value is KnownErrorCode {
	return typeof value === "string" && value in ERROR_MESSAGE_KEYS;
}

/**
 * Backend commands reject with a `{code, params}` object (see `AppError` in
 * `src-tauri/src/error.rs`) rather than a human-readable sentence - Tauri
 * serializes it over IPC on its own, so a rejected `invoke()` call already
 * throws the parsed object, not a string to re-parse. Returns `null` for
 * anything that doesn't match this shape - a non-AppError rejection (e.g. a
 * raw JS/serialization error) should fall back to a generic message, not
 * throw here.
 */
export function parseAppError(raw: unknown): AppError | null {
	if (typeof raw !== "object" || raw === null || !("code" in raw)) return null;

	const code = (raw as { code: unknown }).code;
	if (!isKnownErrorCode(code)) return null;

	const params = (raw as { params?: unknown }).params;
	return {
		code,
		params:
			typeof params === "object" && params !== null
				? (params as Record<string, string>)
				: {},
	};
}
