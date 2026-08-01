import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/generated/commands", () => ({
	boot: vi.fn(),
	getSettings: vi.fn(),
	saveSettings: vi.fn(),
}));

import { boot as bootCommand, getSettings } from "@/generated/commands";
import { useAppSettingsStore } from "@/lib/settings/store";
import type { AppSettings } from "@/lib/settings/types";

const mockSettings: AppSettings = {
	schemaVersion: 1,
	machine: {
		bedWidthMm: 300,
		bedHeightMm: 300,
		originCorner: "back-left",
		firmware: "grbl",
		gcodeMacros: {
			jobStart: "",
			jobEnd: "",
			beforePenDown: "",
			afterPenUp: "",
			toolChange: "",
			penDownCommand: "",
			penUpCommand: "",
		},
		travelVelocityMmS: 66.67,
		drawVelocityMmS: 33.33,
		accelerationMmS2: 500,
		penLift: {
			kind: "z-axis",
			zDownMm: 0,
			zUpMm: 5,
			zOffsetMm: 0,
			servoPin: 0,
			servoDownAngle: 0,
			servoUpAngle: 0,
		},
		pen: { nibSizeMm: 0.5 },
		flattenToleranceMm: 0.1,
		gcodeCoordPrecision: 3,
		defaultText: "InkPath",
		defaultFontFamily: "Arial",
		defaultFontSizeMm: 10,
		cloneOffsetMm: 5,
		embedThumbnail: false,
		thumbnailSizePx: 64,
	},
	editor: {
		autoCenterOnSelect: true,
		snapEnabled: true,
		snapToObjects: false,
		snapMode: "zoom-level",
		snapStepMm: 1,
		gridMinorLinesEnabled: false,
		gridMinorDivisions: 5,
	},
	pageSetup: {
		pageSize: "a4",
		customWidthMm: 210,
		customHeightMm: 297,
		pageOffsetXMm: 0,
		pageOffsetYMm: 0,
	},
};

describe("settings store boot", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		useAppSettingsStore.setState({
			settings: null,
			status: "idle",
			errorMessage: null,
		});
	});

	it("loads settings into ready state on success", async () => {
		vi.mocked(bootCommand).mockResolvedValue(undefined);
		vi.mocked(getSettings).mockResolvedValue(mockSettings);

		await useAppSettingsStore.getState().boot();

		expect(useAppSettingsStore.getState().status).toBe("ready");
		expect(useAppSettingsStore.getState().settings).toEqual(mockSettings);
		expect(useAppSettingsStore.getState().errorMessage).toBeNull();
	});

	it("surfaces a real error, never falls back to defaults", async () => {
		vi.mocked(bootCommand).mockRejectedValue(new Error("disk on fire"));
		vi.mocked(getSettings).mockResolvedValue(mockSettings);

		await useAppSettingsStore.getState().boot();

		expect(useAppSettingsStore.getState().status).toBe("error");
		expect(useAppSettingsStore.getState().settings).toBeNull();
		expect(useAppSettingsStore.getState().errorMessage).not.toBeNull();
	});

	it("is a no-op when already loading", async () => {
		useAppSettingsStore.setState({ status: "loading" });
		vi.mocked(bootCommand).mockResolvedValue(undefined);

		await useAppSettingsStore.getState().boot();

		expect(bootCommand).not.toHaveBeenCalled();
	});
});
