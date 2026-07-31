import { create } from "zustand";

interface GcodeExportUiState {
  isExporting: boolean;
  setExporting: (value: boolean) => void;
}

export const useGcodeExportUiStore = create<GcodeExportUiState>((set) => ({
  isExporting: false,
  setExporting: (value) => set({ isExporting: value }),
}));
