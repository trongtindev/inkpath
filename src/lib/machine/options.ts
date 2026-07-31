import { create } from "zustand";
import type { TFunction } from "i18next";
import i18n, { translateKey } from "@/lib/i18n";
import { translateAppError } from "@/lib/errors/translate";
import { machineOptions } from "@/generated/commands";
import type { Firmware, MachineOptions, OriginCorner, PenLiftKind } from "./types";

type LoadStatus = "idle" | "loading" | "ready" | "error";

interface MachineOptionsState {
  options: MachineOptions | null;
  status: LoadStatus;
  errorMessage: string | null;
  load: () => Promise<void>;
}

export const useMachineOptionsStore = create<MachineOptionsState>()((set, get) => ({
  options: null,
  status: "idle",
  errorMessage: null,
  load: async () => {
    if (get().status === "loading" || get().status === "ready") return;
    set({ status: "loading" });
    try {
      const options = await machineOptions();
      set({ options, status: "ready" });
    } catch (error) {
      console.error("Failed to load machine options", error);
      set({ status: "error", errorMessage: translateAppError(i18n.t, error) });
    }
  },
}));

export function useMachineOptionsStatus(): LoadStatus {
  return useMachineOptionsStore((state) => state.status);
}

/** Translated reason `useMachineOptionsStatus()` is `"error"`, or `null` otherwise. */
export function useMachineOptionsErrorMessage(): string | null {
  return useMachineOptionsStore((state) => state.errorMessage);
}

/**
 * The value lists for the `MachineSettingsDialog` dropdowns - only safe to
 * call from within `BootGate`'s children, which don't render until this has
 * loaded alongside app settings.
 */
export function useMachineOptions(): MachineOptions {
  const options = useMachineOptionsStore((state) => state.options);
  if (!options) {
    throw new Error("useMachineOptions() called before machine options finished loading");
  }
  return options;
}

/**
 * Translation-key maps for `OriginCorner`/`Firmware` values - `Record<Union,
 * string>` so the compiler fails to build if a variant is added on the Rust
 * side without a matching label key here (same idiom as
 * `src/lib/machine/gcodeMacroFields.ts` and `src/lib/errors/messages.ts`).
 * `machine_options` ships values only (see `src-tauri/src/machine.rs`);
 * display labels are resolved here, the one place any consumer should read
 * them from.
 */
const ORIGIN_CORNER_LABEL_KEYS: Record<OriginCorner, string> = {
  "back-left": "machine.originCorner.back-left",
  "back-right": "machine.originCorner.back-right",
  "front-left": "machine.originCorner.front-left",
  "front-right": "machine.originCorner.front-right",
};

const FIRMWARE_LABEL_KEYS: Record<Firmware, string> = {
  grbl: "machine.firmware.grbl",
  klipper: "machine.firmware.klipper",
  marlin: "machine.firmware.marlin",
  custom: "machine.firmware.custom",
};

export function getOriginCornerLabel(t: TFunction, value: OriginCorner): string {
  return translateKey(t, ORIGIN_CORNER_LABEL_KEYS[value]);
}

export function getFirmwareLabel(t: TFunction, value: Firmware): string {
  return translateKey(t, FIRMWARE_LABEL_KEYS[value]);
}

const PEN_LIFT_LABEL_KEYS: Record<PenLiftKind, string> = {
  "z-axis": "machine.penLift.z-axis",
  "servo": "machine.penLift.servo",
  "custom": "machine.penLift.custom",
};

export function getPenLiftLabel(t: TFunction, value: PenLiftKind): string {
  return translateKey(t, PEN_LIFT_LABEL_KEYS[value]);
}
