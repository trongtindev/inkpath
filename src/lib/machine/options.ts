import { create } from "zustand";
import { machineOptions } from "@/generated/commands";
import type { MachineOptions } from "./types";

type LoadStatus = "idle" | "loading" | "ready" | "error";

interface MachineOptionsState {
  options: MachineOptions | null;
  status: LoadStatus;
  load: () => Promise<void>;
}

export const useMachineOptionsStore = create<MachineOptionsState>()((set, get) => ({
  options: null,
  status: "idle",
  load: async () => {
    if (get().status === "loading" || get().status === "ready") return;
    set({ status: "loading" });
    try {
      const options = await machineOptions();
      set({ options, status: "ready" });
    } catch (error) {
      console.error("Failed to load machine option labels", error);
      set({ status: "error" });
    }
  },
}));

export function useMachineOptionsStatus(): LoadStatus {
  return useMachineOptionsStore((state) => state.status);
}

/**
 * The `value`/`label` pairs for the `MachineSettingsDialog` dropdowns.
 * Rust owns the label alongside the value it labels (see
 * `machine_options` in `src-tauri/src/machine.rs`) - only safe to call
 * from within `BootGate`'s children, which don't render until this has
 * loaded alongside app settings.
 */
export function useMachineOptions(): MachineOptions {
  const options = useMachineOptionsStore((state) => state.options);
  if (!options) {
    throw new Error("useMachineOptions() called before machine options finished loading");
  }
  return options;
}
