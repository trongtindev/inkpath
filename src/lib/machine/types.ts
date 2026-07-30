export type OriginCorner = "back-left" | "back-right" | "front-left" | "front-right";

/**
 * Which GCode dialect the plotter's controller speaks. Each variant has a
 * corresponding profile class in `src/lib/gcode/firmware/` that future
 * GCode generation dispatches to for firmware-specific overrides.
 */
export type Firmware = "grbl" | "klipper" | "marlin" | "custom";

export interface MachineSettings {
  bedWidthMm: number;
  bedHeightMm: number;
  originCorner: OriginCorner;
  /**
   * Offset in mm from `originCorner`, measured inward along each axis, to
   * the plotter's actual physical zero (GCode 0,0). Lets the origin sit
   * away from the bed corner - including outside the bed rect entirely
   * (negative or beyond bed size) - for machines whose travel area is
   * larger than the bed.
   */
  originOffsetXMm: number;
  originOffsetYMm: number;
  firmware: Firmware;
}

/** Mirrors the Rust default in `src-tauri/src/machine.rs`. */
export const DEFAULT_MACHINE_SETTINGS: MachineSettings = {
  bedWidthMm: 300,
  bedHeightMm: 300,
  originCorner: "back-left",
  originOffsetXMm: 0,
  originOffsetYMm: 0,
  firmware: "grbl",
};
