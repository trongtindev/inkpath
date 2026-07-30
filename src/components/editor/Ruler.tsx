import { getTicks, pickStepMm } from "@/lib/editor/ticks";
import type { ZoomTransform } from "@/hooks/use-zoom-pan";
import type { OriginCorner } from "@/lib/machine/types";

interface RulerProps {
  orientation: "horizontal" | "vertical";
  transform: ZoomTransform;
  length: number;
  thickness: number;
  bedSizeMm: number;
  originCorner: OriginCorner;
  originOffsetMm: number;
}

export function Ruler({
  orientation,
  transform,
  length,
  thickness,
  bedSizeMm,
  originCorner,
  originOffsetMm,
}: RulerProps) {
  if (length <= 0) return null;

  const offset = orientation === "horizontal" ? transform.x : transform.y;
  const step = pickStepMm(transform.k);
  const min = -offset / transform.k;
  const max = (length - offset) / transform.k;
  const ticks = getTicks(min, max, step);

  // Ticks are generated in screen/content space (origin at the top-left of the work
  // area) so they stay aligned with the grid; the origin corner only flips which value
  // is *displayed* at each position.
  const flip = orientation === "horizontal" ? originCorner.includes("right") : originCorner.includes("front");

  const width = orientation === "horizontal" ? length : thickness;
  const height = orientation === "horizontal" ? thickness : length;

  return (
    <svg
      width={width}
      height={height}
      className="select-none overflow-hidden bg-muted text-muted-foreground"
    >
      {ticks.map((tick) => {
        const pos = tick * transform.k + offset;
        const label = Number((flip ? bedSizeMm - tick - originOffsetMm : tick - originOffsetMm).toFixed(4));
        return orientation === "horizontal" ? (
          <g key={tick}>
            <line x1={pos} y1={thickness} x2={pos} y2={thickness - 8} stroke="currentColor" strokeWidth={1} />
            <text x={pos + 2} y={thickness - 10} fontSize={9} fill="currentColor">
              {label}
            </text>
          </g>
        ) : (
          <g key={tick}>
            <line x1={thickness} y1={pos} x2={thickness - 8} y2={pos} stroke="currentColor" strokeWidth={1} />
            <text x={thickness - 10} y={pos - 2} fontSize={9} fill="currentColor" textAnchor="end">
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
