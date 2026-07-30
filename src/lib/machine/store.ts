import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MachineSettings } from "./types";

export const DEFAULT_MACHINE_SETTINGS: MachineSettings = {
  bedWidthMm: 300,
  bedHeightMm: 300,
  originCorner: "front-left",
};

interface MachineSettingsState {
  settings: MachineSettings;
  setMachineSettings: (settings: MachineSettings) => void;
  isSettingsDialogOpen: boolean;
  openSettingsDialog: () => void;
  closeSettingsDialog: () => void;
}

export const useMachineSettingsStore = create<MachineSettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_MACHINE_SETTINGS,
      setMachineSettings: (settings) => set({ settings }),
      isSettingsDialogOpen: false,
      openSettingsDialog: () => set({ isSettingsDialogOpen: true }),
      closeSettingsDialog: () => set({ isSettingsDialogOpen: false }),
    }),
    {
      name: "inkpath-machine-settings",
      partialize: (state) => ({ settings: state.settings }),
    },
  ),
);

export function useMachineSettings(): MachineSettings {
  return useMachineSettingsStore((state) => state.settings);
}

export function setMachineSettings(settings: MachineSettings): void {
  useMachineSettingsStore.getState().setMachineSettings(settings);
}
