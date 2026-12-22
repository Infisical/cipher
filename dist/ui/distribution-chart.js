"use client";
import { cn } from "../lib/utils.js";
import { ChartContainer, chartSeries } from "./chart.js";
import { RowLink } from "./row-link.js";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "./table.js";
import distribution_chart_module_default from "./distribution-chart.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { Cell, Pie, PieChart } from "recharts";
// src/ui/distribution-chart.tsx
var SIZE = 128;
var fullNumber = new Intl.NumberFormat();
var compactNumber = new Intl.NumberFormat(void 0, {
	notation: "compact",
	maximumFractionDigits: 1
});
var defaultFormat = (value) => (value >= 1e6 ? compactNumber : fullNumber).format(value);
function Count({ value, format }) {
	const text = format(value);
	const exact = fullNumber.format(value);
	return /* @__PURE__ */ jsx(TableCell, {
		className: distribution_chart_module_default.number,
		title: text === exact ? void 0 : exact,
		children: text
	});
}
var percent = (value, total) => {
	if (value <= 0 || total <= 0) return "0%";
	const share = value / total * 100;
	if (share < 1) return "<1%";
	if (share > 99 && value < total) return ">99%";
	return `${Math.round(share)}%`;
};
function DistributionChart({ items, label, format = defaultFormat, max = chartSeries.length, otherLabel = "Other", showTotal = true, empty = "No data", className, ...props }) {
	const patternId = `${React.useId()}-other`;
	const plotted = items.filter((item) => Number.isFinite(item.value) && item.value > 0);
	const total = plotted.reduce((sum, item) => sum + item.value, 0);
	const limit = Math.max(2, Math.floor(max));
	const folded = plotted.length > limit ? new Set([...plotted].sort((a, b) => b.value - a.value).slice(limit - 1).map((item) => item.id)) : /* @__PURE__ */ new Set();
	const shown = plotted.filter((item) => !folded.has(item.id));
	const rest = plotted.filter((item) => folded.has(item.id));
	const rows = [...shown.map((item, index) => ({
		...item,
		key: `item:${item.id}`,
		other: false,
		color: item.color ?? chartSeries[index % chartSeries.length]
	})), ...rest.length ? [{
		id: "other",
		key: "other",
		other: true,
		label: `${otherLabel} (${rest.length})`,
		value: rest.reduce((sum, item) => sum + item.value, 0),
		color: `url(#${patternId})`,
		link: void 0
	}] : []];
	const isEmpty = total === 0;
	return /* @__PURE__ */ jsx("div", {
		"data-slot": "distribution-chart",
		className: cn(distribution_chart_module_default.root, className),
		...props,
		children: /* @__PURE__ */ jsxs("div", {
			className: distribution_chart_module_default.layout,
			"data-empty": isEmpty || void 0,
			children: [/* @__PURE__ */ jsx(ChartContainer, {
				config: {},
				"aria-hidden": "true",
				className: distribution_chart_module_default.donut,
				height: SIZE,
				aspect: 1,
				style: { width: SIZE },
				initialDimension: {
					width: SIZE,
					height: SIZE
				},
				children: /* @__PURE__ */ jsxs(PieChart, {
					accessibilityLayer: false,
					children: [/* @__PURE__ */ jsx("defs", { children: /* @__PURE__ */ jsxs("pattern", {
						id: patternId,
						width: "4",
						height: "4",
						patternUnits: "userSpaceOnUse",
						patternTransform: "rotate(45)",
						children: [/* @__PURE__ */ jsx("rect", {
							width: "4",
							height: "4",
							fill: "var(--cipher-tint)"
						}), /* @__PURE__ */ jsx("rect", {
							width: "2",
							height: "4",
							fill: "var(--cipher-faint)"
						})]
					}) }), /* @__PURE__ */ jsx(Pie, {
						data: isEmpty ? [{
							id: "empty",
							value: 1
						}] : rows,
						dataKey: "value",
						nameKey: "id",
						innerRadius: SIZE / 2 - 24,
						outerRadius: SIZE / 2,
						paddingAngle: rows.length > 1 ? 2 : 0,
						minAngle: 3,
						startAngle: 90,
						endAngle: -270,
						stroke: "none",
						isAnimationActive: false,
						children: isEmpty ? /* @__PURE__ */ jsx(Cell, { fill: "var(--cipher-line-soft)" }) : rows.map((row) => /* @__PURE__ */ jsx(Cell, { fill: row.color }, row.key))
					})]
				})
			}), isEmpty ? /* @__PURE__ */ jsx("p", {
				className: distribution_chart_module_default.empty,
				children: empty
			}) : /* @__PURE__ */ jsxs(Table, {
				"aria-label": label,
				className: distribution_chart_module_default.table,
				children: [
					/* @__PURE__ */ jsx(TableHeader, { children: /* @__PURE__ */ jsxs(TableRow, { children: [
						/* @__PURE__ */ jsx(TableHead, {
							className: distribution_chart_module_default.labelCell,
							children: label
						}),
						/* @__PURE__ */ jsx(TableHead, {
							className: distribution_chart_module_default.number,
							children: "Share"
						}),
						/* @__PURE__ */ jsx(TableHead, {
							className: distribution_chart_module_default.number,
							children: "Count"
						})
					] }) }),
					/* @__PURE__ */ jsx(TableBody, { children: rows.map((row) => /* @__PURE__ */ jsxs(TableRow, { children: [
						/* @__PURE__ */ jsx(TableCell, {
							className: distribution_chart_module_default.labelCell,
							children: /* @__PURE__ */ jsxs("span", {
								className: distribution_chart_module_default.name,
								children: [/* @__PURE__ */ jsx("span", {
									"aria-hidden": "true",
									className: distribution_chart_module_default.swatch,
									"data-other": row.other || void 0,
									style: row.other ? void 0 : { background: row.color }
								}), row.link ? /* @__PURE__ */ jsx(RowLink, {
									link: row.link,
									chevron: false,
									title: row.label,
									children: row.label
								}) : /* @__PURE__ */ jsx("span", {
									className: distribution_chart_module_default.text,
									title: row.other ? rest.map((item) => item.label).join(", ") : row.label,
									children: row.label
								})]
							})
						}),
						/* @__PURE__ */ jsx(TableCell, {
							className: distribution_chart_module_default.number,
							children: percent(row.value, total)
						}),
						/* @__PURE__ */ jsx(Count, {
							value: row.value,
							format
						})
					] }, row.key)) }),
					showTotal && /* @__PURE__ */ jsx(TableFooter, { children: /* @__PURE__ */ jsxs(TableRow, { children: [
						/* @__PURE__ */ jsx(TableCell, {
							className: distribution_chart_module_default.labelCell,
							children: "Total"
						}),
						/* @__PURE__ */ jsx(TableCell, {}),
						/* @__PURE__ */ jsx(Count, {
							value: total,
							format
						})
					] }) })
				]
			})]
		})
	});
}
DistributionChart.displayName = "DistributionChart";
export { DistributionChart };

//# sourceMappingURL=distribution-chart.js.map