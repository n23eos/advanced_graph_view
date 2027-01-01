import { afterEach, describe, expect, test, vi } from "vitest";
import { GraphRenderer, type RendererCallbacks } from "./GraphRenderer";

interface RendererHarness {
	app: { canvas: HTMLCanvasElement } | null;
	_ownerWindow: Window | null;
	findNodeAt(clientX: number, clientY: number): number | null;
	handlePointerDown(event: PointerEvent): void;
	handlePointerMove(event: PointerEvent): void;
	handlePointerUp(event: PointerEvent): void;
	handlePointerCancel(): void;
	handleWindowBlur(): void;
	handleContextMenu(event: MouseEvent): void;
	hoveredId: number | null;
	hoverNeighbors: Set<number>;
	hoverFocus: number;
	hoverEdgeOpacity: number;
	pressedId: number | null;
	draggingId: number | null;
	orbiting: boolean;
	rmbPanning: boolean;
	viewport: { suppressPan: boolean; panning: boolean; cancelPan(): void } | null;
}

function build() {
	const spies = {
		onNodePreview: vi.fn<NonNullable<RendererCallbacks["onNodePreview"]>>(),
		onNodeHover: vi.fn<RendererCallbacks["onNodeHover"]>(),
		onNodeClick: vi.fn<RendererCallbacks["onNodeClick"]>(),
		onNodeDoubleClick: vi.fn<RendererCallbacks["onNodeDoubleClick"]>(),
		onNodeMiddleClick: vi.fn<RendererCallbacks["onNodeMiddleClick"]>(),
		onNodeContextMenu: vi.fn<RendererCallbacks["onNodeContextMenu"]>(),
		onNodeDragStart: vi.fn<RendererCallbacks["onNodeDragStart"]>(),
		onNodeDrag: vi.fn<RendererCallbacks["onNodeDrag"]>(),
		onNodeDragEnd: vi.fn<RendererCallbacks["onNodeDragEnd"]>(),
		onLassoSelect: vi.fn<RendererCallbacks["onLassoSelect"]>(),
		onExploreAim: vi.fn<RendererCallbacks["onExploreAim"]>(),
		onExploreJump: vi.fn<RendererCallbacks["onExploreJump"]>(),
		onContextLost: vi.fn<RendererCallbacks["onContextLost"]>(),
	};
	const callbacks: RendererCallbacks = {
		...spies,
	};
	const renderer = new GraphRenderer(callbacks);
	renderer.camera.enabled = false;
	const harness = renderer as unknown as RendererHarness;
	const style = { cursor: "" };
	const canvas = {
		style,
		setCssProps: (props: Record<string, string>) => Object.assign(style, props),
	} as unknown as HTMLCanvasElement;
	harness.app = { canvas };
	let timerId = 0;
	const timers = new Map<number, () => void>();
	harness._ownerWindow = {
		setTimeout: (callback: () => void) => {
			timers.set(++timerId, callback);
			return timerId;
		},
		clearTimeout: (handle: number) => timers.delete(handle),
	} as unknown as Window;
	harness.viewport = {
		suppressPan: false,
		panning: false,
		cancelPan() { this.panning = false; },
	};
	harness.findNodeAt = vi.fn(() => 2);
	const flushTimers = () => {
		const pending = [...timers.values()];
		timers.clear();
		for (const callback of pending) callback();
	};
	return { renderer, harness, canvas, spies, flushTimers };
}

