import { useState } from "react";
import { useObjectDrag } from "@/hooks/use-object-drag";
import type { ZoomTransform } from "@/hooks/use-zoom-pan";
import type { SnapContext } from "@/lib/editor/snap";
import { useOverlayStore } from "@/lib/overlay/store";
import type { OverlayImage } from "@/lib/overlay/types";
import { useEditorPreferences } from "@/lib/preferences/store";

interface OverlayImageNodeProps {
	image: OverlayImage;
	transform: ZoomTransform;
}

export function OverlayImageNode({ image, transform }: OverlayImageNodeProps) {
	const updateImage = useOverlayStore((s) => s.updateImage);
	const editorPrefs = useEditorPreferences();
	const [dragPos, setDragPos] = useState<{ xMm: number; yMm: number } | null>(
		null,
	);

	const dragOffset = dragPos
		? { x: dragPos.xMm - image.xMm, y: dragPos.yMm - image.yMm }
		: { x: 0, y: 0 };

	const snap: SnapContext = {
		enabled: editorPrefs.snapEnabled,
		snapToObjects: false,
		mode: editorPrefs.snapMode,
		stepMm: editorPrefs.snapStepMm,
		objects: [],
		draggedId: null,
	};

	const drag = useObjectDrag({
		transform,
		snap,
		onStart: () => {
			setDragPos({ xMm: image.xMm, yMm: image.yMm });
		},
		onMove: (xMm, yMm) => {
			setDragPos({ xMm, yMm });
		},
		onEnd: (xMm, yMm) => {
			updateImage(image.id, { xMm, yMm });
			setDragPos(null);
		},
		onCancel: () => {
			setDragPos(null);
		},
	});

	return (
		<g
			ref={(el) => drag(el)}
			transform={`translate(${image.xMm} ${image.yMm})`}
			style={{ cursor: "grab" }}
		>
			<g transform={`translate(${dragOffset.x} ${dragOffset.y})`}>
				<image
					href={image.srcUrl}
					width={image.widthMm}
					height={image.heightMm}
					opacity={image.opacity}
					preserveAspectRatio="none"
					pointerEvents="all"
				/>
			</g>
		</g>
	);
}
