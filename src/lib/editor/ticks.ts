export function niceStep(roughStep: number): number {
  if (!Number.isFinite(roughStep) || roughStep <= 0) return 1;

  const exponent = Math.floor(Math.log10(roughStep));
  const base = Math.pow(10, exponent);
  const fraction = roughStep / base;

  let niceFraction: number;
  if (fraction < 1.5) niceFraction = 1;
  else if (fraction < 3.5) niceFraction = 2;
  else if (fraction < 7.5) niceFraction = 5;
  else niceFraction = 10;

  return niceFraction * base;
}

export function pickStepMm(pxPerMm: number, targetPx = 60): number {
  if (!Number.isFinite(pxPerMm) || pxPerMm <= 0) return 1;
  return niceStep(targetPx / pxPerMm);
}

export function getTicks(min: number, max: number, step: number): number[] {
  if (step <= 0 || !Number.isFinite(step) || max <= min) return [];

  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= max + step * 1e-6; value += step) {
    ticks.push(Number(value.toFixed(6)));
  }
  return ticks;
}
