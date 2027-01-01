/**
 * Floating control panel: metric-to-channel assignment, overlay toggles,
 * cluster list. Native DOM + Obsidian CSS variables, no framework.
 */
import { setIcon } from "obsidian";
import { t } from "../i18n";
import type { ChannelAssignment } from "../encoding/encode";
import type { LayoutRule } from "../workers/layoutEngine";
import { type MetricId, type NumericMetricId } from "../encoding/metrics";
import {
	categoricalMetricOptions,
	numericMetricOptions,
	scaleOptions,
} from "../encoding/metricLabels";
import { DEFAULT_PRESET_ID } from "../encoding/colorScales";
import type { OverlayCounts, OverlayToggles } from "../analysis/overlays";
import type { PhysicsParams } from "../workers/layoutEngine";
import { LAYOUT_DENSITIES, applyLayoutDensity, matchLayoutDensity, type LayoutDensity } from "./layoutDensity";
import { NODE_STYLES, type NodeStyle } from "../render/nodeStyle";
import {
	DEFAULT_EDGE_CURVATURE,
	DEFAULT_FOLDER_APPEARANCE,
	DEFAULT_GLOW_INTENSITY,
	DEFAULT_LABEL_APPEARANCE,
	normalizeFolderOverrides,
} from "../settings/appearance";

/** "simple" shows a handful of casual controls, "expert" the full panel. */
export type PanelMode = "simple" | "expert";

export const PANEL_MODES: readonly PanelMode[] = ["simple", "expert"];

export interface PanelState {
	channels: ChannelAssignment;
	colorPreset: string;
	nodeStyle: NodeStyle;
	collapsed: boolean;
	overlays: OverlayToggles;
	showBubbles: boolean;
	showTimeline: boolean;
	showTrail: boolean;
	physics: PhysicsParams;
	labels: LabelOptions;
	edges: EdgeStyleOptions;
	/** Strength multiplier for the selected glow channel. */
	glowIntensity?: number;
	/** Folder grouping and manual color assignments for the overview layer. */
	folders?: FolderAppearanceOptions;
	/** Multiplier on node circle radius. */
	nodeScale: number;
	view3d: View3DOptions;
	/** Which relation drives the force layout. Persisted since F-05. */
	layoutRule: LayoutRule;
}

export interface View3DOptions {
	enabled: boolean;
	depthSource: "physics" | "cluster" | "age";
	/** Camera focal length: lower = stronger perspective. */
	focal: number;
}

export interface LabelOptions {
	/** Master switch: off hides every label regardless of the other options. */
	show: boolean;
	fontSize: number;
	/** Zoom level at which labels start to appear. */
	zoomThreshold: number;
	/** Cap on simultaneously visible labels. */
	maxCount: number;
	/** true: labels shrink with zoom-out and hide when unreadable (scamin). */
	scaleWithZoom: boolean;
	/** Hide background labels while keeping hover and action context. */
	hoverOnly?: boolean;
	/** Allow hub and folder names to bypass the usual zoom threshold. */
	overviewLabels?: boolean;
	/** Number of high-priority hubs eligible on the overview. */
	hubs?: number;
	/** Label opacity transition duration. */
	fadeMs?: number;
	/** Ranking used for background label candidates. */
	rank?: "degree" | "pagerank";
}

export interface EdgeStyleOptions {
	show: boolean;
	width: number;
	opacity: number;
	/** Quadratic bend strength. Zero keeps the old straight edge path. */
	curvature?: number;
}

export interface FolderAppearanceOptions {
	enabled: boolean;
	level: "top" | "parent";
	overrides: Record<string, string>;
}

export interface ClusterRow {
	name: string;
	size: number;
	hidden: boolean;
}

export interface ViewPresetRow {
	name: string;
}

export interface PanelCallbacks {
	onPresetApply(index: number): void;
	/** Host opens its own naming dialog (window.prompt is not allowed). */
	onPresetSaveRequest(): void;
	onPresetDelete(index: number): void;
	onChange(state: PanelState): void;
	onReheat(): void;
	onClusterClick(index: number): void;
	onClusterToggle(index: number): void;
	onTrailReplay(): void;
	onShowHiddenNodes(): void;
	/** Clear every selection, highlight, focus, filter and hidden node. */
	onResetViewState(): void;
	/** Switch between the simple and the expert panel. */
	onModeChange(mode: PanelMode): void;
	onStartScreensaver?(): void;
	/** F-07: restore the recommended physics values (host owns the baseline). */
	onPhysicsReset(): void;
	/** A section was opened/closed — the host persists what it cares about. */
	onSectionToggle(id: string, open: boolean): void;
	/** Open the canned-tasks menu (F-01) anchored to the panel's button. */
	onTasksMenu(anchor: HTMLElement): void;
}

