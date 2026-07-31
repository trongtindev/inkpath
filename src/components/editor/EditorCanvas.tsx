import { useEffect, useRef, useState } from "react";
import { useMachineSettings } from "@/lib/machine/store";
import { usePageSetup } from "@/lib/page/store";
import { usePageOptions } from "@/lib/page/options";
import { useZoomPan } from "@/hooks/use-zoom-pan";
import { CanvasGrid } from "./CanvasGrid";
import { Ruler } from "./Ruler";
import { OriginAxisGizmo } from "./OriginAxisGizmo";
import { TextObjectNode } from "./objects/TextObjectNode";
import { SelectionOverlay } from "./objects/SelectionOverlay";
import { useDocumentStore } from "@/lib/document/store";
import { usePreferencesUiStore } from "@/lib/preferences/store";
import { useOverlayStore } from "@/lib/overlay/store";
import { OverlayImageNode } from "./objects/OverlayImageNode";
import {
  RULER_THICKNESS_PX,
  BED_BORDER_STROKE_WIDTH,
  BED_BORDER_DASH,
  PAGE_BORDER_STROKE_WIDTH,
  PAGE_BORDER_DASH,
  PAGE_BORDER_OPACITY,
} from "@/lib/editor/canvas-constants";

export function EditorCanvas() {
  const { bedWidthMm, bedHeightMm, originCorner, originOffsetXMm, originOffsetYMm } = useMachineSettings();
  const pageSetup = usePageSetup();
  const pageOptions = usePageOptions();
  const objects = useDocumentStore((s) => s.objects);
  const selectedId = useDocumentStore((s) => s.selectedId);
  const setSelection = useDocumentStore((s) => s.setSelection);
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

  const canvasWidth = Math.max(wrapperSize.width - RULER_THICKNESS_PX, 0);
  const canvasHeight = Math.max(wrapperSize.height - RULER_THICKNESS_PX, 0);

  const { svgRef, transform, centerOn } = useZoomPan({
    contentWidth: bedWidthMm,
    contentHeight: bedHeightMm,
    viewportWidth: canvasWidth,
    viewportHeight: canvasHeight,
  });

  const centerNonce = usePreferencesUiStore((s) => s.centerOnSelectionNonce);

  useEffect(() => {
    if (centerNonce === 0 || !selectedId) return;
    const obj = objects.find((o) => o.id === selectedId);
    if (!obj) return;
    centerOn(obj.xMm, obj.yMm);
  }, [centerNonce, selectedId, objects, centerOn]);

  const overlayImages = useOverlayStore((s) => s.images);

  const originX = originCorner.includes("right") ? bedWidthMm - originOffsetXMm : originOffsetXMm;
  const originY = originCorner.includes("front") ? bedHeightMm - originOffsetYMm : originOffsetYMm;

  const pageDims: { widthMm: number; heightMm: number } | null = (() => {
    if (pageSetup.pageSize === "custom") {
      return { widthMm: pageSetup.customWidthMm, heightMm: pageSetup.customHeightMm };
    }
    const opt = pageOptions.find((o) => o.size === pageSetup.pageSize);
    return opt ? { widthMm: opt.widthMm, heightMm: opt.heightMm } : null;
  })();
  const pageX = pageDims ? (originCorner.includes("right") ? originX - pageDims.widthMm : originX) : 0;
  const pageY = pageDims ? (originCorner.includes("front") ? originY - pageDims.heightMm : originY) : 0;

  const selectedObject = objects.find((o) => o.id === selectedId) ?? null;
  const selectedGroupRef = useRef<SVGGElement | null>(null);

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
        thickness={RULER_THICKNESS_PX}
        bedSizeMm={bedWidthMm}
        originCorner={originCorner}
        originOffsetMm={originOffsetXMm}
      />
      <Ruler
        orientation="vertical"
        transform={transform}
        length={canvasHeight}
        thickness={RULER_THICKNESS_PX}
        bedSizeMm={bedHeightMm}
        originCorner={originCorner}
        originOffsetMm={originOffsetYMm}
      />
      <div className="relative overflow-hidden bg-background">
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          className="touch-none"
          onPointerDown={() => setSelection(null)}
        >
          <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}>
            <CanvasGrid scale={transform.k} />
            <rect
              x={0}
              y={0}
              width={bedWidthMm}
              height={bedHeightMm}
              fill="none"
              stroke="var(--foreground)"
              strokeWidth={BED_BORDER_STROKE_WIDTH / transform.k}
              strokeDasharray={`${BED_BORDER_DASH[0] / transform.k} ${BED_BORDER_DASH[1] / transform.k}`}
            />
            <OriginAxisGizmo
              originX={originX}
              originY={originY}
              originCorner={originCorner}
              transform={transform}
            />
            {pageDims && (
              <rect
                x={pageX}
                y={pageY}
                width={pageDims.widthMm}
                height={pageDims.heightMm}
                fill="none"
                stroke="var(--primary)"
                strokeWidth={PAGE_BORDER_STROKE_WIDTH / transform.k}
                strokeDasharray={`${PAGE_BORDER_DASH[0] / transform.k} ${PAGE_BORDER_DASH[1] / transform.k}`}
                opacity={PAGE_BORDER_OPACITY}
              />
            )}
            {overlayImages.map((img) => (
              <OverlayImageNode
                key={img.id}
                image={img}
                transform={transform}
              />
            ))}
            {objects.map((obj) => (
              <TextObjectNode
                key={obj.id}
                object={obj}
                transform={transform}
                externalRef={obj.id === selectedId ? selectedGroupRef : undefined}
              />
            ))}
            {selectedObject && (
              <SelectionOverlay
                object={selectedObject}
                transform={transform}
                groupRef={selectedGroupRef}
              />
            )}
          </g>
        </svg>
      </div>
    </div>
  );
}
