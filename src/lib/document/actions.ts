import { toast } from "sonner";
import { exportGcode } from "@/generated/commands";
import { registerAction } from "@/lib/actions/registry";
import { translateAppError } from "@/lib/errors/translate";
import { useGcodeExportUiStore } from "@/lib/gcode/exportUiStore";
import i18n from "@/lib/i18n";
import { useDocumentStore } from "./store";

registerAction("document.exportGcode", async () => {
	const { save } = await import("@tauri-apps/plugin-dialog");
	const uiStore = useGcodeExportUiStore.getState();

	uiStore.setExporting(true);
	try {
		const filePath = await save({
			filters: [
				{
					name: i18n.t("editor.export.fileFilterName"),
					extensions: ["gcode", "nc", "ngc"],
				},
			],
		});
		if (!filePath) return;

		await exportGcode({ path: filePath });
		toast.success(
			i18n.t("editor.export.success", { defaultValue: "GCode exported" }),
		);
	} catch (error) {
		toast.error(translateAppError(i18n.t, error));
	} finally {
		uiStore.setExporting(false);
	}
});

registerAction("document.undo", () => {
	void useDocumentStore.getState().undo();
});

registerAction("document.redo", () => {
	void useDocumentStore.getState().redo();
});
