import { create } from "zustand";
import { listHersheyFonts } from "@/generated/commands";
import type { HersheyFontInfo } from "@/generated/types";

type LoadStatus = "idle" | "loading" | "ready" | "error";

interface HersheyFontListState {
	fonts: HersheyFontInfo[];
	status: LoadStatus;
	errorMessage: string | null;
	load: () => Promise<void>;
}

export const useHersheyFontListStore = create<HersheyFontListState>()(
	(set, get) => ({
		fonts: [],
		status: "idle",
		errorMessage: null,
		load: async () => {
			if (get().status === "loading" || get().status === "ready") return;
			set({ status: "loading" });
			try {
				const fonts = await listHersheyFonts();
				set({ fonts, status: "ready" });
			} catch (error) {
				console.error("Failed to load Hershey font list", error);
				set({ status: "error", errorMessage: String(error) });
			}
		},
	}),
);

export function useHersheyFonts(): HersheyFontInfo[] {
	const fonts = useHersheyFontListStore((state) => state.fonts);
	if (
		fonts.length === 0 &&
		useHersheyFontListStore.getState().status === "idle"
	) {
		void useHersheyFontListStore.getState().load();
	}
	return fonts;
}
