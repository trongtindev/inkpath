/**
 * Central catalog of action ids the pipeline can dispatch. Add a new id here
 * when a feature exposes a UI-triggerable action (menu item, toolbar button,
 * keyboard shortcut); the feature then registers a handler for it via
 * `registerAction` - see `registry.ts`.
 */
export type ActionId =
  | "machine.openSettings"
  | "preferences.open"
  | "pageSetup.open"
  | "tools.addText"
  | "document.exportGcode"
  | "document.undo"
  | "document.redo";
