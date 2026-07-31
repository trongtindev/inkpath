import { useEffect, useRef, useState } from "react";
import { select } from "d3-selection";
import { zoom, type D3ZoomEvent } from "d3-zoom";

export interface ZoomTransform {
  x: number;
  y: number;
  k: number;
}

export interface UseZoomPanOptions {
  minScale?: number;
  maxScale?: number;
  /** Content-space size (mm) of the work area, used to build a pan extent around it. */
  contentWidth?: number;
  contentHeight?: number;
  /** Current on-screen viewport size (px), used so the extent is never smaller than the
   * viewport at any allowed zoom level — d3-zoom re-centers the content whenever the
   * scaled extent is smaller than the viewport, which otherwise causes a jump-to-center
   * on the very first pan/zoom interaction. */
  viewportWidth?: number;
  viewportHeight?: number;
}

const IDENTITY: ZoomTransform = { x: 0, y: 0, k: 1 };

export function useZoomPan({
  minScale = 0.1,
  maxScale = 20,
  contentWidth,
  contentHeight,
  viewportWidth,
  viewportHeight,
}: UseZoomPanOptions = {}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [transform, setTransform] = useState<ZoomTransform>(IDENTITY);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([minScale, maxScale])
      .filter((event: Event) => {
        // Wheel always zooms
        if (event.type === "wheel") return true;
        // Right-click (button 2) pans — avoids conflict with left-click
        // which is used for object selection + drag
        if ((event as MouseEvent).button === 2) return true;
        // Touch events pass through for pinch-zoom/pan on trackpads
        if ((event as TouchEvent).touches) return true;
        return false;
      })
      .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
        setTransform({ x: event.transform.x, y: event.transform.y, k: event.transform.k });
      });

    // Suppress context menu so right-click pan isn't interrupted
    const preventContextMenu = (e: Event) => e.preventDefault();
    svg.addEventListener("contextmenu", preventContextMenu);

    if (contentWidth != null && contentHeight != null && viewportWidth && viewportHeight) {
      // Worst case for "extent smaller than viewport" is the smallest allowed zoom,
      // so size the margin against minScale to stay safe across the whole zoom range.
      const marginX = Math.max(viewportWidth / minScale - contentWidth, 0) / 2;
      const marginY = Math.max(viewportHeight / minScale - contentHeight, 0) / 2;
      behavior.translateExtent([
        [-marginX, -marginY],
        [contentWidth + marginX, contentHeight + marginY],
      ]);
    }

    const selection = select(svg);
    selection.call(behavior);

    return () => {
      selection.on(".zoom", null);
      svg.removeEventListener("contextmenu", preventContextMenu);
    };
  }, [minScale, maxScale, contentWidth, contentHeight, viewportWidth, viewportHeight]);

  return { svgRef, transform };
}
