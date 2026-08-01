import { create } from "zustand";
import {
	getAppSettings,
	setAppSettings,
	useAppSettings,
} from "@/lib/settings/store";
import type { MachineSettings } from "./types";

/**
 * Machine settings are backend state (see `src-tauri/src/machine.rs`)
 * - the canonical value lives in `AppSettings.machine`
 * (src/lib/settings/store.ts), loaded once at boot and pushed back through
 * `save_settings` on every change. This module just exposes a
 * domain-shaped read/write view over that, plus the settings-dialog's own
 * open/closed state, which is frontend-only and never sent to the backend.
 * Only safe to call once settings have finished loading - see
 * `useAppSettings()`/`getAppSettings()`.
 */
export function useMachineSettings(): MachineSettings {
	return useAppSettings().machine;
}

export function setMachineSettings(settings: MachineSettings): void {
	setAppSettings({ ...getAppSettings(), machine: settings });
}

interface MachineSettingsUiState {
	isSettingsDialogOpen: boolean;
	openSettingsDialog: () => void;
	closeSettingsDialog: () => void;
}

export const useMachineSettingsUiStore = create<MachineSettingsUiState>(
	(set) => ({
		isSettingsDialogOpen: false,
		openSettingsDialog: () => set({ isSettingsDialogOpen: true }),
		closeSettingsDialog: () => set({ isSettingsDialogOpen: false }),
	}),
);
