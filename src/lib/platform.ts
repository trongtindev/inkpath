/**
 * True when running inside the Tauri desktop shell, false in a plain browser.
 * Use this to gate native-only features (filesystem, serial port, dialogs)
 * and fall back to web equivalents (blob download, Web Serial API) otherwise.
 */
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}
