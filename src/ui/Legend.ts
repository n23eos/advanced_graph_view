/**
 * Legend chip in the bottom-right corner: gradient bar for numeric color
 * channels, category swatches for folder/tag coloring.
 */
import { categoryColor } from "../encoding/colorScales";
import { activePreset } from "../render/theme";
import { isCategoricalMetric, type MetricId } from "../encoding/metrics";
import { metricLabel } from "../encoding/metricLabels";
import { t } from "../i18n";

const MAX_LEGEND_CATEGORIES = 8;

function toHex(color: number): string {
	return `#${color.toString(16).padStart(6, "0")}`;
}

export interface LegendCallbacks {
	onCategoryHover?: (category: string | null) => void;
	onCategoryClick?: (category: string) => void;
}

export class Legend {
	private root: HTMLElement;
	private readonly ownerDocument: Document;
	private activeCategory: string | null = null;

	constructor(host: HTMLElement, private readonly callbacks: LegendCallbacks = {}) {
		this.ownerDocument = host.ownerDocument;
		this.root = host.createDiv({ cls: "graph-insight-legend" });
		this.root.hide();
		this.root.addEventListener("pointerleave", () => {
			if (this.activeCategory !== null) {
				this.activeCategory = null;
				this.callbacks.onCategoryHover?.(null);
			}
		});
	}

	update(colorMetric: MetricId | null, presetId: string, categories: string[] | null, overrides?: Readonly<Record<string, string>>): void {
		this.root.empty();
		this.activeCategory = null;
		if (!colorMetric) {
			this.root.hide();
			return;
		}
		this.root.show();

		if (isCategoricalMetric(colorMetric) && categories) {
			this.renderCategories(colorMetric, categories, presetId, overrides);
		} else {
			this.renderGradient(colorMetric, presetId);
		}
	}

	private renderGradient(metric: MetricId, presetId: string): void {
		const preset = activePreset(presetId, this.ownerDocument);
		this.root.createDiv({
			cls: "graph-insight-legend-title",
			text: metricLabel(metric),
		});
		const bar = this.root.createDiv({ cls: "graph-insight-legend-bar" });
		bar.style.background = `linear-gradient(to right, ${preset.stops.map(toHex).join(", ")})`;
		const range = this.root.createDiv({ cls: "graph-insight-legend-range" });
		range.createSpan({ text: t("legend.min") });
		range.createSpan({ text: t("legend.max") });
	}

	private renderCategories(metric: MetricId, categories: string[], presetId: string, overrides?: Readonly<Record<string, string>>): void {
		const palette = activePreset(presetId, this.ownerDocument).categories;
		this.root.createDiv({
			cls: "graph-insight-legend-title",
			text: metricLabel(metric),
		});

		const counts = new Map<string, number>();
		for (const category of categories) {
			if (!category) continue;
			counts.set(category, (counts.get(category) ?? 0) + 1);
		}
		const top = [...counts.entries()]
			.sort((a, b) => b[1] - a[1])
			.slice(0, MAX_LEGEND_CATEGORIES);

		const interactive = Boolean(this.callbacks.onCategoryClick || this.callbacks.onCategoryHover);
		for (const [category, count] of top) {
			const row = this.root.createEl(interactive ? "button" : "div", {
				cls: "graph-insight-legend-category",
				...(interactive ? { attr: { type: "button", title: t("legend.zoomHint"), "aria-label": `${category} - ${t("legend.zoomHint")}` } } : {}),
			});
			const swatch = row.createSpan({ cls: "graph-insight-legend-swatch" });
			swatch.style.background = overrides && Object.hasOwn(overrides, category)
				? overrides[category] : toHex(categoryColor(category, palette));
			row.createSpan({ cls: "graph-insight-legend-name", text: category });
			row.createSpan({ cls: "graph-insight-legend-count", text: String(count) });
			if (this.callbacks.onCategoryHover) {
				row.addEventListener("pointerenter", () => {
					this.activeCategory = category;
					this.callbacks.onCategoryHover?.(category);
				});
			}
			if (this.callbacks.onCategoryClick) {
				row.addEventListener("click", () => this.callbacks.onCategoryClick?.(category));
			}
		}
		const rest = counts.size - top.length;
		if (rest > 0) {
			this.root.createDiv({ cls: "graph-insight-legend-more", text: t("legend.more", { count: rest }) });
		}
	}

	destroy(): void {
		this.root.remove();
	}
}
