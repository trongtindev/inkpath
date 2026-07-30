export type OriginCorner = "back-left" | "back-right" | "front-left" | "front-right";

export interface MachineSettings {
  bedWidthMm: number;
  bedHeightMm: number;
  originCorner: OriginCorner;
}

/** Mirrors the Rust default in `src-tauri/src/machine.rs`. */
export const DEFAULT_MACHINE_SETTINGS: MachineSettings = {
  bedWidthMm: 300,
  bedHeightMm: 300,
  originCorner: "back-left",
};
