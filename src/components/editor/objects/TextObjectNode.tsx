import { useEffect, useRef, useState } from "react";
import { useDocumentStore } from "@/lib/document/store";
import { getTextOutlinesCached } from "@/lib/gcode/textOutlines";
import { useObjectDrag } from "@/hooks/use-object-drag";
import { TEXT_STROKE_WIDTH, OUTLINE_DEBOUNCE_MS } from "@/lib/editor/canvas-constants";
import type { DocumentObject } from "@/lib/document/types";
import type { ZoomTransform } from "@/hooks/use-zoom-pan";

interface TextObjectNodeProps {
  object: DocumentObject;
  transform: ZoomTransform;
  externalRef?: React.RefObject<SVGGElement | null>;
}

export function TextObjectNode({ object, transform, externalRef }: TextObjectNodeProps) {
  const setSelection = useDocumentStore((s) => s.setSelection);
  const updateObject = useDocumentStore((s) => s.updateObject);
  const markHistory = useDocumentStore((s) => s.markHistory);
  const bailToMark = useDocumentStore((s) => s.bailToMark);
  const selectedId = useDocumentStore((s) => s.selectedId);

  const isSelected = selectedId === object.id;

  // Local position during drag — ephemeral UI state, 0 IPC per tick.
  // Store's reconciled objects becomes source of truth again after commit.
  const [dragPos, setDragPos] = useState<{ xMm: number; yMm: number } | null>(null);

  const groupRef = useRef<SVGGElement | null>(null);

  // Drag offset applied to inner <g>. Outer <g> transform stays fixed at
  // object's position so d3-drag's CTM doesn't change mid-gesture.
  const dragOffset = dragPos
    ? { x: dragPos.xMm - object.xMm, y: dragPos.yMm - object.yMm }
    : { x: 0, y: 0 };

  const kind = object.kind.kind === "text" ? object.kind : null;

  const [outlines, setOutlines] = useState<string[]>([]);

  // Debounced (300ms) outline fetch — no re-vectorize on every render,
  // no IPC spam on fast typing.
  useEffect(() => {
    if (!kind) return;
    const handle = setTimeout(() => {
      getTextOutlinesCached(kind.content, kind.fontFamily, kind.fontSizeMm)
        .then(setOutlines)
        .catch((err) => {
          console.error("Failed to get text outlines", err);
          setOutlines([]);
        });
    }, OUTLINE_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [kind?.content, kind?.fontFamily, kind?.fontSizeMm]);

  const drag = useObjectDrag({
    transform,
    onStart: () => {
      markHistory();
      setDragPos({ xMm: object.xMm, yMm: object.yMm });
    },
    onMove: (xMm, yMm) => {
      setDragPos({ xMm, yMm });
    },
    onEnd: (xMm, yMm) => {
      void updateObject({ ...object, xMm, yMm }).finally(() => {
        setDragPos(null);
      });
    },
    onCancel: () => {
      void bailToMark().finally(() => {
        setDragPos(null);
      });
    },
  });

  if (!kind) return null;

  return (
    <g
      ref={(el) => {
        groupRef.current = el;
        if (externalRef) externalRef.current = el;
        drag(el);
      }}
      transform={`translate(${object.xMm} ${object.yMm})`}
      style={{ cursor: isSelected ? "grab" : "pointer" }}
      onPointerDown={(e) => {
        e.stopPropagation();
        setSelection(object.id);
      }}
    >
      <g transform={`translate(${dragOffset.x} ${dragOffset.y}) rotate(${object.rotationDeg})`}>
        {outlines.map((d, i) => (
          <path
            key={i}
            d={d}
            fill={object.fill ? "var(--foreground)" : "none"}
            stroke={object.fill ? "none" : "var(--foreground)"}
            strokeWidth={object.fill ? 0 : TEXT_STROKE_WIDTH / transform.k}
            pointerEvents="all"
          />
        ))}
      </g>
    </g>
  );
}
