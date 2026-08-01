import type { SnapMode } from "@/generated/types";
import type { DocumentObject } from "@/lib/document/types";
import { pickStepMm } from "@/lib/editor/ticks";

export type { SnapMode } from "@/generated/types";

/**
 * Pixel radius within which an object snap point overrides grid snap.
 * In screen px so it feels consistent regardless of zoom level.
 */
export const SNAP_OBJECT_THRESHOLD_PX = 8;

/**
 * Everything the snap logic needs to decide where a dragged object
 * should land. Passed from the drag gesture (which has the pointer
 * position) through `useObjectDrag` → `snapPosition`.
 */
export interface SnapContext {
	/** Master toggle. When false, the raw pointer position is used as-is. */
	enabled: boolean;
	/** When true, also snap to other objects' origin points near the pointer. */
	snapToObjects: boolean;
	/** How the grid step is determined — see `SnapMode`. */
	mode: SnapMode;
	/** Fixed step in mm (used when `mode` is `"fixed-mm"`). */
	stepMm: number;
	/** All document objects — the dragged one is excluded via `draggedId`. */
	objects: DocumentObject[];
	/** Id of the object being dragged, excluded from object-snap candidates. */
	draggedId: string | null;
}

/**
 * Translation-key map for `SnapMode` values — `Record<SnapMode, string>`
 * so the compiler fails if a variant is added on the Rust side without a
 * matching label. Same idiom as `src/lib/machine/options.ts`'s label maps.
 */
export const SNAP_MODE_LABEL_KEYS: Record<SnapMode, string> = {
	"zoom-level": "preferences.editor.snap.mode.zoomLevel",
	"fixed-mm": "preferences.editor.snap.mode.fixedMm",
};

/**
 * All `SnapMode` values, derived from the label-key map so the compiler
 * enforces coverage (same idiom as `src/lib/machine/options.ts`). Used by
 * the preferences Select dropdown.
 */
export const SNAP_MODES = Object.keys(SNAP_MODE_LABEL_KEYS) as SnapMode[];

export interface SnapResult {
	x: number;
	y: number;
}

/**
 * Snaps a raw pointer position to the nearest grid line and, if
 * `snapToObjects` is on, to the nearest object origin point within
 * `SNAP_OBJECT_THRESHOLD_PX` screen pixels.
 *
 * Grid snap always applies (rounds to the nearest grid line) when
 * `enabled` is true — this preserves the pre-existing behavior where
 * objects always jump to grid lines. Object snap overrides grid snap
 * per-axis when an object's origin is closer to the pointer than the
 * threshold, so you can align edges/corners with nearby objects even
 * when they don't land on a grid line.
 */
export function snapPosition(
	rawX: number,
	rawY: number,
	ctx: SnapContext,
	scale: number,
): SnapResult {
	if (!ctx.enabled) return { x: rawX, y: rawY };

	const gridStep =
		ctx.mode === "fixed-mm" && ctx.stepMm > 0 ? ctx.stepMm : pickStepMm(scale);

	let snapX = snapToGrid(rawX, gridStep);
	let snapY = snapToGrid(rawY, gridStep);

	if (ctx.snapToObjects) {
		const thresholdMm = SNAP_OBJECT_THRESHOLD_PX / scale;
		let bestXDist = thresholdMm;
		let bestYDist = thresholdMm;

		for (const obj of ctx.objects) {
			if (obj.id === ctx.draggedId) continue;
			const xDist = Math.abs(obj.xMm - rawX);
			const yDist = Math.abs(obj.yMm - rawY);
			if (xDist < bestXDist) {
				bestXDist = xDist;
				snapX = obj.xMm;
			}
			if (yDist < bestYDist) {
				bestYDist = yDist;
				snapY = obj.yMm;
			}
		}
	}

	return { x: snapX, y: snapY };
}

/**
 * Snaps a single value to the nearest grid line. Kept for callers that
 * only need grid snap (no object snap), though the drag gesture now uses
 * `snapPosition` for the combined behavior.
 */
export function snapToGrid(valueMm: number, stepMm: number): number {
	return Math.round(valueMm / stepMm) * stepMm;
}
