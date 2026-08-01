import { useEffect, useState } from "react";
import type { ZoomTransform } from "@/hooks/use-zoom-pan";
import type { DocumentObject } from "@/lib/document/types";
import {
	SELECTION_DASH,
	SELECTION_PADDING_MM,
	SELECTION_STROKE_WIDTH,
} from "@/lib/editor/canvas-constants";

interface SelectionOverlayProps {
	object: DocumentObject;
	transform: ZoomTransform;
	groupRef: React.RefObject<SVGGElement | null>;
}

/**
 * Dashed bbox outline around the selected object. `strokeWidth` is
 * divided by `transform.k` to stay scale-invariant, same idiom as the
 * origin marker's `radius = 4 / transform.k`.
 */
export function SelectionOverlay({
	object,
	transform,
	groupRef,
}: SelectionOverlayProps) {
	const [bbox, setBbox] = useState<{
		x: number;
		y: number;
		width: number;
		height: number;
	} | null>(null);

	// biome-ignore lint/correctness/useExhaustiveDependencies: object triggers bbox recompute from DOM though not referenced in body
	useEffect(() => {
		const group = groupRef.current;
		if (!group) {
			setBbox(null);
			return;
		}
		try {
			const b = group.getBBox();
			setBbox({ x: b.x, y: b.y, width: b.width, height: b.height });
		} catch {
			// getBBox throws if the group has no rendered children (e.g. outlines
			// not yet loaded). Clear the bbox so no stale rect is shown.
			setBbox(null);
		}
	}, [object, groupRef]);

	if (!bbox) return null;

	const padding = SELECTION_PADDING_MM / transform.k;
	const strokeWidth = SELECTION_STROKE_WIDTH / transform.k;

	return (
		<rect
			x={object.xMm + bbox.x - padding}
			y={object.yMm + bbox.y - padding}
			width={bbox.width + padding * 2}
			height={bbox.height + padding * 2}
			fill="none"
			stroke="var(--primary)"
			strokeWidth={strokeWidth}
			strokeDasharray={`${SELECTION_DASH[0] / transform.k} ${SELECTION_DASH[1] / transform.k}`}
			pointerEvents="none"
		/>
	);
}
