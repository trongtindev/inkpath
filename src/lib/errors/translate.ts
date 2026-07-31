import type { TFunction } from "i18next";
import { parseAppError } from "./parse";
import { ERROR_MESSAGE_KEYS } from "./messages";

/**
 * Resolves whatever a rejected `invoke()` call threw to a translated,
 * user-facing message - the one place call sites go from a raw backend
 * rejection to display text, so none of them need to know about the
 * `{code, params}` wire convention themselves.
 */
export function translateAppError(t: TFunction, raw: unknown): string {
  const error = parseAppError(raw);
  if (!error) return t("errors.unknown");
  // The key is resolved dynamically through the compiler-checked
  // ERROR_MESSAGE_KEYS map above rather than a literal, so it can't be
  // narrowed to i18next's literal key union - passing a `defaultValue`
  // is what lets t() accept a plain `string` key here.
  return t(ERROR_MESSAGE_KEYS[error.code], { ...error.params, defaultValue: error.code });
}
