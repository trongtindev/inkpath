import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/settings/store", () => ({
	useBootStatus: () => settingsStatus,
	useAppSettingsErrorMessage: () => settingsErrorMessage,
	useAppSettingsStore: () => vi.fn(),
}));

vi.mock("@/lib/machine/options", () => ({
	useMachineOptionsStatus: () => optionsStatus,
	useMachineOptionsErrorMessage: () => optionsErrorMessage,
	useMachineOptionsStore: () => vi.fn(),
}));

vi.mock("@/lib/page/options", () => ({
	usePageOptionsStatus: () => pageStatus,
	usePageOptionsErrorMessage: () => pageErrorMessage,
	usePageOptionsStore: () => vi.fn(),
}));

vi.mock("react-i18next", () => ({
	useTranslation: () => ({ t: (key: string) => key }),
}));

import { BootGate } from "@/components/layout/BootGate";

let settingsStatus = "loading";
let settingsErrorMessage: string | null = null;
let optionsStatus = "loading";
const optionsErrorMessage: string | null = null;
let pageStatus = "loading";
const pageErrorMessage: string | null = null;

function renderGate(children: ReactNode) {
	return render(<BootGate>{children}</BootGate>);
}

describe("BootGate", () => {
	it("renders a spinner while loading", () => {
		settingsStatus = "loading";
		optionsStatus = "loading";
		pageStatus = "loading";
		renderGate(<p>app content</p>);
		expect(screen.queryByText("app content")).not.toBeInTheDocument();
	});

	it("renders children once all stores are ready", () => {
		settingsStatus = "ready";
		optionsStatus = "ready";
		pageStatus = "ready";
		renderGate(<p>app content</p>);
		expect(screen.getByText("app content")).toBeInTheDocument();
	});

	it("renders an error state with retry when any store errors", () => {
		settingsStatus = "error";
		settingsErrorMessage = "settings blew up";
		optionsStatus = "ready";
		pageStatus = "ready";
		renderGate(<p>app content</p>);
		expect(screen.queryByText("app content")).not.toBeInTheDocument();
		expect(screen.getByText("settings blew up")).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "common.retry" }),
		).toBeInTheDocument();
	});
});