const NONE_VALUE = "__none__";
const DENSITY_LABELS: Record<LayoutDensity, "simple.layout.dense" | "simple.layout.normal" | "simple.layout.loose"> = {
	dense: "simple.layout.dense",
	normal: "simple.layout.normal",
	loose: "simple.layout.loose",
};
const OVERLAY_KEYS: Record<keyof OverlayToggles, "layers.orphans" | "layers.deadEnds" | "layers.broken"> = {
	orphans: "layers.orphans",
	deadEnds: "layers.deadEnds",
	broken: "layers.broken",
};

export class ControlPanel {
	private root: HTMLElement;
	private is3D: boolean;
	private dimensionLocked = false;
	private overlayCounts: OverlayCounts | null = null;
	private body: HTMLElement;
	private overlayCountEls = new Map<keyof OverlayToggles, HTMLElement>();
	private presetSelect: HTMLSelectElement | null = null;
	private viewPresets: ViewPresetRow[] = [];
	private selectedPresetIndex: number | null = null;
	private hiddenCountEl: HTMLElement | null = null;
	private hiddenNodeCount = 0;
	private header: HTMLButtonElement;

	constructor(
		host: HTMLElement,
		private state: PanelState,
		private readonly callbacks: PanelCallbacks,
		private mode: PanelMode = "expert",
		collapsedSections?: { physics: boolean },
		private propertyKeys: readonly string[] = [],
		private modernControls = true
	) {
		// The physics collapse survives restarts (F-07); other sections keep
		// their session-only static default.
		if (collapsedSections) {
			if (collapsedSections.physics) ControlPanel.openSections.delete("physics");
			else ControlPanel.openSections.add("physics");
		}
		this.is3D = state.view3d.enabled;
		this.root = host.createDiv({ cls: "graph-insight-panel" });

		const header = this.header = this.root.createEl("button", {
			cls: "graph-insight-panel-header",
			attr: { type: "button" },
		});
		header.createSpan({ text: t("panel.title") });
		const toggle = header.createSpan({ cls: "graph-insight-panel-toggle", text: state.collapsed ? "+" : "-" });
		toggle.setAttribute("aria-hidden", "true");
		header.addEventListener("click", () => {
			this.setState({ ...this.state, collapsed: !this.state.collapsed });
			toggle.setText(this.state.collapsed ? "+" : "-");
		});

		this.body = this.root.createDiv({ cls: "graph-insight-panel-body" });
		this.renderBody();
		this.applyCollapsed();
	}

	private setState(next: PanelState): void {
		this.state = next;
		this.applyCollapsed();
		this.callbacks.onChange(next);
	}

	setDisplayMode(is3D: boolean, modernControls: boolean, locked = false): void {
		if (this.is3D === is3D && this.modernControls === modernControls && this.dimensionLocked === locked) return;
		this.dimensionLocked = locked;
		this.is3D = is3D;
		this.modernControls = modernControls;
		this.renderBody();
	}

	private applyCollapsed(): void {
		this.root.toggleClass("is-collapsed", this.state.collapsed);
		this.body.toggleClass("is-hidden", this.state.collapsed);
		this.header.setAttribute("aria-expanded", String(!this.state.collapsed));
	}

