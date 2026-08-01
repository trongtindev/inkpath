import { registerAction } from "@/lib/actions/registry";
import { useDocumentStore } from "@/lib/document/store";
import { getAppSettings } from "@/lib/settings/store";

registerAction("tools.addText", () => {
	const {
		bedWidthMm,
		bedHeightMm,
		defaultText,
		defaultFontFamily,
		defaultFontSizeMm,
	} = getAppSettings().machine;
	void useDocumentStore
		.getState()
		.addTextObject(
			bedWidthMm / 2,
			bedHeightMm / 2,
			defaultText,
			defaultFontFamily,
			defaultFontSizeMm,
			false,
		);
});
