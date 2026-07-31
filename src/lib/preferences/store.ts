import { create } from "zustand";
import { getAppSettings, setAppSettings, useAppSettings } from "@/lib/settings/store";
import type { EditorPreferences } from "@/generated/types";

/**
 * Editor preferences are backend state (see `src-tauri/src/editor.rs`) — the
 * canonical value lives in `AppSettings.editor` (src/lib/settings/store.ts),
 * loaded once at boot and pushed back through `save_settings` on every change.
 * This module exposes a domain-shaped read/write view over that, plus the
 * preferences dialog's own open/closed state and a center-on-selection nonce
 * the ObjectListPanel bumps to ask the EditorCanvas to pan to the selected
 * object. Only safe to call once settings have finished loading — see
 * `useAppSettings()`/`getAppSettings()`.
 */
export function useEditorPreferences(): EditorPreferences {
  return useAppSettings().editor;
}

export function setEditorPreferences(prefs: EditorPreferences): void {
  setAppSettings({ ...getAppSettings(), editor: prefs });
}

interface PreferencesUiState {
  isPreferencesDialogOpen: boolean;
  openPreferencesDialog: () => void;
  closePreferencesDialog: () => void;
  /** Bumped by the ObjectListPanel when auto-center is on; EditorCanvas
   *  watches this nonce to pan to the selected object. */
  centerOnSelectionNonce: number;
  requestCenterOnSelection: () => void;
}

export const usePreferencesUiStore = create<PreferencesUiState>((set) => ({
  isPreferencesDialogOpen: false,
  openPreferencesDialog: () => set({ isPreferencesDialogOpen: true }),
  closePreferencesDialog: () => set({ isPreferencesDialogOpen: false }),
  centerOnSelectionNonce: 0,
  requestCenterOnSelection: () =>
    set((state) => ({ centerOnSelectionNonce: state.centerOnSelectionNonce + 1 })),
}));