	private renderBody(): void {
		this.body.empty();
		this.overlayCountEls.clear();
		this.renderModeSwitch();

		if (this.mode === "simple") {
			this.renderSimpleBody();
			return;
		}

		this.renderPresets(this.section("presets", t("panel.section.presets")));

		const view = this.section("appearance", t("panel.section.appearance"));
		this.channelSelect(view, t("appearance.size"), this.state.channels.size, numericMetricOptions(), (value) => {
			this.setState({ ...this.state, channels: { ...this.state.channels, size: value as NumericMetricId | null } });
		});
		this.channelSelect(
			view,
			t("appearance.color"),
			this.state.channels.color,
			{ ...numericMetricOptions(), ...categoricalMetricOptions(this.propertyKeys, this.state.channels.color) },
			(value) => {
				this.setState({ ...this.state, channels: { ...this.state.channels, color: value as MetricId | null } });
			}
		);
		this.channelSelect(view, t("appearance.glow"), this.state.channels.glow, numericMetricOptions(), (value) => {
			this.setState({ ...this.state, channels: { ...this.state.channels, glow: value as NumericMetricId | null } });
		});

		this.channelSelect(view, t("appearance.colorScheme"), this.state.colorPreset, scaleOptions(), (value) => {
			this.setState({ ...this.state, colorPreset: value ?? DEFAULT_PRESET_ID });
		}, false);
		this.layoutRuleSelect(view);
		this.channelSelect(
			view,
			t("appearance.nodeStyle"),
			this.state.nodeStyle,
			Object.fromEntries(NODE_STYLES.map((style) => [style, t(`nodeStyle.${style}`)])),
			(value) => this.setState({ ...this.state, nodeStyle: (value ?? "flat") as NodeStyle }),
			false
		);

		if (!this.state.channels.color) {
			view.createDiv({
				cls: "graph-insight-panel-hint",
				text: t("appearance.colorHint"),
			});
		}

		this.physicsSlider(view, t("appearance.nodeSize"), 0.1, 3, 0.05, this.state.nodeScale, (value) => {
			this.setState({ ...this.state, nodeScale: value });
		});
		this.physicsSlider(
			view,
			t("appearance.glowIntensity"),
			0,
			3,
			0.05,
			this.state.glowIntensity ?? DEFAULT_GLOW_INTENSITY,
			(value) => this.setState({ ...this.state, glowIntensity: value })
		);
		if (this.modernControls) {
			const folders = this.effectiveFolders();
			this.checkboxRow(view, t("folders.enabled"), folders.enabled, (enabled) => {
				this.setState({ ...this.state, folders: { ...folders, enabled } });
			});
			this.channelSelect(
				view,
				t("folders.level"),
				folders.level,
				{
					top: t("folders.level.top"),
					parent: t("folders.level.parent"),
				},
				(value) => this.setState({
					...this.state,
					folders: { ...folders, level: (value ?? "top") as FolderAppearanceOptions["level"] },
				}),
				false
			);
			this.folderOverridesRow(view, folders);
		}

		const textSection = this.section("labels", t("panel.section.labels"));
		const labelAppearance = { ...DEFAULT_LABEL_APPEARANCE, ...this.state.labels };
		this.checkboxRow(textSection, t("labels.show"), this.state.labels.show, (value) => {
			this.setState({ ...this.state, labels: { ...this.state.labels, show: value } });
		});
		this.physicsSlider(textSection, t("labels.size"), 6, 18, 0.5, this.state.labels.fontSize, (value) => {
			this.setState({ ...this.state, labels: { ...this.state.labels, fontSize: value } });
		});
		this.physicsSlider(textSection, t(this.is3D ? "labels.depth" : "labels.zoom"), 0.1, 2, 0.01, this.state.labels.zoomThreshold, (value) => {
			this.setState({ ...this.state, labels: { ...this.state.labels, zoomThreshold: value } });
		});
		this.physicsSlider(textSection, t("labels.max"), 5, 400, 5, this.state.labels.maxCount, (value) => {
			this.setState({ ...this.state, labels: { ...this.state.labels, maxCount: value } });
		});
		this.checkboxRow(textSection, t(this.is3D ? "labels.scaleWithDepth" : "labels.scaleWithZoom"), this.state.labels.scaleWithZoom, (value) => {
			this.setState({ ...this.state, labels: { ...this.state.labels, scaleWithZoom: value } });
		});
		if (this.modernControls) {
			this.checkboxRow(textSection, t("labels.hoverOnly"), labelAppearance.hoverOnly, (value) => {
				this.setState({ ...this.state, labels: { ...this.state.labels, hoverOnly: value } });
			});
			this.checkboxRow(textSection, t("labels.overviewLabels"), labelAppearance.overviewLabels, (value) => {
				this.setState({ ...this.state, labels: { ...this.state.labels, overviewLabels: value } });
			});
			this.physicsSlider(textSection, t("labels.hubs"), 0, 64, 1, labelAppearance.hubs, (value) => {
				this.setState({ ...this.state, labels: { ...this.state.labels, hubs: value } });
			});
			this.physicsSlider(textSection, t("labels.fadeMs"), 0, 1000, 25, labelAppearance.fadeMs, (value) => {
				this.setState({ ...this.state, labels: { ...this.state.labels, fadeMs: value } });
			});
			this.channelSelect(
				textSection,
				t("labels.rank"),
				labelAppearance.rank,
				{
					degree: t("labels.rank.degree"),
					pagerank: t("labels.rank.pagerank"),
				},
				(value) => this.setState({
					...this.state,
					labels: { ...this.state.labels, rank: (value ?? "degree") as LabelOptions["rank"] },
				}),
				false
			);
		}

		const edgeSection = this.section("links", t("panel.section.links"));
		this.checkboxRow(edgeSection, t("edges.show"), this.state.edges.show, (value) => {
			this.setState({ ...this.state, edges: { ...this.state.edges, show: value } });
		});
		this.physicsSlider(edgeSection, t("edges.width"), 0.05, 2, 0.05, this.state.edges.width, (value) => {
			this.setState({ ...this.state, edges: { ...this.state.edges, width: value } });
		});
		this.physicsSlider(edgeSection, t("edges.opacity"), 0.02, 1, 0.01, this.state.edges.opacity, (value) => {
			this.setState({ ...this.state, edges: { ...this.state.edges, opacity: value } });
		});
		if (this.modernControls) {
			this.physicsSlider(
				edgeSection,
				t("edges.curvature"),
				0,
				0.6,
				0.01,
				this.state.edges.curvature ?? DEFAULT_EDGE_CURVATURE,
				(value) => this.setState({ ...this.state, edges: { ...this.state.edges, curvature: value } })
			);
		}

		if (this.is3D) this.render3DSettings();

		const layers = this.section("layers", t("panel.section.layers"));
		layers.createDiv({
			cls: "graph-insight-panel-hint",
			text: t("layers.hint"),
		});
		for (const key of Object.keys(OVERLAY_KEYS) as (keyof OverlayToggles)[]) {
			const row = layers.createDiv({ cls: "graph-insight-panel-row" });
			const label = row.createEl("label", { cls: "graph-insight-panel-checkbox" });
			const checkbox = label.createEl("input", { type: "checkbox" });
			checkbox.checked = this.state.overlays[key];
			label.createSpan({ text: t(OVERLAY_KEYS[key]) });
			const count = row.createSpan({ cls: "graph-insight-panel-count", text: "" });
			this.overlayCountEls.set(key, count);
			checkbox.addEventListener("change", () => {
				this.setState({
					...this.state,
					overlays: { ...this.state.overlays, [key]: checkbox.checked },
				});
			});
		}

		const hiddenRow = layers.createDiv({ cls: "graph-insight-panel-row" });
		hiddenRow.createSpan({ cls: "graph-insight-panel-label", text: t("layers.hidden") });
		this.hiddenCountEl = hiddenRow.createSpan({
			cls: "graph-insight-panel-count",
			text: String(this.hiddenNodeCount),
		});
		const showHidden = hiddenRow.createEl("button", { text: t("layers.showAll"), cls: "graph-insight-searchbar-btn" });
		showHidden.addEventListener("click", () => this.callbacks.onShowHiddenNodes());

		const resetButton = layers.createEl("button", { text: t("layers.reset") });
		resetButton.addEventListener("click", () => this.callbacks.onResetViewState());

		const timelineRow = layers.createDiv({ cls: "graph-insight-panel-row" });
		const timelineLabel = timelineRow.createEl("label", { cls: "graph-insight-panel-checkbox" });
		const timelineCheckbox = timelineLabel.createEl("input", { type: "checkbox" });
		timelineCheckbox.checked = this.state.showTimeline;
		timelineLabel.createSpan({ text: t("layers.timeline") });
		timelineCheckbox.addEventListener("change", () => {
			this.setState({ ...this.state, showTimeline: timelineCheckbox.checked });
		});

		const trailRow = layers.createDiv({ cls: "graph-insight-panel-row" });
		const trailLabel = trailRow.createEl("label", { cls: "graph-insight-panel-checkbox" });
		const trailCheckbox = trailLabel.createEl("input", { type: "checkbox" });
		trailCheckbox.checked = this.state.showTrail;
		trailLabel.createSpan({ text: t("layers.trail") });
		const replay = trailRow.createEl("button", { text: "⟲", cls: "graph-insight-searchbar-btn" });
		replay.setAttribute("aria-label", t("layers.trailReplay"));
		replay.addEventListener("click", () => this.callbacks.onTrailReplay());
		trailCheckbox.addEventListener("change", () => {
			this.setState({ ...this.state, showTrail: trailCheckbox.checked });
		});

		const clusters = this.section("clusters", t("panel.section.clusters"));
		const bubbleRow = clusters.createDiv({ cls: "graph-insight-panel-row" });
		const bubbleLabel = bubbleRow.createEl("label", { cls: "graph-insight-panel-checkbox" });
		const bubbleCheckbox = bubbleLabel.createEl("input", { type: "checkbox" });
		bubbleCheckbox.checked = this.state.showBubbles;
		bubbleLabel.createSpan({ text: t("clusters.bubbles") });
		bubbleCheckbox.addEventListener("change", () => {
			this.setState({ ...this.state, showBubbles: bubbleCheckbox.checked });
		});
		clusters.createDiv({ cls: "graph-insight-panel-hint", text: t("clusters.hint") });

		const physics = this.section("physics", t("panel.section.physics"));
		const physicsResetButton = physics.createEl("button", {
			text: t("physics.reset"),
			cls: "graph-insight-panel-reset",
		});
		physicsResetButton.addEventListener("click", () => this.callbacks.onPhysicsReset());
		this.physicsSlider(physics, t("physics.repel"), 1, 300, 1, this.state.physics.repel, (value) => {
			this.setState({ ...this.state, physics: { ...this.state.physics, repel: value } });
		});
		this.physicsSlider(physics, t("physics.linkDistance"), 5, 300, 5, this.state.physics.linkDistance, (value) => {
			this.setState({ ...this.state, physics: { ...this.state.physics, linkDistance: value } });
		});
		this.physicsSlider(physics, t("physics.centering"), 0, 0.5, 0.005, this.state.physics.centering, (value) => {
			this.setState({ ...this.state, physics: { ...this.state.physics, centering: value } });
		});
		this.physicsSlider(physics, t("physics.linkStrength"), 0.05, 2, 0.05, this.state.physics.linkStrength, (value) => {
			this.setState({ ...this.state, physics: { ...this.state.physics, linkStrength: value } });
		});
		this.physicsSlider(physics, t("physics.velocityDecay"), 0.1, 0.8, 0.05, this.state.physics.velocityDecay, (value) => {
			this.setState({ ...this.state, physics: { ...this.state.physics, velocityDecay: value } });
		});
		this.physicsSlider(physics, t("physics.elasticity"), 0, 1, 0.05, this.state.physics.elasticity, (value) => {
			this.setState({ ...this.state, physics: { ...this.state.physics, elasticity: value } });
		});
		this.checkboxRow(physics, t("physics.freeLayout"), this.state.physics.freeLayout, (value) => {
			this.setState({ ...this.state, physics: { ...this.state.physics, freeLayout: value } });
		});
		this.checkboxRow(physics, t("physics.disabled"), this.state.physics.disabled ?? false, (value) => {
			this.setState({ ...this.state, physics: { ...this.state.physics, disabled: value } });
		});
		const button = physics.createEl("button", { text: t("physics.reheat") });
		button.addEventListener("click", () => this.callbacks.onReheat());
		if (this.overlayCounts) this.setOverlayCounts(this.overlayCounts);
	}

