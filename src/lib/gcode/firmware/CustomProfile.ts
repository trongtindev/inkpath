import { FirmwareProfile } from "./FirmwareProfile";

export class CustomProfile extends FirmwareProfile {
  readonly firmware = "custom" as const;
}
