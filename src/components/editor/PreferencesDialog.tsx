import { getName, getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	setEditorPreferences,
	useEditorPreferences,
	usePreferencesUiStore,
} from "@/lib/preferences/store";

export function PreferencesDialog() {
	const { t } = useTranslation();
	const isOpen = usePreferencesUiStore(
		(state) => state.isPreferencesDialogOpen,
	);
	const closeDialog = usePreferencesUiStore(
		(state) => state.closePreferencesDialog,
	);
	const prefs = useEditorPreferences();

	const [autoCenter, setAutoCenter] = useState(prefs.autoCenterOnSelect);
	const [appName, setAppName] = useState("InkPath");
	const [appVersion, setAppVersion] = useState("");

	useEffect(() => {
		if (isOpen) {
			setAutoCenter(prefs.autoCenterOnSelect);
			void getName().then(setAppName);
			void getVersion().then(setAppVersion);
		}
	}, [isOpen, prefs.autoCenterOnSelect]);

	function handleAutoCenterChange(checked: boolean) {
		setAutoCenter(checked);
		setEditorPreferences({ ...prefs, autoCenterOnSelect: checked });
	}

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !open && closeDialog()}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>{t("preferences.dialog.title")}</DialogTitle>
					<DialogDescription>
						{t("preferences.dialog.description")}
					</DialogDescription>
				</DialogHeader>
				<Tabs defaultValue="editor">
					<TabsList>
						<TabsTrigger value="editor">
							{t("preferences.dialog.tabs.editor")}
						</TabsTrigger>
						<TabsTrigger value="about">
							{t("preferences.dialog.tabs.about")}
						</TabsTrigger>
					</TabsList>

					<TabsContent value="editor" className="grid gap-4 py-4">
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
								checked={autoCenter}
								onCheckedChange={handleAutoCenterChange}
							/>
						</div>
					</TabsContent>

					<TabsContent value="about" className="grid gap-4 py-4">
						<div className="grid gap-1">
							<Label className="text-xs text-muted-foreground">
								{t("preferences.about.name")}
							</Label>
							<p className="text-sm font-medium">{appName}</p>
						</div>
						<div className="grid gap-1">
							<Label className="text-xs text-muted-foreground">
								{t("preferences.about.version")}
							</Label>
							<p className="text-sm font-medium">{appVersion}</p>
						</div>
						<div className="grid gap-1">
							<Label className="text-xs text-muted-foreground">
								{t("preferences.about.author")}
							</Label>
							<button
								type="button"
								className="text-left text-sm font-medium text-primary hover:underline"
								onClick={() => void openUrl("https://github.com/trongtindev")}
							>
								{t("preferences.about.authorText")}
							</button>
						</div>
						<div className="grid gap-1">
							<Label className="text-xs text-muted-foreground">
								{t("preferences.about.github")}
							</Label>
							<button
								type="button"
								className="text-left text-sm font-medium text-primary hover:underline"
								onClick={() =>
									void openUrl(
										"https://github.com/trongtindev/inkpath",
									)
								}
							>
								{t("preferences.about.githubText")}
							</button>
						</div>
						<div className="grid gap-1">
							<Label className="text-xs text-muted-foreground">
								{t("preferences.about.description")}
							</Label>
							<p className="text-sm">
								{t("preferences.about.descriptionText")}
							</p>
						</div>
					</TabsContent>
				</Tabs>
			</DialogContent>
		</Dialog>
	);
}