	private render3DSettings(): void {
		const threeD = this.section("threeD", t("panel.section.threeD"));
		this.channelSelect(
			threeD,
			t("view3d.depth"),
			this.state.view3d.depthSource,
			{
				physics: t("view3d.depth.physics"),
				cluster: t("view3d.depth.cluster"),
				age: t("view3d.depth.age"),
			},
			(value) => {
				this.setState({
					...this.state,
					view3d: { ...this.state.view3d, depthSource: (value ?? "physics") as View3DOptions["depthSource"] },
				});
			},
			false
		);
		this.physicsSlider(threeD, t("view3d.focal"), 300, 2500, 50, this.state.view3d.focal, (value) => {
			this.setState({ ...this.state, view3d: { ...this.state.view3d, focal: value } });
		});
		threeD.createDiv({
			cls: "graph-insight-panel-hint",
			text: t("view3d.hint"),
		});
	}

	/** Two buttons at the very top: the way out of whichever panel you are in. */
	private renderModeSwitch(): void {
		const row = this.body.createDiv({ cls: "graph-insight-panel-modes graph-insight-panel-top-controls" });
		const modes = row.createDiv({ cls: "graph-insight-panel-mode-group" });
		for (const mode of PANEL_MODES) {
			const button = modes.createEl("button", {
				text: mode === "simple" ? t("panel.mode.simple") : t("panel.mode.expert"),
				cls: "graph-insight-panel-mode",
			});
			button.toggleClass("is-active", this.mode === mode);
			button.setAttribute("aria-pressed", String(this.mode === mode));
			button.addEventListener("click", () => {
				if (this.mode === mode) return;
				this.mode = mode;
				this.callbacks.onModeChange(mode);
				this.renderBody();
			});
		}
		const actions = row.createDiv({ cls: "graph-insight-panel-view-controls" });
		const dimension = actions.createEl("select", {
			cls: "dropdown graph-insight-panel-dimension",
			attr: { "aria-label": t("command.toggle3d") },
		});
		for (const name of ["2D", "3D"]) dimension.createEl("option", { text: name, value: name });
		dimension.disabled = this.dimensionLocked;
		dimension.value = this.is3D ? "3D" : "2D";
		dimension.addEventListener("change", () => {
			const enabled = dimension.value === "3D";
			this.setDisplayMode(enabled, this.modernControls);
			this.setState({ ...this.state, view3d: { ...this.state.view3d, enabled } });
			this.body.querySelector<HTMLSelectElement>(".graph-insight-panel-modes select")?.focus();
		});
		if (this.callbacks.onStartScreensaver) {
			const title = t("screensaver.start");
			const button = actions.createEl("button", {
				cls: "graph-insight-screensaver-button",
				attr: { "aria-label": title, title, type: "button" },
			});
			setIcon(button, "maximize");
			button.addEventListener("click", () => this.callbacks.onStartScreensaver?.());
		}
	}

