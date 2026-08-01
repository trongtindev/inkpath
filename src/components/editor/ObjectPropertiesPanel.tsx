import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useDocumentStore } from "@/lib/document/store";
import type { DocumentObject } from "@/lib/document/types";
import { useFontList } from "@/lib/gcode/fontListStore";
import { useHersheyFonts } from "@/lib/gcode/hersheyFontListStore";
import { getAppSettings } from "@/lib/settings/store";

export function ObjectPropertiesPanel() {
	const { t } = useTranslation();
	const objects = useDocumentStore((s) => s.objects);
	const selectedId = useDocumentStore((s) => s.selectedId);
	const updateObject = useDocumentStore((s) => s.updateObject);

	const fonts = useFontList();
	const hersheyFonts = useHersheyFonts();

	const selected = objects.find((o) => o.id === selectedId);
	if (!selected) return null;
	const selectedObject: DocumentObject = selected;

	const isText = selectedObject.kind.kind === "text";
	const textKind = isText ? selectedObject.kind : null;

	function patch(partial: Partial<DocumentObject>) {
		void updateObject({ ...selectedObject, ...partial });
	}

	function patchText(
		content: string,
		fontFamily: string,
		fontSizeMm: number,
		singleLine: boolean,
	) {
		void updateObject({
			...selectedObject,
			kind: { kind: "text", content, fontFamily, fontSizeMm, singleLine },
		});
	}

	return (
		<div className="flex flex-col gap-4">
			<h2 className="px-2 py-1 text-sm font-semibold text-muted-foreground">
				{t("editor.panel.properties")}
			</h2>

			<div className="grid gap-2 px-2">
				<Label>{t("editor.properties.position")}</Label>
				<div className="flex items-center gap-2">
					<div className="flex flex-col gap-1">
						<Label htmlFor="pos-x" className="text-xs text-muted-foreground">
							{t("editor.properties.positionX")}
						</Label>
						<Input
							id="pos-x"
							type="number"
							value={Math.round(selected.xMm * 100) / 100}
							onChange={(e) => patch({ xMm: Number(e.target.value) })}
							className="w-full"
						/>
					</div>
					<div className="flex flex-col gap-1">
						<Label htmlFor="pos-y" className="text-xs text-muted-foreground">
							{t("editor.properties.positionY")}
						</Label>
						<Input
							id="pos-y"
							type="number"
							value={Math.round(selected.yMm * 100) / 100}
							onChange={(e) => patch({ yMm: Number(e.target.value) })}
							className="w-full"
						/>
					</div>
				</div>
			</div>

			<div className="grid gap-2 px-2">
				<Label htmlFor="rotation">{t("editor.properties.rotation")}</Label>
				<div className="flex items-center gap-2">
					<Slider
						id="rotation"
						min={0}
						max={360}
						step={1}
						value={[selected.rotationDeg]}
						onValueChange={([v]) => patch({ rotationDeg: v })}
						className="flex-1"
					/>
					<Input
						type="number"
						min={0}
						max={360}
						value={Math.round(selected.rotationDeg)}
						onChange={(e) => patch({ rotationDeg: Number(e.target.value) })}
						className="w-20"
					/>
				</div>
			</div>

			{textKind && (
				<>
					<div className="grid gap-2 px-2">
						<Label htmlFor="font-family">
							{t("editor.properties.fontFamily")}
						</Label>
						{textKind.singleLine ? (
							<Select
								value={textKind.fontFamily}
								onValueChange={(value) =>
									patchText(
										textKind.content,
										value,
										textKind.fontSizeMm,
										textKind.singleLine,
									)
								}
							>
								<SelectTrigger id="font-family" className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{hersheyFonts.map((font) => (
										<SelectItem key={font.id} value={font.id}>
											{font.family}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						) : (
							<Select
								value={textKind.fontFamily}
								onValueChange={(value) =>
									patchText(
										textKind.content,
										value,
										textKind.fontSizeMm,
										textKind.singleLine,
									)
								}
							>
								<SelectTrigger id="font-family" className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{fonts.map((font) => (
										<SelectItem key={font.family} value={font.family}>
											{font.family}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)}
					</div>

					<div className="grid gap-2 px-2">
						<Label htmlFor="content">{t("editor.properties.content")}</Label>
						<Input
							id="content"
							value={textKind.content}
							onChange={(e) => {
								const stripped = e.target.value.replace(/\n/g, "");
								patchText(
									stripped,
									textKind.fontFamily,
									textKind.fontSizeMm,
									textKind.singleLine,
								);
							}}
						/>
					</div>

					<div className="grid gap-2 px-2">
						<Label htmlFor="font-size">
							{t("editor.properties.fontSizeMm")}
						</Label>
						<div className="flex items-center gap-2">
							<Slider
								id="font-size"
								min={1}
								max={100}
								step={1}
								value={[textKind.fontSizeMm]}
								onValueChange={([v]) =>
									patchText(
										textKind.content,
										textKind.fontFamily,
										v,
										textKind.singleLine,
									)
								}
								className="flex-1"
							/>
							<Input
								type="number"
								min={1}
								value={textKind.fontSizeMm}
								onChange={(e) =>
									patchText(
										textKind.content,
										textKind.fontFamily,
										Number(e.target.value),
										textKind.singleLine,
									)
								}
								className="w-20"
							/>
						</div>
					</div>

					<div className="grid gap-2 px-2">
						<Label className="flex items-center gap-2">
							<input
								type="checkbox"
								checked={textKind.singleLine}
								onChange={(e) => {
									const checked = e.target.checked;
									const newFamily = checked
										? (hersheyFonts[0]?.id ?? "futuram")
										: getAppSettings().machine.defaultFontFamily;
									patchText(
										textKind.content,
										newFamily,
										textKind.fontSizeMm,
										checked,
									);
								}}
							/>
							{t("editor.properties.singleLine")}
						</Label>
					</div>
				</>
			)}

			<div className="grid gap-2 px-2">
				<Label htmlFor="pen">{t("editor.properties.pen")}</Label>
				<Input
					id="pen"
					value={t("editor.properties.penLabel", { index: selected.penId + 1 })}
					disabled
				/>
			</div>

			<div className="grid gap-2 px-2">
				<Label className="flex items-center gap-2">
					<input
						type="checkbox"
						checked={selected.fill}
						onChange={(e) => patch({ fill: e.target.checked })}
					/>
					{t("editor.properties.fill")}
				</Label>
			</div>

			{selected.fill && (
				<div className="grid gap-2 px-2">
					<Label htmlFor="hatch-angle">
						{t("editor.properties.hatchAngle")}
					</Label>
					<Input
						id="hatch-angle"
						type="number"
						value={selected.hatchAngleDeg}
						onChange={(e) => patch({ hatchAngleDeg: Number(e.target.value) })}
					/>
				</div>
			)}
		</div>
	);
}
