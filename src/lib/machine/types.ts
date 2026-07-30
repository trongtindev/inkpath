export type OriginCorner = "back-left" | "back-right" | "front-left" | "front-right";

export interface MachineSettings {
  bedWidthMm: number;
  bedHeightMm: number;
  originCorner: OriginCorner;
}
