import { useEffect, useRef, useState } from "react";
import { useMachineSettings } from "@/lib/machine/store";
import { useZoomPan } from "@/hooks/use-zoom-pan";
import { CanvasGrid } from "./CanvasGrid";
import { Ruler } from "./Ruler";

const RULER_THICKNESS = 24;

export function EditorCanvas() {
  const { bedWidthMm, bedHeightMm, originCorner, originOffsetXMm, originOffsetYMm } = useMachineSettings();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [wrapperSize, setWrapperSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    setWrapperSize({ width: el.clientWidth, height: el.clientHeight });

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      setWrapperSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const canvasWidth = Math.max(wrapperSize.width - RULER_THICKNESS, 0);
  const canvasHeight = Math.max(wrapperSize.height - RULER_THICKNESS, 0);

  const { svgRef, transform } = useZoomPan({
    contentWidth: bedWidthMm,
    contentHeight: bedHeightMm,
    viewportWidth: canvasWidth,
    viewportHeight: canvasHeight,
  });

  const originX = originCorner.includes("right") ? bedWidthMm - originOffsetXMm : originOffsetXMm;
  const originY = originCorner.includes("front") ? bedHeightMm - originOffsetYMm : originOffsetYMm;
  const originMarkerRadius = 4 / transform.k;

  return (
    <div
      ref={wrapperRef}
      className="grid h-full w-full flex-1 grid-cols-[24px_1fr] grid-rows-[24px_1fr] overflow-hidden rounded-md border"
    >
      <div className="border-r border-b bg-muted" />
      <Ruler
        orientation="horizontal"
        transform={transform}
        length={canvasWidth}
        thickness={RULER_THICKNESS}
        bedSizeMm={bedWidthMm}
        originCorner={originCorner}
        originOffsetMm={originOffsetXMm}
      />
      <Ruler
        orientation="vertical"
        transform={transform}
        length={canvasHeight}
        thickness={RULER_THICKNESS}
        bedSizeMm={bedHeightMm}
        originCorner={originCorner}
        originOffsetMm={originOffsetYMm}
      />
      <div className="relative overflow-hidden bg-background">
        <svg ref={svgRef} width="100%" height="100%" className="touch-none">
          <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}>
            <CanvasGrid scale={transform.k} />
            <rect
              x={0}
              y={0}
              width={bedWidthMm}
              height={bedHeightMm}
              fill="none"
              stroke="var(--foreground)"
              strokeWidth={2 / transform.k}
              strokeDasharray={`${4 / transform.k} ${4 / transform.k}`}
            />
            <circle cx={originX} cy={originY} r={originMarkerRadius} fill="var(--primary)" />
          </g>
        </svg>
      </div>
    </div>
  );
}
