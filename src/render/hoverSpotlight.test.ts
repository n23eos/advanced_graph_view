import { afterEach, describe, expect, test, vi } from "vitest";
import { Sprite } from "pixi.js";
import type { GraphModel } from "../data/GraphStore";
import type { EdgePathView } from "./EdgeMesh";
import { GraphRenderer, type RendererCallbacks } from "./GraphRenderer";

interface HoverFlowHarness {
	_ownerWindow: Window;
	frameNow: () => number;
	edgesVisible: boolean;
	paused: boolean;
	hiddenMask: Uint8Array | null;
	incidentEdges: number[][];
	model: GraphModel;
	colors: { node: number; nodeSelected: number; edge: number; label: number };
	radii: Float32Array;
	positions: Float32Array;
	sprites: Sprite[];
	viewport: { scale: number };
	edgeMesh: { getEdgePath(index: number, out: EdgePathView): boolean };
	hoveredId: number | null;
	hoverNeighbors: Set<number>;
	hoverOutNeighbors: Set<number>;
	hoverInNeighbors: Set<number>;
	hoverFlow: { origin: number; outgoing: number[]; incoming: number[]; startedAt: number } | null;
	updateHoverNeighbors(): void;
	startHoverFlow(origin: number | null): void;
	advanceHoverFlow(): void;
}

function ownerWindow(reduced = false): Window {
	return {
		matchMedia: vi.fn(() => ({ matches: reduced })),
	} as unknown as Window;
}

function setup(reduced = false) {
	let now = 1_000;
	const renderer = new GraphRenderer({} as RendererCallbacks);
	const h = renderer as unknown as HoverFlowHarness;
	h._ownerWindow = ownerWindow(reduced);
	h.frameNow = () => now;
	h.edgesVisible = true;
	h.paused = false;
	h.hiddenMask = null;
	h.model = {
		nodes: [{ id: 0 }, { id: 1 }, { id: 2 }],
		edges: [
			{ source: 0, target: 1, weight: 1 },
			{ source: 2, target: 0, weight: 1 },
		],
	} as unknown as GraphModel;
	h.incidentEdges = [[0, 1], [0], [1]];
	h.colors = { node: 0x888888, nodeSelected: 0x7c3aed, edge: 0x444444, label: 0xffffff };
	h.radii = new Float32Array([5, 5, 5]);
	h.positions = new Float32Array([0, 0, 50, 0, -50, 0]);
	h.sprites = [new Sprite(), new Sprite(), new Sprite()];
	h.viewport = { scale: 1 };
	h.edgeMesh = {
		getEdgePath: (_index, out) => {
			out.points = new Float32Array([0, 0, 50, 0]);
			out.offset = 0;
			out.pointCount = 2;
			out.reversed = false;
			return true;
		},
	};
	return { renderer, h, setNow: (v: number) => { now = v; } };
}

describe("directed hover spotlight & flow", () => {
	afterEach(() => vi.restoreAllMocks());

	test("separates outgoing and incoming neighbors and loops hover flow", () => {
		const { h, setNow } = setup();
		h.hoveredId = 0;
		h.updateHoverNeighbors();

		expect([...h.hoverOutNeighbors]).toEqual([1]);
		expect([...h.hoverInNeighbors]).toEqual([2]);
		expect([...h.hoverNeighbors].sort()).toEqual([1, 2]);

		h.startHoverFlow(0);
		expect(h.hoverFlow?.outgoing).toEqual([0]);
		expect(h.hoverFlow?.incoming).toEqual([1]);

		setNow(3_200);
		h.advanceHoverFlow();
		expect(h.hoverFlow).not.toBeNull();

		h.startHoverFlow(null);
		expect(h.hoverFlow).toBeNull();
	});

	test("skips hover flow animation under reduced motion", () => {
		const { h } = setup(true);
		h.hoveredId = 0;
		h.startHoverFlow(0);
		expect(h.hoverFlow).toBeNull();
	});

	test("clears active hover flow on pause", () => {
		const { renderer, h } = setup();
		h.hoveredId = 0;
		h.startHoverFlow(0);
		expect(h.hoverFlow).not.toBeNull();
		renderer.pause();
		expect(h.hoverFlow).toBeNull();
	});
});