	/** Frequently used controls shared by both dimensions. */
	private renderSimpleBody(): void {
		const body = this.body.createDiv({ cls: "graph-insight-panel-section-body" });
		// The same canned use cases as the search bar's Tasks… control — the
		// simple panel is where a newcomer looks first.
		const tasksButton = body.createEl("button", {
			text: t("task.menu"),
			cls: "graph-insight-panel-reset",
		});
		tasksButton.addEventListener("click", () => this.callbacks.onTasksMenu(tasksButton));
		this.renderPresets(body);

		this.channelSelect(
			body,
			t("simple.colorBy"),
			this.state.channels.color,
			categoricalMetricOptions(this.propertyKeys, this.state.channels.color),
			(value) => {
				this.setState({ ...this.state, channels: { ...this.state.channels, color: value as MetricId | null } });
			}
		);

		this.physicsSlider(body, t("appearance.nodeSize"), 0.1, 3, 0.05, this.state.nodeScale, (value) => {
			this.setState({ ...this.state, nodeScale: value });
		});

		this.physicsSlider(body, t("edges.width"), 0.05, 2, 0.05, this.state.edges.width, (value) => {
			this.setState({ ...this.state, edges: { ...this.state.edges, width: value } });
		});

		this.checkboxRow(body, t("labels.show"), this.state.labels.show, (value) => {
			this.setState({ ...this.state, labels: { ...this.state.labels, show: value } });
		});

		this.layoutRuleSelect(body);
		this.densityRow(body);
		body.createDiv({ cls: "graph-insight-panel-hint", text: t("simple.hint") });
	}

