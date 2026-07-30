import { FirmwareProfile } from "./FirmwareProfile";

export class KlipperProfile extends FirmwareProfile {
  readonly firmware = "klipper" as const;
}
