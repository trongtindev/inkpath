import { create } from "zustand";
import { isTauri } from "@/lib/platform";
import { DEFAULT_MACHINE_SETTINGS } from "@/lib/machine/types";
import type { AppSettings } from "./types";

export const DEFAULT_APP_SETTINGS: AppSettings = {
  schemaVersion: 1,
  machine: DEFAULT_MACHINE_SETTINGS,
};

const WEB_STORAGE_KEY = "inkpath-app-settings";

type BootStatus = "idle" | "loading" | "ready";

interface AppSettingsState {
  settings: AppSettings;
  status: BootStatus;
  boot: () => Promise<void>;
}

/**
 * Fills in whatever a possibly-stale settings object is missing with
 * current defaults. This is the web build's stand-in for the Rust-side
 * migration engine (src-tauri/src/settings.rs) - there's only one schema
 * version so far, so "resolve" is just defaulting. If the schema ever needs
 * a breaking change, give this the same version-by-version migration shape
 * used on the Rust side instead of just spreading defaults.
 */
function resolveWebSettings(raw: unknown): AppSettings {
  if (typeof raw !== "object" || raw === null) return { ...DEFAULT_APP_SETTINGS };
  const partial = raw as Partial<AppSettings>;
  return {
    ...DEFAULT_APP_SETTINGS,
    ...partial,
    machine: { ...DEFAULT_MACHINE_SETTINGS, ...partial.machine },
  };
}

async function loadSettings(): Promise<AppSettings> {
  if (isTauri()) {
    const { invoke } = await import("@tauri-apps/api/core");
    // Resolves/migrates the on-disk file and normalizes it before we read it.
    await invoke("boot");
    return await invoke<AppSettings>("get_settings");
  }

  try {
    const raw = localStorage.getItem(WEB_STORAGE_KEY);
    const resolved = raw ? resolveWebSettings(JSON.parse(raw)) : { ...DEFAULT_APP_SETTINGS };
    localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(resolved));
    return resolved;
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

async function persistSettings(settings: AppSettings): Promise<void> {
  if (isTauri()) {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("save_settings", { settings });
    return;
  }
  localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(settings));
}

export const useAppSettingsStore = create<AppSettingsState>()((set, get) => ({
  settings: DEFAULT_APP_SETTINGS,
  status: "idle",
  boot: async () => {
    if (get().status !== "idle") return;
    set({ status: "loading" });
    try {
      const settings = await loadSettings();
      set({ settings, status: "ready" });
    } catch (error) {
      console.error("Failed to load app settings, falling back to defaults", error);
      set({ settings: DEFAULT_APP_SETTINGS, status: "ready" });
    }
  },
}));

export function useAppSettings(): AppSettings {
  return useAppSettingsStore((state) => state.settings);
}

export function useBootStatus(): BootStatus {
  return useAppSettingsStore((state) => state.status);
}

export function setAppSettings(settings: AppSettings): void {
  useAppSettingsStore.setState({ settings });
  persistSettings(settings).catch((error) => {
    console.error("Failed to persist app settings", error);
  });
}
