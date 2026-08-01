import {
	GRID_EXTENT_MM,
	GRID_LINE_STROKE_WIDTH,
	GRID_MINOR_LINE_OPACITY,
	GRID_MINOR_LINE_STROKE_WIDTH,
} from "@/lib/editor/canvas-constants";
import { pickStepMm } from "@/lib/editor/ticks";

interface CanvasGridProps {
	scale: number;
	minorLinesEnabled: boolean;
	minorDivisions: number;
}

export function CanvasGrid({
	scale,
	minorLinesEnabled,
	minorDivisions,
}: CanvasGridProps) {
	const step = pickStepMm(scale);
	const showMinor =
		minorLinesEnabled && minorDivisions >= 2 && Number.isFinite(step);
	const minorStep = showMinor ? step / minorDivisions : step;

	return (
		<>
			<defs>
				{showMinor && (
					<pattern
						id="canvas-grid-minor-pattern"
						width={minorStep}
						height={minorStep}
						patternUnits="userSpaceOnUse"
					>
						<path
							d={`M ${minorStep} 0 L 0 0 0 ${minorStep}`}
							fill="none"
							stroke="var(--border)"
							strokeWidth={GRID_MINOR_LINE_STROKE_WIDTH / scale}
							opacity={GRID_MINOR_LINE_OPACITY}
						/>
					</pattern>
				)}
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
			{showMinor && (
				<rect
					x={-GRID_EXTENT_MM}
					y={-GRID_EXTENT_MM}
					width={GRID_EXTENT_MM * 2}
					height={GRID_EXTENT_MM * 2}
					fill="url(#canvas-grid-minor-pattern)"
				/>
			)}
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
