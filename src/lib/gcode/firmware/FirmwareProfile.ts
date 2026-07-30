import type { Firmware } from "@/lib/machine/types";

/**
 * Base class for firmware-specific GCode dialect behavior. GCode generation
 * itself isn't implemented yet (see `src/lib/gcode/`) - this is the
 * extension point each firmware's differences will hang off of once it is:
 * one subclass per `Firmware` value, dispatched via `getFirmwareProfile`.
 */
export abstract class FirmwareProfile {
  abstract readonly firmware: Firmware;
}
