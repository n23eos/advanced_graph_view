// @vitest-environment jsdom
import { beforeAll, describe, expect, test, vi } from "vitest";
import { installObsidianDom } from "../test/obsidianDom";
import { initI18n } from "../i18n";
import { ToolBar, type ToolBarCallbacks } from "./ToolBar";

beforeAll(() => {
	installObsidianDom();
	initI18n("en");
});

function build(overrides: Partial<ToolBarCallbacks> = {}) {
	const callbacks: ToolBarCallbacks = {
		onToolChange: vi.fn(),
		onDepthChange: vi.fn(),
		onToggleFollow: vi.fn(),
		onToggleSidePane: vi.fn(),
		onOpenLocalGraph: vi.fn(),
		onOverflowMenu: vi.fn(),
		...overrides,
	};
	const host = document.body.createDiv();
	const bar = new ToolBar(host, "open", 2, false, false, callbacks);
	const toolButton = (name: string) => host.querySelector<HTMLButtonElement>(
		`button.graph-insight-tool[aria-label^="${name} "]`
	)!;
	return { host, bar, toolButton };
}

const statusEl = (host: HTMLElement): HTMLElement =>
	host.querySelector(".graph-insight-toolbar-status") as HTMLElement;

describe("tool status (F-08)", () => {
	test("renders a real, polite status element for the active tool", () => {
		const { host } = build();
		const status = statusEl(host);
		expect(status).not.toBeNull();
		expect(status.getAttribute("aria-live")).toBe("polite");
		expect(status.textContent).toBe("Open — click a note");
	});

	test("clicking a tool updates the status text", () => {
		const { host, toolButton } = build();
		toolButton("Links").click();
		expect(statusEl(host).textContent).toBe("Links — pick a note");
	});

	test("the hand and arrow switch between navigation and opening notes", () => {
		const onToolChange = vi.fn();
		const { host, toolButton } = build({ onToolChange });
		const arrow = toolButton("Open");
		const hand = toolButton("Hand");
		hand.click();
		expect(onToolChange).toHaveBeenLastCalledWith("hand");
		expect(hand.getAttribute("aria-pressed")).toBe("true");
		expect(arrow.getAttribute("aria-pressed")).toBe("false");
		expect(statusEl(host).textContent).toBe("Drag to move around the graph");
		arrow.click();
		expect(onToolChange).toHaveBeenLastCalledWith("open");
		expect(hand.getAttribute("aria-pressed")).toBe("false");
	});

	test("the path tool distinguishes the start and end picks", () => {
		const { host, bar, toolButton } = build();
		toolButton("Path").click();
		expect(statusEl(host).textContent).toBe("Path — pick the start");
		bar.setPathStage("end");
		expect(statusEl(host).textContent).toBe("Path — pick the end note");
		// Switching tools resets the sub-state.
		toolButton("Open").click();
		toolButton("Path").click();
		expect(statusEl(host).textContent).toBe("Path — pick the start");
	});

	test("compact and minimal widths shorten the status to the tool name (F-04)", () => {
		const { host, bar, toolButton } = build();
		toolButton("Path").click();
		bar.setResponsiveMode("compact");
		expect(statusEl(host).textContent).toBe("Path");
		bar.setResponsiveMode("full");
		expect(statusEl(host).textContent).toBe("Path — pick the start");
	});

	test("follow and side pane show badges next to the status", () => {
		const { host, bar } = build();
		const badges = () => host.querySelector(".graph-insight-toolbar-badges")?.textContent ?? "";
		expect(badges()).toBe("");
		bar.setFollowing(true);
		expect(badges()).toContain("Follow");
		bar.setSidePane(true);
		expect(badges()).toContain("Side pane");
		bar.setFollowing(false);
		expect(badges()).not.toContain("Follow");
	});
});
