import { useTranslation } from "react-i18next";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePreferencesUiStore } from "@/lib/preferences/store";
import { AboutTab } from "./preferences/AboutTab";
import { EditorTab } from "./preferences/EditorTab";

export function PreferencesDialog() {
	const { t } = useTranslation();
	const isOpen = usePreferencesUiStore(
		(state) => state.isPreferencesDialogOpen,
	);
	const closeDialog = usePreferencesUiStore(
		(state) => state.closePreferencesDialog,
	);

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

					<TabsContent value="editor">
						<EditorTab />
					</TabsContent>

					<TabsContent value="about">
						<AboutTab />
					</TabsContent>
				</Tabs>
			</DialogContent>
		</Dialog>
	);
}
