import { useEffect, useRef } from "react";
import { select } from "d3-selection";
import { drag, type D3DragEvent } from "d3-drag";
import type { ZoomTransform } from "@/hooks/use-zoom-pan";
import { snapToGrid } from "@/lib/editor/snap";
import { pickStepMm } from "@/lib/editor/ticks";

export interface UseObjectDragOptions {
  transform: ZoomTransform;
  onStart?: () => void;
  onMove?: (xMm: number, yMm: number) => void;
  onEnd?: (xMm: number, yMm: number) => void;
  onCancel?: () => void;
}

/**
 * Binds `d3-drag` to an SVG `<g>` element ref. Local position during drag,
 * commit on end — simpler than tldraw's per-tick store-update pattern
 * (snapshot at gesture start, update per tick). Fine for single-user
 * session. If real-time sync is ever added, adopt tldraw's snapshot pattern
 * to avoid drift.
 *
 * d3-drag's `event.x`/`event.y` are the pointer's position in the
 * **container's** coordinate system — the container is the drag-bound
 * element's `parentNode` (the zoom/pan `<g>`), so `event.x`/`event.y` are
 * absolute bed-mm, NOT relative to the object. Use them directly — do NOT
 * add the object's start position (that double-counts and causes a
 * teleport). The drag-bound element's own transform can change during
 * drag without affecting `event.x`/`event.y`, because d3-drag recomputes
 * the pointer against the container's CTM (the parent's), not the
 * drag-bound element's CTM.
 *
 * Snap is applied live during drag (not only on end) so the object
 * visually jumps to grid lines as the pointer moves. A `dragged` flag
 * prevents `onEnd` from firing on a pure click (no pointer movement).
 */
export function useObjectDrag({
  transform,
  onStart,
  onMove,
  onEnd,
  onCancel,
}: UseObjectDragOptions): (node: SVGGElement | null) => void {
  const callbacksRef = useRef({ onStart, onMove, onEnd, onCancel });
  callbacksRef.current = { onStart, onMove, onEnd, onCancel };

  const transformRef = useRef(transform);
  transformRef.current = transform;

  const nodeRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;

    let dragged = false;

    const behavior = drag<SVGGElement, unknown>()
      .on("start", () => {
        dragged = false;
        callbacksRef.current.onStart?.();
      })
      .on("drag", (event: D3DragEvent<SVGGElement, unknown, unknown>) => {
        dragged = true;
        const t = transformRef.current;
        const stepMm = pickStepMm(t.k);
        const xMm = snapToGrid(event.x, stepMm);
        const yMm = snapToGrid(event.y, stepMm);
        callbacksRef.current.onMove?.(xMm, yMm);
      })
      .on("end", (event: D3DragEvent<SVGGElement, unknown, unknown>) => {
        if (!dragged) return;
        const t = transformRef.current;
        const stepMm = pickStepMm(t.k);
        const xMm = snapToGrid(event.x, stepMm);
        const yMm = snapToGrid(event.y, stepMm);
        callbacksRef.current.onEnd?.(xMm, yMm);
      });

    const selection = select(node);
    selection.call(behavior);

    return () => {
      selection.on(".drag", null);
    };
  }, []);

  return (node: SVGGElement | null) => {
    nodeRef.current = node;
  };
}
