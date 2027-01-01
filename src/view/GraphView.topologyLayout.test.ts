// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import type { WorkspaceLeaf } from "obsidian";
import { buildGraphModel, type GraphModel } from "../data/GraphStore";
import type { NodeFacts } from "../encoding/metrics";
import { DEFAULT_SETTINGS } from "../settings/schema";
import type { GraphMetrics } from "../workers/MetricsClient";
import { GraphInsightView } from "./GraphView";

vi.mock("obsidian", async (importOriginal) => ({
	...await importOriginal<typeof import("obsidian")>(),
	ItemView: class {
		app: unknown;
		constructor(leaf: { app: unknown }) { this.app = leaf.app; }
	},
	debounce: (callback: () => void) => callback,
}));
vi.mock("../render/GraphRenderer", () => ({ GraphRenderer: class {} }));

function facts(model: GraphModel): NodeFacts[] {
	return model.nodes.map((node) => ({
		path: node.path,
		folder: "",
		tags: [],
		inCount: node.inCount,
		outCount: node.outCount,
		unresolvedCount: 0,
		ctime: 0,
		mtime: 0,
		size: 0,
		opensTotal: 0,
		opens7: 0,
		opens30: 0,
		opens90: 0,
		pagerank: 0,
		cluster: "",
	}));
}

test.each([true, false])("links mode keeps the ungrouped layout when metrics arrive (3D %s)", (enabled) => {
	const model = buildGraphModel(
		["a.md", "b.md"],
		{ "a.md": { "b.md": 1 } },
		{},
	);
	const setCluster = vi.fn();
	const reheat = vi.fn();
	const panel = {
		...DEFAULT_SETTINGS.panel,
		view3d: { ...DEFAULT_SETTINGS.panel.view3d, enabled },
	};
	const plugin = {
		settings: { ...DEFAULT_SETTINGS, panel },
		usageLog: {},
		maybeCaptureSnapshot: vi.fn(),
	};
	const view = new GraphInsightView(
		{ app: {} } as unknown as WorkspaceLeaf,
		plugin as never,
	) as unknown as {
		model: GraphModel;
		facts: NodeFacts[];
		layout: { setCluster: typeof setCluster; reheat: typeof reheat };
		handleMetricsResult(metrics: GraphMetrics): void;
	};
	Object.assign(view, {
		model,
		facts: facts(model),
		layout: { setCluster, reheat },
		applyEncoding: vi.fn(),
		redrawBubbles: vi.fn(),
		apply3D: vi.fn(),
		refreshClusterPanel: vi.fn(),
	});

	view.handleMetricsResult({
		pagerank: new Float32Array([0.6, 0.4]),
		community: new Int32Array([0, 0]),
		communityCount: 1,
	});

	expect(setCluster).not.toHaveBeenCalled();
	expect(reheat).not.toHaveBeenCalled();
});

test("a dimensionality restart restores explicit and drag pins before reheating", () => {
	const model = buildGraphModel(["a.md", "b.md", "c.md"], {}, {});
	const positions = new Float32Array([
		1, 2, 3,
		4, 5, 6,
		7, 8, 9,
	]);
	const start = vi.fn();
	const setParams = vi.fn();
	const pin = vi.fn();
	const setCluster = vi.fn();
	const reheat = vi.fn();
	const view = new GraphInsightView(
		{ app: {} } as unknown as WorkspaceLeaf,
		{ settings: DEFAULT_SETTINGS, usageLog: {} } as never,
	) as unknown as {
		model: GraphModel;
		facts: NodeFacts[];
		last3DKey: string;
		pinnedNodes: Set<number>;
		explicitPins: Set<number>;
		layout: {
			start: typeof start;
			setParams: typeof setParams;
			pin: typeof pin;
			setCluster: typeof setCluster;
			reheat: typeof reheat;
		};
		renderer: {
			currentPositions: Float32Array;
			isDragging: boolean;
			set3DMode: ReturnType<typeof vi.fn>;
			setCameraFocal: ReturnType<typeof vi.fn>;
			setDepthOverride: ReturnType<typeof vi.fn>;
		};
		apply3D(state: typeof DEFAULT_SETTINGS.panel, allowRestart: boolean): void;
	};
	Object.assign(view, {
		model,
		facts: facts(model),
		last3DKey: JSON.stringify({
			...DEFAULT_SETTINGS.panel.view3d,
			enabled: false,
		}),
		pinnedNodes: new Set([1]),
		explicitPins: new Set([2]),
		layout: { start, setParams, pin, setCluster, reheat },
		renderer: {
			currentPositions: positions,
			isDragging: false,
			set3DMode: vi.fn(),
			setCameraFocal: vi.fn(),
			setDepthOverride: vi.fn(),
		},
	});

	view.apply3D(DEFAULT_SETTINGS.panel, true);

	expect(pin).toHaveBeenCalledWith(1, 4, 5, 6);
	expect(pin).toHaveBeenCalledWith(2, 7, 8, 9);
	expect(pin.mock.invocationCallOrder[1]).toBeLessThan(reheat.mock.invocationCallOrder[0]);
});

test("a mode switch requested during drag restarts after drag releases", () => {
	const model = buildGraphModel(["a.md"], {}, {});
	const state2d = {
		...DEFAULT_SETTINGS.panel,
		view3d: { ...DEFAULT_SETTINGS.panel.view3d, enabled: false },
	};
	const start = vi.fn();
	const renderer = {
		currentPositions: new Float32Array([1, 2, 0]),
		isDragging: true,
		set3DMode: vi.fn(),
		setCameraFocal: vi.fn(),
		setDepthOverride: vi.fn(),
	};
	const view = new GraphInsightView(
		{ app: {} } as unknown as WorkspaceLeaf,
		{ settings: DEFAULT_SETTINGS, usageLog: {} } as never,
	) as unknown as {
		model: GraphModel;
		facts: NodeFacts[];
		last3DKey: string;
		layout: object;
		renderer: typeof renderer;
		apply3D(state: typeof DEFAULT_SETTINGS.panel, allowRestart: boolean): void;
	};
	Object.assign(view, {
		model,
		facts: facts(model),
		last3DKey: JSON.stringify(state2d.view3d),
		layout: {
			start,
			setParams: vi.fn(),
			pin: vi.fn(),
			setCluster: vi.fn(),
			reheat: vi.fn(),
		},
		renderer,
	});

	view.apply3D(DEFAULT_SETTINGS.panel, true);
	expect(start).not.toHaveBeenCalled();
	renderer.isDragging = false;
	view.apply3D(DEFAULT_SETTINGS.panel, true);

	expect(start).toHaveBeenCalledOnce();
	expect(start).toHaveBeenCalledWith(model, expect.any(Float32Array), 3);
});
