import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useZoomPan } from "@/hooks/use-zoom-pan";
import { useDocumentStore } from "@/lib/document/store";
import {
	BED_BORDER_DASH,
	BED_BORDER_STROKE_WIDTH,
	PAGE_BORDER_DASH,
	PAGE_BORDER_OPACITY,
	PAGE_BORDER_STROKE_WIDTH,
	RULER_THICKNESS_PX,
} from "@/lib/editor/canvas-constants";
import { useMachineSettings } from "@/lib/machine/store";
import { useOverlayStore } from "@/lib/overlay/store";
import { usePageOptions } from "@/lib/page/options";
import { usePageSetup } from "@/lib/page/store";
import {
	useEditorPreferences,
	usePreferencesUiStore,
} from "@/lib/preferences/store";
import { CanvasGrid } from "./CanvasGrid";
import { OriginAxisGizmo } from "./OriginAxisGizmo";
import { OverlayImageNode } from "./objects/OverlayImageNode";
import { SelectionOverlay } from "./objects/SelectionOverlay";
import { TextObjectNode } from "./objects/TextObjectNode";
import { Ruler } from "./Ruler";

export function EditorCanvas() {
	const { t } = useTranslation();
	const { bedWidthMm, bedHeightMm, originCorner } = useMachineSettings();
	const editorPrefs = useEditorPreferences();
	const pageSetup = usePageSetup();
	const { pageOffsetXMm, pageOffsetYMm } = pageSetup;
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
			setWrapperSize({
				width: entry.contentRect.width,
				height: entry.contentRect.height,
			});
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

	const originX = originCorner.includes("right")
		? bedWidthMm - pageOffsetXMm
		: pageOffsetXMm;
	const originY = originCorner.includes("front")
		? bedHeightMm - pageOffsetYMm
		: pageOffsetYMm;

	const pageDims: { widthMm: number; heightMm: number } | null = (() => {
		if (pageSetup.pageSize === "custom") {
			return {
				widthMm: pageSetup.customWidthMm,
				heightMm: pageSetup.customHeightMm,
			};
		}
		const opt = pageOptions.find((o) => o.size === pageSetup.pageSize);
		return opt ? { widthMm: opt.widthMm, heightMm: opt.heightMm } : null;
	})();
	const pageX = pageDims
		? originCorner.includes("right")
			? originX - pageDims.widthMm
			: originX
		: 0;
	const pageY = pageDims
		? originCorner.includes("front")
			? originY - pageDims.heightMm
			: originY
		: 0;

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
			/>
			<Ruler
				orientation="vertical"
				transform={transform}
				length={canvasHeight}
				thickness={RULER_THICKNESS_PX}
				bedSizeMm={bedHeightMm}
				originCorner={originCorner}
			/>
			<div className="relative overflow-hidden bg-background">
				<svg
					ref={svgRef}
					width="100%"
					height="100%"
					className="touch-none"
					role="img"
					aria-label={t("editor.canvas.ariaLabel")}
					onPointerDown={() => setSelection(null)}
				>
					<title>{t("editor.canvas.ariaLabel")}</title>
					<g
						transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}
					>
						<CanvasGrid
							scale={transform.k}
							minorLinesEnabled={editorPrefs.gridMinorLinesEnabled}
							minorDivisions={editorPrefs.gridMinorDivisions}
						/>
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
								externalRef={
									obj.id === selectedId ? selectedGroupRef : undefined
								}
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
