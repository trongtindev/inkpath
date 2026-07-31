/**
 * Snaps a value to the nearest grid line. `stepMm` should come from
 * `pickStepMm(transform.k)` so the snap step always matches whatever grid
 * `CanvasGrid` is currently drawing.
 */
export function snapToGrid(valueMm: number, stepMm: number): number {
  return Math.round(valueMm / stepMm) * stepMm;
}