	/** Persisted in PanelState since F-05, so the selector always reflects the
	 *  saved value and survives rebuilds and mode switches. Shared by both modes. */
	private layoutRuleSelect(parent: HTMLElement): void {
		this.channelSelect(
			parent,
			t("physics.layoutRule"),
			this.state.layoutRule,
			{
				links: t("physics.rule.links"),
				tags: t("physics.rule.tags"),
				folders: t("physics.rule.folders"),
				cluster: t("physics.rule.cluster"),
				age: t("physics.rule.age"),
				recency: t("physics.rule.recency"),
				hubs: t("physics.rule.hubs"),
			},
			(value) => this.setState({ ...this.state, layoutRule: (value ?? "links") as LayoutRule }),
			false
		);
	}

	/** One click stands in for the repulsion, link length and link strength
	 *  sliders of the expert panel. */
	private densityRow(parent: HTMLElement): void {
		const row = parent.createDiv({ cls: "graph-insight-panel-row" });
		row.createSpan({ cls: "graph-insight-panel-label", text: t("simple.layout") });
		const active = matchLayoutDensity(this.state.physics);
		const buttons = parent.createDiv({ cls: "graph-insight-panel-modes" });
		for (const density of LAYOUT_DENSITIES) {
			const button = buttons.createEl("button", {
				text: t(DENSITY_LABELS[density]),
				cls: "graph-insight-panel-mode",
			});
			button.toggleClass("is-active", active === density);
			button.addEventListener("click", () => {
				this.setState({ ...this.state, physics: applyLayoutDensity(this.state.physics, density) });
				this.renderBody();
			});
		}
	}

