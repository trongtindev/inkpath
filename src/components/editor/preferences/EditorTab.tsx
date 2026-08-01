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
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import type { SnapMode } from "@/generated/types";
import { SNAP_MODE_LABEL_KEYS, SNAP_MODES } from "@/lib/editor/snap";
import { translateKey } from "@/lib/i18n";
import {
	setEditorPreferences,
	useEditorPreferences,
} from "@/lib/preferences/store";

export function EditorTab() {
	const { t } = useTranslation();
	const prefs = useEditorPreferences();

	function update(patch: Partial<typeof prefs>) {
		setEditorPreferences({ ...prefs, ...patch });
	}

	return (
		<div className="grid gap-6 py-4">
			<div className="flex items-center justify-between gap-4">
				<div className="grid gap-1">
					<Label htmlFor="auto-center">
						{t("preferences.editor.autoCenterOnSelect")}
					</Label>
					<p className="text-sm text-muted-foreground">
						{t("preferences.editor.autoCenterOnSelectHelp")}
					</p>
				</div>
				<Switch
					id="auto-center"
					checked={prefs.autoCenterOnSelect}
					onCheckedChange={(checked) => update({ autoCenterOnSelect: checked })}
				/>
			</div>

			<Separator />

			<div className="grid gap-4">
				<div className="flex items-center justify-between gap-4">
					<div className="grid gap-1">
						<Label htmlFor="snap-enabled">
							{t("preferences.editor.snap.enabled")}
						</Label>
						<p className="text-sm text-muted-foreground">
							{t("preferences.editor.snap.enabledHelp")}
						</p>
					</div>
					<Switch
						id="snap-enabled"
						checked={prefs.snapEnabled}
						onCheckedChange={(checked) => update({ snapEnabled: checked })}
					/>
				</div>

				{prefs.snapEnabled && (
					<div className="grid gap-4 pl-4 border-l">
						<div className="flex items-center justify-between gap-4">
							<div className="grid gap-1">
								<Label htmlFor="snap-to-objects">
									{t("preferences.editor.snap.toObjects")}
								</Label>
								<p className="text-sm text-muted-foreground">
									{t("preferences.editor.snap.toObjectsHelp")}
								</p>
							</div>
							<Switch
								id="snap-to-objects"
								checked={prefs.snapToObjects}
								onCheckedChange={(checked) =>
									update({ snapToObjects: checked })
								}
							/>
						</div>

						<div className="grid gap-2">
							<Label htmlFor="snap-mode">
								{t("preferences.editor.snap.mode.label")}
							</Label>
							<Select
								value={prefs.snapMode}
								onValueChange={(value) =>
									update({ snapMode: value as SnapMode })
								}
							>
								<SelectTrigger id="snap-mode" className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{SNAP_MODES.map((value) => (
										<SelectItem key={value} value={value}>
											{translateKey(t, SNAP_MODE_LABEL_KEYS[value])}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{prefs.snapMode === "fixed-mm" && (
							<div className="grid gap-2">
								<Label htmlFor="snap-step">
									{t("preferences.editor.snap.stepMm")}
								</Label>
								<Input
									id="snap-step"
									type="number"
									min={0.1}
									step={0.1}
									value={prefs.snapStepMm}
									onChange={(event) =>
										update({
											snapStepMm: Number(event.target.value),
										})
									}
								/>
							</div>
						)}
					</div>
				)}
			</div>

			<Separator />

			<div className="grid gap-4">
				<div className="flex items-center justify-between gap-4">
					<div className="grid gap-1">
						<Label htmlFor="grid-minor-lines">
							{t("preferences.editor.grid.minorLines")}
						</Label>
						<p className="text-sm text-muted-foreground">
							{t("preferences.editor.grid.minorLinesHelp")}
						</p>
					</div>
					<Switch
						id="grid-minor-lines"
						checked={prefs.gridMinorLinesEnabled}
						onCheckedChange={(checked) =>
							update({ gridMinorLinesEnabled: checked })
						}
					/>
				</div>

				{prefs.gridMinorLinesEnabled && (
					<div className="grid gap-4 pl-4 border-l">
						<Label htmlFor="grid-minor-divisions">
							{t("preferences.editor.grid.minorDivisions")}
						</Label>
						<Input
							id="grid-minor-divisions"
							type="number"
							min={2}
							max={100}
							value={prefs.gridMinorDivisions}
							onChange={(event) =>
								update({
									gridMinorDivisions: Number(event.target.value),
								})
							}
						/>
					</div>
				)}
			</div>
		</div>
	);
}
