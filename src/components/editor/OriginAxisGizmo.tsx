import type { ZoomTransform } from "@/hooks/use-zoom-pan";
import type { OriginCorner } from "@/lib/machine/types";
import {
  ORIGIN_AXIS_LENGTH_MM,
  ORIGIN_AXIS_STROKE_WIDTH,
  ORIGIN_DOT_RADIUS_MM,
  ORIGIN_ARROW_HEAD_MM,
} from "@/lib/editor/canvas-constants";

interface OriginAxisGizmoProps {
  originX: number;
  originY: number;
  originCorner: OriginCorner;
  transform: ZoomTransform;
}

/**
 * Small X+/Y+ axis arrows drawn from the origin marker. Direction depends
 * on `OriginCorner` (axes-point-inward convention: X+ and Y+ always point
 * into the bed from the origin corner). Makes the axis direction visible at
 * a glance so the user can verify "does Y+ go up or down on *my* machine?"
 * without reasoning about the convention.
 *
 * Scale-invariant (`strokeWidth`/`length` divided by `transform.k`, same
 * idiom as the origin marker dot). Drawn inside the existing
 * `<g transform=...>` so it pans/zooms with the bed.
 *
 * Direction per corner (canvas space, Y-down):
 * | OriginCorner | X+ arrow | Y+ arrow |
 * |---|---|---|
 * | BackLeft | right | down (toward front) |
 * | BackRight | left | down (toward front) |
 * | FrontLeft | right | up (toward back) |
 * | FrontRight | left | up (toward back) |
 */
export function OriginAxisGizmo({ originX, originY, originCorner, transform }: OriginAxisGizmoProps) {
  const length = ORIGIN_AXIS_LENGTH_MM / transform.k;
  const strokeWidth = ORIGIN_AXIS_STROKE_WIDTH / transform.k;
  const dotRadius = ORIGIN_DOT_RADIUS_MM / transform.k;
  const arrowHead = ORIGIN_ARROW_HEAD_MM / transform.k;

  const xDir = originCorner.includes("right") ? -1 : 1;
  // Y+ points toward front (down in canvas) for back corners, toward back
  // (up in canvas) for front corners.
  const yDir = originCorner.includes("front") ? -1 : 1;

  const xEnd = originX + xDir * length;
  const yEnd = originY + yDir * length;

  return (
    <g pointerEvents="none">
      {/* Origin dot */}
      <circle cx={originX} cy={originY} r={dotRadius} fill="var(--primary)" />

      {/* X+ axis arrow */}
      <line
        x1={originX}
        y1={originY}
        x2={xEnd}
        y2={originY}
        stroke="var(--primary)"
        strokeWidth={strokeWidth}
      />
      <polygon
        points={`${xEnd},${originY} ${xEnd - xDir * arrowHead},${originY - arrowHead / 2} ${xEnd - xDir * arrowHead},${originY + arrowHead / 2}`}
        fill="var(--primary)"
      />

      {/* Y+ axis arrow */}
      <line
        x1={originX}
        y1={originY}
        x2={originX}
        y2={yEnd}
        stroke="var(--primary)"
        strokeWidth={strokeWidth}
      />
      <polygon
        points={`${originX},${yEnd} ${originX - arrowHead / 2},${yEnd - yDir * arrowHead} ${originX + arrowHead / 2},${yEnd - yDir * arrowHead}`}
        fill="var(--primary)"
      />
    </g>
  );
}
