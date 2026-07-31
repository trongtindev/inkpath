import type { GcodeMacros } from "@/lib/machine/types";

/**
 * `label`/`description` are i18n keys (under `machine.macros.*` in
 * `src/locales/en/translation.json`), not literal text - `t()` them at the
 * call site (`MachineSettingsDialog`) rather than rendering the value
 * directly.
 */
export const GCODE_PEN_COMMAND_FIELDS = {
  penDownCommand: {
    label: "machine.macros.penDownCommand.label",
    description: "machine.macros.penDownCommand.description",
  },
  penUpCommand: {
    label: "machine.macros.penUpCommand.label",
    description: "machine.macros.penUpCommand.description",
  },
} satisfies Record<"penDownCommand" | "penUpCommand", { label: string; description: string }>;

export const GCODE_MACRO_HOOK_FIELDS = {
  jobStart: {
    label: "machine.macros.jobStart.label",
    description: "machine.macros.jobStart.description",
  },
  jobEnd: {
    label: "machine.macros.jobEnd.label",
    description: "machine.macros.jobEnd.description",
  },
  beforePenDown: {
    label: "machine.macros.beforePenDown.label",
    description: "machine.macros.beforePenDown.description",
  },
  afterPenUp: {
    label: "machine.macros.afterPenUp.label",
    description: "machine.macros.afterPenUp.description",
  },
  toolChange: {
    label: "machine.macros.toolChange.label",
    description: "machine.macros.toolChange.description",
  },
} satisfies Record<
  Exclude<keyof GcodeMacros, keyof typeof GCODE_PEN_COMMAND_FIELDS>,
  { label: string; description: string }
>;
