import {
	getAppSettings,
	setAppSettings,
	useAppSettings,
} from "@/lib/settings/store";
import type { PageSetup } from "./types";

export function usePageSetup(): PageSetup {
	return useAppSettings().pageSetup;
}

export function setPageSetup(setup: PageSetup): void {
	setAppSettings({ ...getAppSettings(), pageSetup: setup });
}
