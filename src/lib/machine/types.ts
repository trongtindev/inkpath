export type OriginCorner = "back-left" | "back-right" | "front-left" | "front-right";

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
}

/** Mirrors the Rust default in `src-tauri/src/machine.rs`. */
export const DEFAULT_MACHINE_SETTINGS: MachineSettings = {
  bedWidthMm: 300,
  bedHeightMm: 300,
  originCorner: "back-left",
  originOffsetXMm: 0,
  originOffsetYMm: 0,
};
