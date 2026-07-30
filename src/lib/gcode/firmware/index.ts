import type { Firmware } from "@/lib/machine/types";
import { FirmwareProfile } from "./FirmwareProfile";
import { GrblProfile } from "./GrblProfile";
import { KlipperProfile } from "./KlipperProfile";
import { MarlinProfile } from "./MarlinProfile";
import { CustomProfile } from "./CustomProfile";

export { FirmwareProfile };

const PROFILE_FACTORIES: Record<Firmware, () => FirmwareProfile> = {
  grbl: () => new GrblProfile(),
  klipper: () => new KlipperProfile(),
  marlin: () => new MarlinProfile(),
  custom: () => new CustomProfile(),
};

export function getFirmwareProfile(firmware: Firmware): FirmwareProfile {
  return PROFILE_FACTORIES[firmware]();
}
