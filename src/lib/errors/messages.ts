import type { SettingsErrorCode, DocumentErrorCode, GcodeErrorCode, OverlayErrorCode } from "./types";

export type AppErrorCode = SettingsErrorCode | DocumentErrorCode | GcodeErrorCode | OverlayErrorCode;

export const ERROR_MESSAGE_KEYS: Record<AppErrorCode, string> = {
  "config-dir-resolve-failed": "errors.config-dir-resolve-failed",
  "settings-read-failed": "errors.settings-read-failed",
  "settings-dir-create-failed": "errors.settings-dir-create-failed",
  "settings-serialize-failed": "errors.settings-serialize-failed",
  "settings-write-failed": "errors.settings-write-failed",
  "object-not-found": "errors.object-not-found",
  "invalid-font-size": "errors.invalid-font-size",
  "font-load-failed": "errors.font-load-failed",
  "glyph-outline-failed": "errors.glyph-outline-failed",
  "missing-pen-commands": "errors.missing-pen-commands",
  "gcode-write-failed": "errors.gcode-write-failed",
  "thumbnail-render-failed": "errors.thumbnail-render-failed",
  "image-read-failed": "errors.image-read-failed",
};
