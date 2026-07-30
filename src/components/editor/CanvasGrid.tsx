import { pickStepMm } from "@/lib/editor/ticks";

const GRID_EXTENT = 10000;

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
            strokeWidth={1 / scale}
          />
        </pattern>
      </defs>
      <rect
        x={-GRID_EXTENT}
        y={-GRID_EXTENT}
        width={GRID_EXTENT * 2}
        height={GRID_EXTENT * 2}
        fill="url(#canvas-grid-pattern)"
      />
    </>
  );
}
