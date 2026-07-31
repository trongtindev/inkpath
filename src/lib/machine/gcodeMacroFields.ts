import type { GcodeMacros } from "@/lib/machine/types";

export const GCODE_PEN_COMMAND_FIELDS = {
  penDownCommand: {
    label: "Pen down command (override)",
    description:
      "Raw GCode that lowers the pen (e.g. a servo angle or Z move), overriding the firmware's built-in pen-down command.",
  },
  penUpCommand: {
    label: "Pen up command (override)",
    description:
      "Raw GCode that raises the pen, overriding the firmware's built-in pen-up command.",
  },
} satisfies Record<"penDownCommand" | "penUpCommand", { label: string; description: string }>;

export const GCODE_MACRO_HOOK_FIELDS = {
  jobStart: {
    label: "Job start",
    description: "Runs once, after homing, before the first move.",
  },
  jobEnd: {
    label: "Job end",
    description: "Runs once, after the last move, before the program ends.",
  },
  beforePenDown: {
    label: "Before pen down",
    description: "Runs before each pen-down move, before a path starts drawing.",
  },
  afterPenUp: {
    label: "After pen up",
    description: "Runs after each pen-up move, before traveling to the next path.",
  },
  toolChange: {
    label: "Tool / pen change",
    description: "Runs when switching pens or colors (e.g. pause for a manual swap).",
  },
} satisfies Record<
  Exclude<keyof GcodeMacros, keyof typeof GCODE_PEN_COMMAND_FIELDS>,
  { label: string; description: string }
>;