function pointer(button = 0, overrides: Partial<PointerEvent> = {}): PointerEvent {
	return {
		button,
		buttons: button === 0 ? 1 : 1 << button,
		clientX: 20,
		clientY: 30,
		shiftKey: false,
		altKey: false,
		ctrlKey: false,
		metaKey: false,
		preventDefault: vi.fn(),
		...overrides,
	} as unknown as PointerEvent;
}

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe("GraphRenderer hand mode", () => {
	test("clears an existing node hover and uses the grab cursor", () => {
		const { renderer, harness, canvas, spies } = build();
		harness.hoveredId = 2;
		harness.hoverNeighbors.add(3);

		renderer.setHandMode(true);

		expect(harness.hoveredId).toBeNull();
		expect(harness.hoverNeighbors).toEqual(new Set());
		expect(spies.onNodeHover).toHaveBeenCalledWith(null, 0, 0);
		expect(canvas.style.cursor).toBe("grab");
	});

	test("clears hover dimming that is still fading after the pointer left", () => {
		const { renderer, harness, spies } = build();
		harness.hoveredId = null;
		harness.hoverFocus = 0.5;
		harness.hoverEdgeOpacity = 0.5;

		renderer.setHandMode(true);

		expect(harness.hoverFocus).toBe(0);
		expect(harness.hoverEdgeOpacity).toBe(0);
		expect(spies.onNodeHover).not.toHaveBeenCalled();
	});

	test("does not hover, preview, click or drag a node", () => {
		const { renderer, harness, spies } = build();
		renderer.setHandMode(true);
		const event = pointer(0, { ctrlKey: true, metaKey: true, shiftKey: true });

		harness.handlePointerMove(event);
		harness.handlePointerDown(event);
		harness.handlePointerMove(pointer(0, { clientX: 80, clientY: 90 }));
		harness.handlePointerUp(event);
		harness.handlePointerDown(event);
		harness.handlePointerUp(event);
		expect(spies.onNodeHover).not.toHaveBeenCalled();
		expect(spies.onNodePreview).not.toHaveBeenCalled();
		expect(spies.onNodeClick).not.toHaveBeenCalled();
		expect(spies.onNodeDoubleClick).not.toHaveBeenCalled();
		expect(spies.onNodeDragStart).not.toHaveBeenCalled();
		expect(spies.onNodeDrag).not.toHaveBeenCalled();
		expect(spies.onNodeDragEnd).not.toHaveBeenCalled();
		expect(spies.onLassoSelect).not.toHaveBeenCalled();
	});

	test("lets the viewport pan from a node in 2D and shows grabbing while pressed", () => {
		const { renderer, harness, canvas } = build();
		renderer.setHandMode(true);

		harness.handlePointerDown(pointer());

		expect(harness.pressedId).toBeNull();
		expect(harness.draggingId).toBeNull();
		expect(harness.viewport?.suppressPan).toBe(false);
		expect(canvas.style.cursor).toBe("grabbing");

		harness.handlePointerUp(pointer());
		expect(canvas.style.cursor).toBe("grab");
	});

	test("orbits from a node in 3D without starting a node drag", () => {
		const { renderer, harness, canvas, spies } = build();
		const orbit = vi.spyOn(renderer.camera, "orbit");
		renderer.camera.enabled = true;
		renderer.setHandMode(true);

		harness.handlePointerDown(pointer());
		expect(harness.orbiting).toBe(true);
		expect(harness.viewport?.suppressPan).toBe(true);
		expect(canvas.style.cursor).toBe("grabbing");

		harness.handlePointerMove(pointer(0, { clientX: 50, clientY: 60 }));
		expect(orbit).toHaveBeenCalledOnce();
		expect(spies.onNodeDragStart).not.toHaveBeenCalled();

		harness.handlePointerUp(pointer());
		expect(harness.orbiting).toBe(false);
		expect(harness.viewport?.suppressPan).toBe(false);
		expect(canvas.style.cursor).toBe("grab");
	});

	test("cancels a 2D hand pan on pointer cancellation", () => {
		const { renderer, harness, canvas } = build();
		renderer.setHandMode(true);
		harness.viewport!.panning = true;
		harness.handlePointerDown(pointer());

		harness.handlePointerCancel();

		expect(harness.viewport?.panning).toBe(false);
		expect(harness.viewport?.suppressPan).toBe(false);
		expect(canvas.style.cursor).toBe("grab");
	});

	test("cancels a 3D hand orbit when the window loses focus", () => {
		const { renderer, harness, canvas } = build();
		renderer.camera.enabled = true;
		renderer.setHandMode(true);
		harness.handlePointerDown(pointer());

		harness.handleWindowBlur();

		expect(harness.orbiting).toBe(false);
		expect(harness.viewport?.suppressPan).toBe(false);
		expect(canvas.style.cursor).toBe("grab");
	});

	test("does not route middle or context clicks to a node", () => {
		const { renderer, harness, spies } = build();
		renderer.setHandMode(true);

		harness.handlePointerDown(pointer(1));
		harness.handlePointerUp(pointer(1));
		harness.handleContextMenu(pointer(2));

		expect(spies.onNodeMiddleClick).not.toHaveBeenCalled();
		expect(spies.onNodeContextMenu).not.toHaveBeenCalled();
	});

	test("keeps Explore node picking active", () => {
		const { renderer, harness, spies, canvas } = build();
		renderer.setHandMode(true);
		renderer.setExploreOverlay({ centerId: 0, neighbors: [2], candidateId: null });
		const event = pointer();

		harness.handlePointerMove(event);
		harness.handlePointerDown(event);

		expect(spies.onExploreAim).toHaveBeenCalledWith(2, 20, 30);
		expect(spies.onNodeHover).toHaveBeenCalledWith(2, 20, 30);
		expect(spies.onNodePreview).toHaveBeenCalledWith(2, event);
		expect(spies.onNodeClick).toHaveBeenCalledWith(2, event);
		expect(canvas.style.cursor).toBe("");
	});

	test("cancels a normal click still waiting for its double-click window", () => {
		const { renderer, harness, spies, flushTimers } = build();
		const event = pointer();

		harness.handlePointerDown(event);
		harness.handlePointerUp(event);
		renderer.setHandMode(true);
		flushTimers();

		expect(spies.onNodeClick).not.toHaveBeenCalled();
	});
});