	private renderPresets(parent: HTMLElement): void {
		const presetRow = parent.createDiv({ cls: "graph-insight-panel-row graph-insight-panel-preset" });
		this.presetSelect = presetRow.createEl("select", { cls: "dropdown" });
		this.presetSelect.addEventListener("change", () => {
			const index = Number(this.presetSelect!.value);
			if (!Number.isNaN(index) && this.presetSelect!.value !== "") {
				this.selectedPresetIndex = index;
				this.callbacks.onPresetApply(index);
			} else {
				this.selectedPresetIndex = null;
			}
		});
		const presetButtons = parent.createDiv({ cls: "graph-insight-panel-row graph-insight-panel-preset-actions" });
		const saveButton = presetButtons.createEl("button", { text: t("presets.save") });
		saveButton.addEventListener("click", () => this.callbacks.onPresetSaveRequest());
		const deleteButton = presetButtons.createEl("button", { text: t("presets.delete") });
		deleteButton.addEventListener("click", () => {
			const index = Number(this.presetSelect!.value);
			if (this.presetSelect!.value !== "" && !Number.isNaN(index)) {
				this.callbacks.onPresetDelete(index);
			}
		});
		this.renderPresetOptions();
	}

	private checkboxRow(
		parent: HTMLElement,
		label: string,
		value: boolean,
		onChange: (value: boolean) => void
	): void {
		const row = parent.createDiv({ cls: "graph-insight-panel-row" });
		const labelEl = row.createEl("label", { cls: "graph-insight-panel-checkbox" });
		const checkbox = labelEl.createEl("input", { type: "checkbox" });
		checkbox.checked = value;
		labelEl.createSpan({ text: label });
		checkbox.addEventListener("change", () => onChange(checkbox.checked));
	}

	private effectiveFolders(): FolderAppearanceOptions {
		return {
			...DEFAULT_FOLDER_APPEARANCE,
			...this.state.folders,
			overrides: normalizeFolderOverrides(this.state.folders?.overrides),
		};
	}

	private folderOverridesRow(parent: HTMLElement, folders: FolderAppearanceOptions): void {
		const row = parent.createDiv({ cls: "graph-insight-panel-row" });
		row.createSpan({ cls: "graph-insight-panel-label", text: t("folders.overrides") });
		const input = row.createEl("input", { type: "text" });
		input.value = Object.entries(folders.overrides)
			.map(([folder, color]) => `${folder}=${color}`)
			.join("; ");
		input.setAttribute("placeholder", t("folders.overridesHint"));
		input.addEventListener("change", () => {
			const parsed: Record<string, string> = {};
			for (const entry of input.value.split(";")) {
				const separator = entry.lastIndexOf("=");
				if (separator < 1) continue;
				parsed[entry.slice(0, separator).trim()] = entry.slice(separator + 1).trim();
			}
			this.setState({
				...this.state,
				folders: { ...folders, overrides: normalizeFolderOverrides(parsed) },
			});
		});
	}

	private physicsSlider(
		parent: HTMLElement,
		label: string,
		min: number,
		max: number,
		step: number,
		value: number,
		onChange: (value: number) => void
	): void {
		const row = parent.createDiv({ cls: "graph-insight-panel-row" });
		row.createSpan({ cls: "graph-insight-panel-label", text: label });
		const valueEl = row.createSpan({ cls: "graph-insight-panel-count", text: String(value) });
		const slider = parent.createEl("input", { type: "range", attr: { "aria-label": label } });
		slider.min = String(min);
		slider.max = String(max);
		slider.step = String(step);
		slider.value = String(value);
		slider.addEventListener("input", () => {
			const next = Number(slider.value);
			valueEl.setText(step < 1 ? next.toFixed(3) : String(next));
			onChange(next);
		});
	}

