import { FirmwareProfile } from "./FirmwareProfile";

export class GrblProfile extends FirmwareProfile {
  readonly firmware = "grbl" as const;
}
