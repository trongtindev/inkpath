import { create } from "zustand";
import type { OverlayImage } from "./types";

/**
 * Overlay image state — frontend-only, session-only, not persisted, not
 * part of the GCode pipeline. Images render as SVG `<image>` elements
 * behind document objects on the editor canvas, as a visual reference
 * layer for users to map objects onto.
 *
 * The only IPC interaction is `readImageFile` (Rust reads the file from
 * disk and returns a `data:` URL); all state mutations after that are
 * local.
 */
interface OverlayStoreState {
  images: OverlayImage[];
  addImage: (image: OverlayImage) => void;
  updateImage: (id: string, patch: Partial<OverlayImage>) => void;
  deleteImage: (id: string) => void;
}

export const useOverlayStore = create<OverlayStoreState>((set) => ({
  images: [],
  addImage: (image) => set((state) => ({ images: [...state.images, image] })),
  updateImage: (id, patch) =>
    set((state) => ({
      images: state.images.map((img) => (img.id === id ? { ...img, ...patch } : img)),
    })),
  deleteImage: (id) =>
    set((state) => ({ images: state.images.filter((img) => img.id !== id) })),
}));

interface PageSetupUiState {
  isPageSetupDialogOpen: boolean;
  openPageSetupDialog: () => void;
  closePageSetupDialog: () => void;
}

export const usePageSetupUiStore = create<PageSetupUiState>((set) => ({
  isPageSetupDialogOpen: false,
  openPageSetupDialog: () => set({ isPageSetupDialogOpen: true }),
  closePageSetupDialog: () => set({ isPageSetupDialogOpen: false }),
}));
