import { FirmwareProfile } from "./FirmwareProfile";

export class MarlinProfile extends FirmwareProfile {
  readonly firmware = "marlin" as const;
}
