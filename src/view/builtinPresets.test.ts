import { describe, expect, it, test } from "vitest";
import {
	DEFAULT_3D_PANEL,
	DEFAULT_VIEW_PRESETS,
	RETIRED_VIEW_PRESETS,
	VIEW_PRESET_VERSION,
	ensureBuiltinPreset,
	migrateViewPresetsV8ToV9,
} from "./builtinPresets";
import { en } from "../i18n/locales/en";
import { nodeStyleFromPreset } from "../render/nodeStyle";

const byId = (id: string) => DEFAULT_VIEW_PRESETS.find((preset) => preset.builtinId === id);

describe("bundled view presets", () => {
	it("captures the current Raincoat Default 3D view without camera state", () => {
		expect(VIEW_PRESET_VERSION).toBe(9);
		expect(byId("default-3d")).toEqual({
			builtinId: "default-3d",
			name: "Default 3D",
			overview: true,
			panel: DEFAULT_3D_PANEL,
		});
		expect(DEFAULT_3D_PANEL).toEqual({
			channels: { size: "links-total", color: "cluster", glow: null },
			colorPreset: "galaxy",
			nodeStyle: "glow",
			collapsed: false,
			overlays: { orphans: false, deadEnds: false, broken: false },
			showBubbles: false,
			showTimeline: false,
			showTrail: false,
			physics: {
				repel: 300,
				linkDistance: 215,
				centering: 0.2,
				linkStrength: 0.05,
				velocityDecay: 0.45,
				elasticity: 0.35,
				freeLayout: true,
				disabled: false,
			},
			labels: {
				hoverOnly: false,
				overviewLabels: false,
				hubs: 8,
				fadeMs: 200,
				rank: "degree",
				show: true,
				fontSize: 8,
				zoomThreshold: 1.71,
				maxCount: 45,
				scaleWithZoom: true,
			},
			edges: { show: true, width: 1, opacity: 0.56, curvature: 0.18 },
			nodeScale: 0.45,
			view3d: { enabled: true, depthSource: "physics", focal: 900 },
			layoutRule: "links",
			glowIntensity: 1,
			folders: { enabled: true, level: "top", overrides: {} },
		});
		expect(byId("default-3d")).not.toHaveProperty("camera");
	});

	it("gives every preset a builtin id and a translatable name", () => {
		for (const preset of DEFAULT_VIEW_PRESETS) {
			expect(preset.builtinId).toBeDefined();
			expect(`preset.${preset.builtinId}` in en).toBe(true);
		}
	});

	it("uses each id only once", () => {
		const ids = DEFAULT_VIEW_PRESETS.map((preset) => preset.builtinId);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it("never ships a preset whose name is on the retired list", () => {
		const retired = DEFAULT_VIEW_PRESETS.filter((preset) => RETIRED_VIEW_PRESETS.has(preset.name));
		expect(retired).toEqual([]);
	});

	it("preserves the palette-driven node appearance of every bundled preset", () => {
		for (const preset of DEFAULT_VIEW_PRESETS) {
			expect(preset.panel.nodeStyle).toBe(nodeStyleFromPreset(preset.panel.colorPreset));
		}
	});

	it("leaves overlays off on the non-diagnostic presets", () => {
		const diagnostic = new Set(["orphans", "broken-links", "dead-ends"]);
		for (const preset of DEFAULT_VIEW_PRESETS) {
			if (diagnostic.has(preset.builtinId ?? "")) continue;
			expect(preset.panel.overlays).toEqual({ orphans: false, deadEnds: false, broken: false });
		}
	});

	it.each([
		["orphans", "orphans"],
		["broken-links", "broken"],
		["dead-ends", "deadEnds"],
	] as const)("turns on exactly the %s overlay", (presetId, overlayKey) => {
		const overlays = byId(presetId)?.panel.overlays;
		expect(overlays).toBeDefined();
		const on = Object.entries(overlays ?? {})
			.filter(([, enabled]) => enabled)
			.map(([key]) => key);
		expect(on).toEqual([overlayKey]);
	});

	it("labels the diagnostic presets so matches can be acted on", () => {
		for (const presetId of ["orphans", "broken-links", "dead-ends"]) {
			expect(byId(presetId)?.panel.labels.show).toBe(true);
		}
	});

	it("keeps free layout on in every bundled preset", () => {
		for (const preset of DEFAULT_VIEW_PRESETS) {
			expect(preset.panel.physics.freeLayout, preset.name).toBe(true);
		}
	});

	it("maps attention map to structural importance against recent opens", () => {
		const panel = byId("attention-map")?.panel;
		expect(panel?.channels.size).toBe("pagerank");
		expect(panel?.channels.color).toBe("opens-90");
	});
});

describe("ensureBuiltinPreset (F-01)", () => {
	test("finds an existing preset by its stable id, list untouched", () => {
		const presets = [...DEFAULT_VIEW_PRESETS];
		const ensured = ensureBuiltinPreset(presets, "orphans");
		expect(ensured?.presets).toBe(presets);
		expect(ensured && presets[ensured.index].builtinId).toBe("orphans");
	});

	test("restores a deleted builtin from the bundled defaults", () => {
		const without = DEFAULT_VIEW_PRESETS.filter((preset) => preset.builtinId !== "orphans");
		const ensured = ensureBuiltinPreset(without, "orphans");
		expect(ensured).not.toBeNull();
		expect(ensured!.presets).toHaveLength(without.length + 1);
		expect(ensured!.presets[ensured!.index].builtinId).toBe("orphans");
		// The input list is never mutated.
		expect(without.some((preset) => preset.builtinId === "orphans")).toBe(false);
	});

	test("lookup ignores localized or renamed display names", () => {
		const renamed = DEFAULT_VIEW_PRESETS.map((preset) =>
			preset.builtinId === "recent" ? { ...preset, name: "Недавнее" } : preset
		);
		const ensured = ensureBuiltinPreset(renamed, "recent");
		expect(ensured && renamed[ensured.index].name).toBe("Недавнее");
	});
});

describe("migrateViewPresetsV8ToV9", () => {
	test("replaces only Default 3D in place and preserves every other row", () => {
		const mine = { name: "Mine", panel: DEFAULT_3D_PANEL };
		const sameName = { name: "Default 3D", panel: DEFAULT_3D_PANEL };
		const default2d = byId("default-2d");
		const currentDefault3d = byId("default-3d");
		if (!default2d || !currentDefault3d) throw new Error("Missing bundled preset");
		const staleDefault3d = {
			...currentDefault3d,
			panel: { ...DEFAULT_3D_PANEL, nodeScale: 2 },
		};
		const stored = [mine, staleDefault3d, sameName, default2d];

		const migrated = migrateViewPresetsV8ToV9(stored);

		expect(migrated).toEqual([mine, currentDefault3d, sameName, default2d]);
		expect(migrated[0]).toBe(mine);
		expect(migrated[2]).toBe(sameName);
		expect(migrated[3]).toBe(default2d);
	});

	test("adds Default 3D without removing idless duplicates or deleted built-ins", () => {
		const sameName = { name: "Default 3D", panel: DEFAULT_3D_PANEL };
		const mine = { name: "Mine", panel: DEFAULT_3D_PANEL };

		expect(migrateViewPresetsV8ToV9([sameName, mine])).toEqual([
			byId("default-3d"),
			sameName,
			mine,
		]);
	});
});
