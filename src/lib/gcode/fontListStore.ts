import { create } from "zustand";
import i18n from "@/lib/i18n";
import { translateAppError } from "@/lib/errors/translate";
import { listFonts } from "@/generated/commands";
import type { FontInfo } from "@/generated/types";

type LoadStatus = "idle" | "loading" | "ready" | "error";

interface FontListState {
  fonts: FontInfo[];
  status: LoadStatus;
  errorMessage: string | null;
  load: () => Promise<void>;
}

export const useFontListStore = create<FontListState>()((set, get) => ({
  fonts: [],
  status: "idle",
  errorMessage: null,
  load: async () => {
    if (get().status === "loading" || get().status === "ready") return;
    set({ status: "loading" });
    try {
      const fonts = await listFonts();
      set({ fonts, status: "ready" });
    } catch (error) {
      console.error("Failed to load font list", error);
      set({ status: "error", errorMessage: translateAppError(i18n.t, error) });
    }
  },
}));

export function useFontList(): FontInfo[] {
  const fonts = useFontListStore((state) => state.fonts);
  if (fonts.length === 0 && useFontListStore.getState().status === "idle") {
    void useFontListStore.getState().load();
  }
  return fonts;
}

export function useFontListStatus(): LoadStatus {
  return useFontListStore((state) => state.status);
}
