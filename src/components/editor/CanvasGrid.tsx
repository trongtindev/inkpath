import { pickStepMm } from "@/lib/editor/ticks";
import { GRID_LINE_STROKE_WIDTH, GRID_EXTENT_MM } from "@/lib/editor/canvas-constants";

export function CanvasGrid({ scale }: { scale: number }) {
  const step = pickStepMm(scale);

  return (
    <>
      <defs>
        <pattern
          id="canvas-grid-pattern"
          width={step}
          height={step}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${step} 0 L 0 0 0 ${step}`}
            fill="none"
            stroke="var(--border)"
            strokeWidth={GRID_LINE_STROKE_WIDTH / scale}
          />
        </pattern>
      </defs>
      <rect
        x={-GRID_EXTENT_MM}
        y={-GRID_EXTENT_MM}
        width={GRID_EXTENT_MM * 2}
        height={GRID_EXTENT_MM * 2}
        fill="url(#canvas-grid-pattern)"
      />
    </>
  );
}
