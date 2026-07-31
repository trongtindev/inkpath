import type { SettingsErrorCode } from "./types";

/**
 * Maps each backend `SettingsErrorCode` to the i18n key of its translated
 * message. A `Record<SettingsErrorCode, string>` so the compiler fails to
 * build if a new code is added on the Rust side without a matching entry
 * here - same idiom as `src/lib/machine/options.ts`'s option-label maps.
 */
export const ERROR_MESSAGE_KEYS: Record<SettingsErrorCode, string> = {
  "config-dir-resolve-failed": "errors.config-dir-resolve-failed",
  "settings-read-failed": "errors.settings-read-failed",
  "settings-dir-create-failed": "errors.settings-dir-create-failed",
  "settings-serialize-failed": "errors.settings-serialize-failed",
  "settings-write-failed": "errors.settings-write-failed",
};
