import { create } from "zustand";
import type { TFunction } from "i18next";
import i18n, { translateKey } from "@/lib/i18n";
import { translateAppError } from "@/lib/errors/translate";
import { pageOptions } from "@/generated/commands";
import type { PageSize, PageSizeOption } from "./types";

type LoadStatus = "idle" | "loading" | "ready" | "error";

interface PageOptionsState {
  options: PageSizeOption[] | null;
  status: LoadStatus;
  errorMessage: string | null;
  load: () => Promise<void>;
}

export const usePageOptionsStore = create<PageOptionsState>()((set, get) => ({
  options: null,
  status: "idle",
  errorMessage: null,
  load: async () => {
    if (get().status === "loading" || get().status === "ready") return;
    set({ status: "loading" });
    try {
      const options = await pageOptions();
      set({ options, status: "ready" });
    } catch (error) {
      console.error("Failed to load page options", error);
      set({ status: "error", errorMessage: translateAppError(i18n.t, error) });
    }
  },
}));

export function usePageOptionsStatus(): LoadStatus {
  return usePageOptionsStore((state) => state.status);
}

export function usePageOptionsErrorMessage(): string | null {
  return usePageOptionsStore((state) => state.errorMessage);
}

export function usePageOptions(): PageSizeOption[] {
  const options = usePageOptionsStore((state) => state.options);
  if (!options) {
    throw new Error("usePageOptions() called before page options finished loading");
  }
  return options;
}

const PAGE_SIZE_LABEL_KEYS: Record<PageSize, string> = {
  a0: "pageSetup.size.a0",
  a1: "pageSetup.size.a1",
  a2: "pageSetup.size.a2",
  a3: "pageSetup.size.a3",
  a4: "pageSetup.size.a4",
  a5: "pageSetup.size.a5",
  a6: "pageSetup.size.a6",
  custom: "pageSetup.size.custom",
};

export function getPageSizeLabel(t: TFunction, value: PageSize): string {
  return translateKey(t, PAGE_SIZE_LABEL_KEYS[value]);
}
