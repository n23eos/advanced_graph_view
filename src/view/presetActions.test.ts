import { describe, expect, test, vi } from "vitest";
import type { App } from "obsidian";
import { createGraphAppearance } from "../settings/appearance";
import type { PanelState } from "../ui/ControlPanel";
import { DEFAULT_3D_PANEL, type ViewPreset } from "./builtinPresets";
import { PresetActions } from "./presetActions";

function build(preset: ViewPreset) {
	const setOverview = vi.fn();
	const setGraphAppearance = vi.fn();
	const updatePanelState = vi.fn(async (mutate: (state: PanelState) => PanelState) => {
		mutate(DEFAULT_3D_PANEL);
	});
	const deps = {
		getApp: () => ({} as App),
		getSearchPresets: () => [],
		saveSearchPresets: vi.fn(async () => {}),
		setSearchPresets: vi.fn(),
		applySearchQuery: vi.fn(),
		getViewPresets: () => [preset],
		getPanelState: () => DEFAULT_3D_PANEL,
		getGraphAppearance: () => createGraphAppearance(DEFAULT_3D_PANEL, "legacy"),
		setOverview,
		setGraphAppearance,
		saveViewPresets: vi.fn(async () => {}),
		setViewPresets: vi.fn(),
		setSelectedViewPreset: vi.fn(),
		setActivePresetIndex: vi.fn(),
		clearPhysicsUndo: vi.fn(),
		requestAutoFit: vi.fn(),
		updatePanelState,
		selectLinksTool: vi.fn(),
		clearHardQueryForTask: vi.fn(),
	};
	return {
		actions: new PresetActions(deps),
		setOverview,
		setGraphAppearance,
		updatePanelState,
	};
}

describe("view preset overview", () => {
	test("applies the captured overview mode before the panel snapshot", async () => {
		const { actions, setOverview, setGraphAppearance, updatePanelState } = build({
			name: "Overview",
			overview: true,
			panel: DEFAULT_3D_PANEL,
		});

		await actions.applyViewPreset(0);

		expect(setOverview).toHaveBeenCalledWith(true);
		expect(setGraphAppearance).toHaveBeenCalledWith(expect.objectContaining({ mode: "legacy" }));
		expect(setOverview.mock.invocationCallOrder[0]).toBeLessThan(updatePanelState.mock.invocationCallOrder[0]);
	});

	test("leaves overview unchanged for presets saved before the flag existed", async () => {
		const { actions, setOverview } = build({ name: "Legacy", panel: DEFAULT_3D_PANEL });

		await actions.applyViewPreset(0);

		expect(setOverview).not.toHaveBeenCalled();
	});
});
