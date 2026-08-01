import type { ZoomTransform } from "@/hooks/use-zoom-pan";
import {
	RULER_FONT_SIZE_PX,
	RULER_TEXT_X_OFFSET_PX,
	RULER_TEXT_Y_OFFSET_PX,
	RULER_TICK_LENGTH_PX,
	RULER_TICK_STROKE_WIDTH,
} from "@/lib/editor/canvas-constants";
import { getTicks, pickStepMm } from "@/lib/editor/ticks";
import type { OriginCorner } from "@/lib/machine/types";

interface RulerProps {
	orientation: "horizontal" | "vertical";
	transform: ZoomTransform;
	length: number;
	thickness: number;
	bedSizeMm: number;
	originCorner: OriginCorner;
}

export function Ruler({
	orientation,
	transform,
	length,
	thickness,
	bedSizeMm,
	originCorner,
}: RulerProps) {
	if (length <= 0) return null;

	const offset = orientation === "horizontal" ? transform.x : transform.y;
	const step = pickStepMm(transform.k);
	const min = -offset / transform.k;
	const max = (length - offset) / transform.k;
	const ticks = getTicks(min, max, step);

	// Ticks are generated in screen/content space (origin at the top-left of the work
	// area) so they stay aligned with the grid; the origin corner only flips which value
	// is *displayed* at each position. The bed corner is always the ruler origin (0);
	// page offset is a visual guide only and does not enter ruler labels.
	const flip =
		orientation === "horizontal"
			? originCorner.includes("right")
			: originCorner.includes("front");

	const width = orientation === "horizontal" ? length : thickness;
	const height = orientation === "horizontal" ? thickness : length;

	return (
		<svg
			width={width}
			height={height}
			className="select-none overflow-hidden bg-muted text-muted-foreground"
			role="img"
			aria-hidden="true"
		>
			<title>Ruler</title>
			{ticks.map((tick) => {
				const pos = tick * transform.k + offset;
				const label = Number((flip ? bedSizeMm - tick : tick).toFixed(4));
				return orientation === "horizontal" ? (
					<g key={tick}>
						<line
							x1={pos}
							y1={thickness}
							x2={pos}
							y2={thickness - RULER_TICK_LENGTH_PX}
							stroke="currentColor"
							strokeWidth={RULER_TICK_STROKE_WIDTH}
						/>
						<text
							x={pos + RULER_TEXT_X_OFFSET_PX}
							y={thickness - RULER_TEXT_Y_OFFSET_PX}
							fontSize={RULER_FONT_SIZE_PX}
							fill="currentColor"
						>
							{label}
						</text>
					</g>
				) : (
					<g key={tick}>
						<line
							x1={thickness}
							y1={pos}
							x2={thickness - RULER_TICK_LENGTH_PX}
							y2={pos}
							stroke="currentColor"
							strokeWidth={RULER_TICK_STROKE_WIDTH}
						/>
						<text
							x={thickness - RULER_TEXT_Y_OFFSET_PX}
							y={pos - RULER_TEXT_X_OFFSET_PX}
							fontSize={RULER_FONT_SIZE_PX}
							fill="currentColor"
							textAnchor="end"
						>
							{label}
						</text>
					</g>
				);
			})}
		</svg>
	);
}
