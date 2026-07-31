import { create } from "zustand";
import { toast } from "sonner";
import i18n from "@/lib/i18n";
import { translateAppError } from "@/lib/errors/translate";
import { boot as bootCommand, getSettings, saveSettings } from "@/generated/commands";
import type { AppSettings } from "./types";

type BootStatus = "idle" | "loading" | "ready" | "error";

interface AppSettingsState {
  settings: AppSettings | null;
  status: BootStatus;
  errorMessage: string | null;
  boot: () => Promise<void>;
}

async function loadSettings(): Promise<AppSettings> {
  // Resolves/migrates the on-disk file and normalizes it before we read it.
  // Left to throw on failure rather than caught here - see `boot()` below.
  await bootCommand();
  return await getSettings();
}

export const useAppSettingsStore = create<AppSettingsState>()((set, get) => ({
  settings: null,
  status: "idle",
  errorMessage: null,
  boot: async () => {
    if (get().status === "loading" || get().status === "ready") return;
    set({ status: "loading" });
    try {
      const settings = await loadSettings();
      set({ settings, status: "ready" });
    } catch (error) {
      // A real boot failure - surfaced to the user via useBootStatus()/
      // useAppSettingsErrorMessage(), not papered over with default
      // settings they never chose (a wrong bed size silently in effect is
      // worse than an explicit error).
      console.error("Failed to load app settings", error);
      set({ status: "error", errorMessage: translateAppError(i18n.t, error) });
    }
  },
}));

/**
 * Only safe to call from within `BootGate`'s children, which don't render
 * until `useBootStatus()` is `"ready"` - `settings` is guaranteed non-null
 * at that point.
 */
export function useAppSettings(): AppSettings {
  const settings = useAppSettingsStore((state) => state.settings);
  if (!settings) {
    throw new Error("useAppSettings() called before settings finished loading");
  }
  return settings;
}

export function useBootStatus(): BootStatus {
  return useAppSettingsStore((state) => state.status);
}

/** Translated reason `useBootStatus()` is `"error"`, or `null` otherwise. */
export function useAppSettingsErrorMessage(): string | null {
  return useAppSettingsStore((state) => state.errorMessage);
}

/** Same non-null guarantee as `useAppSettings()`, for use outside components. */
export function getAppSettings(): AppSettings {
  const settings = useAppSettingsStore.getState().settings;
  if (!settings) {
    throw new Error("getAppSettings() called before settings finished loading");
  }
  return settings;
}

export function setAppSettings(settings: AppSettings): void {
  useAppSettingsStore.setState({ settings });
  saveSettings({ settings }).catch((error) => {
    console.error("Failed to persist app settings", error);
    toast.error(translateAppError(i18n.t, error));
  });
}
