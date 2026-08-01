import { getName, getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Label } from "@/components/ui/label";

export function AboutTab() {
	const { t } = useTranslation();
	const [appName, setAppName] = useState("InkPath");
	const [appVersion, setAppVersion] = useState("");

	useEffect(() => {
		void getName().then(setAppName);
		void getVersion().then(setAppVersion);
	}, []);

	return (
		<div className="grid gap-4 py-4">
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
					onClick={() => void openUrl("https://github.com/trongtindev/inkpath")}
				>
					{t("preferences.about.githubText")}
				</button>
			</div>
			<div className="grid gap-1">
				<Label className="text-xs text-muted-foreground">
					{t("preferences.about.description")}
				</Label>
				<p className="text-sm">{t("preferences.about.descriptionText")}</p>
			</div>
		</div>
	);
}
