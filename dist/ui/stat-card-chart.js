"use client";
import { ChartContainer } from "./chart.js";
import { HalftoneFill } from "./halftone.js";
import { StatCardChartHeight } from "./stat-card.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { Area, AreaChart, YAxis } from "recharts";
// src/ui/stat-card-chart.tsx
var headroom = 12;
var footroom = 6;
var minFitSpan = .2;
var toneColors = {
	hue: {
		line: "var(--cipher-hue-icon, var(--chart-1))",
		fill: "var(--cipher-hue-fill, var(--chart-1))"
	},
	ok: {
		line: "var(--cipher-ok-icon)",
		fill: "var(--cipher-ok-icon)"
	},
	warn: {
		line: "var(--cipher-warn)",
		fill: "var(--cipher-warn)"
	},
	bad: {
		line: "var(--cipher-bad)",
		fill: "var(--cipher-bad)"
	},
	neutral: {
		line: "var(--cipher-muted)",
		fill: "var(--cipher-muted)"
	}
};
var number = new Intl.NumberFormat();
/** An area chart for a StatCard's chart slot. Its fill reaches the band's bottom edge, the line keeps 12px of headroom and stays 6px above the bottom, and it takes the band's height. Inside hueScope it draws in the product's hue. */
function StatCardChart({ data, label, curve = "linear", summary, tone = "hue", fill = "solid", domain = "zero" }) {
	const height = React.useContext(StatCardChartHeight);
	const points = data.map((value) => ({ value }));
	const high = Math.max(...data);
	const low = Math.min(...data);
	const fit = domain === "fit" && data.length > 0;
	const span = Math.max(high - low, Math.abs(high) * minFitSpan, 1);
	const centred = (high + low) / 2 - span / 2;
	const fitFloor = low >= 0 ? Math.max(0, centred) : centred;
	const max = fit ? fitFloor + span : Math.max(...data, 0);
	const min = fit ? fitFloor : Math.min(...data, 0);
	const plot = height - headroom;
	const floor = max === min ? min - 1 : min - (max - min) * footroom / (plot - footroom);
	const ceiling = max === min ? max + 1 : max;
	const colors = toneColors[tone];
	const chart = /* @__PURE__ */ jsx(ChartContainer, {
		config: { value: {
			label,
			color: colors.line
		} },
		height,
		role: "img",
		"aria-label": `${label}: ${summary ?? describe(data)}`,
		children: /* @__PURE__ */ jsxs(AreaChart, {
			data: points,
			margin: {
				top: headroom,
				right: 0,
				bottom: 0,
				left: 0
			},
			children: [/* @__PURE__ */ jsx(YAxis, {
				hide: true,
				type: "number",
				allowDataOverflow: true,
				domain: [floor, ceiling]
			}), /* @__PURE__ */ jsx(Area, {
				dataKey: "value",
				type: curve === "step" ? "stepAfter" : "linear",
				stroke: "var(--color-value)",
				strokeWidth: 1.6,
				fill: fill === "solid" ? colors.fill : "none",
				fillOpacity: fill === "solid" ? .14 : void 0,
				baseValue: floor,
				dot: false,
				activeDot: false,
				isAnimationActive: false
			})]
		})
	});
	if (fill !== "halftone" || data.length < 2) return chart;
	const y = (value) => headroom + (ceiling - value) / (ceiling - floor) * plot;
	const line = data.map((value, index) => index === 0 ? `M0 ${y(value)}` : curve === "step" ? `H${index}V${y(value)}` : `L${index} ${y(value)}`).join("");
	return /* @__PURE__ */ jsxs("div", {
		className: "relative",
		children: [/* @__PURE__ */ jsx(HalftoneFill, {
			className: "absolute inset-0",
			d: `${line}V${height}H0Z`,
			viewBox: `0 0 ${data.length - 1} ${height}`,
			tone
		}), chart]
	});
}
var describe = (data) => data.length === 0 ? "no data" : `${number.format(data[0])} to ${number.format(data[data.length - 1])}, low ${number.format(Math.min(...data))}, high ${number.format(Math.max(...data))}`;
export { StatCardChart };

//# sourceMappingURL=stat-card-chart.js.map