	setHiddenNodeCount(count: number): void {
		this.hiddenNodeCount = count;
		this.hiddenCountEl?.setText(String(count));
	}

	setViewPresets(rows: readonly ViewPresetRow[]): void {
		this.viewPresets = [...rows];
		this.renderPresetOptions();
	}

	setPropertyKeys(keys: readonly string[]): void {
		if (keys.length === this.propertyKeys.length && keys.every((key, index) => key === this.propertyKeys[index])) return;
		this.propertyKeys = [...keys];
		this.renderBody();
	}

	/** Keep the applied preset shown as selected (and thus deletable) across
	 *  the panel rebuild that follows applying one. */
	setSelectedPreset(index: number | null): void {
		this.selectedPresetIndex = index;
		this.renderPresetOptions();
	}

	private renderPresetOptions(): void {
		if (!this.presetSelect) return;
		this.presetSelect.empty();
		const hasSelection =
			this.selectedPresetIndex !== null &&
			this.selectedPresetIndex >= 0 &&
			this.selectedPresetIndex < this.viewPresets.length;
		const placeholder = this.presetSelect.createEl("option", {
			text: this.viewPresets.length > 0 ? t("presets.choose") : t("presets.empty"),
			value: "",
		});
		placeholder.selected = !hasSelection;
		this.viewPresets.forEach((preset, index) => {
			const option = this.presetSelect!.createEl("option", {
				text: preset.name,
				value: String(index),
			});
			if (hasSelection && index === this.selectedPresetIndex) option.selected = true;
		});
	}

	setOverlayCounts(counts: OverlayCounts): void {
		this.overlayCounts = counts;
		this.overlayCountEls.get("orphans")?.setText(String(counts.orphans));
		this.overlayCountEls.get("deadEnds")?.setText(String(counts.deadEnds));
		this.overlayCountEls.get("broken")?.setText(String(counts.broken));
	}

	/** Sections are accordions; everything except the first two starts collapsed.
	 *  Keyed by a language-independent id, so switching the app language does not
	 *  reset which sections are open. Static: the set survives panel rebuilds. */
	private static openSections = new Set<string>(["presets", "appearance"]);
	private get openSections(): Set<string> {
		return ControlPanel.openSections;
	}

	private section(id: string, title: string): HTMLElement {
		const section = this.body.createDiv({ cls: "graph-insight-panel-section" });
		const header = section.createDiv({ cls: "graph-insight-panel-section-title" });
		const chevron = header.createSpan({
			text: this.openSections.has(id) ? "▾" : "▸",
			cls: "graph-insight-panel-chevron",
		});
		header.createSpan({ text: title });
		const content = section.createDiv({ cls: "graph-insight-panel-section-body" });
		content.toggleClass("is-hidden", !this.openSections.has(id));
		header.addEventListener("click", () => {
			if (this.openSections.has(id)) this.openSections.delete(id);
			else this.openSections.add(id);
			const open = this.openSections.has(id);
			chevron.setText(open ? "▾" : "▸");
			content.toggleClass("is-hidden", !open);
			this.callbacks.onSectionToggle(id, open);
		});
		return content;
	}

	private channelSelect(
		parent: HTMLElement,
		label: string,
		current: string | null,
		options: Record<string, string>,
		onSelect: (value: string | null) => void,
		allowNone = true
	): void {
		const row = parent.createDiv({ cls: "graph-insight-panel-row" });
		row.createSpan({ cls: "graph-insight-panel-label", text: label });
		const select = row.createEl("select", { cls: "dropdown", attr: { "aria-label": label } });
		if (allowNone) {
			const none = select.createEl("option", { text: "—", value: NONE_VALUE });
			none.selected = current === null;
		}
		for (const [value, text] of Object.entries(options)) {
			const option = select.createEl("option", { text, value });
			option.selected = current === value;
		}
		select.addEventListener("change", () => {
			onSelect(select.value === NONE_VALUE ? null : select.value);
		});
	}

	destroy(): void {
		this.root.remove();
	}
}
