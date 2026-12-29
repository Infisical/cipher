"use client";
import { isDev } from "../lib/dev.js";
import { useInFrame } from "../lib/frame-context.js";
import { cn } from "../lib/utils.js";
import { Card, CardContent, CardLink } from "./card.js";
import { Icon } from "./icon.js";
import { Media } from "./item.js";
import { Skeleton } from "./skeleton.js";
import { StatusText } from "./text.js";
import stat_card_module_default from "./stat-card.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/ui/stat-card.tsx
var trendIcon = {
	up: "arrow-up",
	down: "arrow-down",
	flat: "minus"
};
var trendTone = {
	up: "ok",
	down: "bad",
	flat: "neutral"
};
var chartHeight = {
	sm: 92,
	md: 168
};
var fullNumber = new Intl.NumberFormat(void 0, { maximumFractionDigits: 20 });
var compactNumber = new Intl.NumberFormat(void 0, {
	notation: "compact",
	maximumFractionDigits: 1
});
/** The pixel height of the StatCard chart band the chart sits in, for chart components that fill it. */
var StatCardChartHeight = React.createContext(chartHeight.sm);
function StatCard({ label, value, format = "full", icon, tone, delta, trend = "flat", deltaTone, note, link, loading = false, error, action, chart, chartPlacement = "inset", chartSize = "sm", footer, footerPlacement, variant, className, ...props }) {
	const inFrame = useInFrame("StatCard");
	const id = React.useId();
	const labelId = `${id}-label`;
	const valueId = `${id}-value`;
	const failed = error !== void 0 && error !== null && error !== false;
	let shown = value;
	let full;
	if (typeof value === "number") {
		full = fullNumber.format(value);
		shown = format === "compact" ? compactNumber.format(value) : full;
	}
	const abbreviated = full !== void 0 && shown !== full;
	const body = /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: stat_card_module_default.head,
			children: [/* @__PURE__ */ jsx("span", {
				id: labelId,
				className: stat_card_module_default.label,
				children: link ? /* @__PURE__ */ jsx(CardLink, {
					link,
					"aria-describedby": valueId,
					children: label
				}) : label
			}), icon && /* @__PURE__ */ jsx(Media, {
				icon,
				size: "sm",
				tone,
				"aria-hidden": true
			})]
		}),
		loading ? /* @__PURE__ */ jsx(Skeleton, { className: stat_card_module_default.valueSkeleton }) : failed ? /* @__PURE__ */ jsx("div", {
			className: stat_card_module_default.error,
			children: /* @__PURE__ */ jsx(StatusText, {
				tone: "bad",
				icon: "alert",
				children: error
			})
		}) : /* @__PURE__ */ jsx("div", {
			id: valueId,
			"data-slot": "stat-card-value",
			className: stat_card_module_default.value,
			title: abbreviated ? full : void 0,
			children: abbreviated ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
				"aria-hidden": true,
				children: shown
			}), /* @__PURE__ */ jsx("span", {
				className: "sr-only",
				children: full
			})] }) : shown
		}),
		!loading && !failed && (delta !== void 0 || note !== void 0) && /* @__PURE__ */ jsxs("div", {
			className: stat_card_module_default.foot,
			children: [delta !== void 0 && /* @__PURE__ */ jsxs("span", {
				"data-slot": "stat-card-delta",
				"data-tone": deltaTone ?? trendTone[trend],
				className: stat_card_module_default.delta,
				children: [/* @__PURE__ */ jsx(Icon, {
					name: trendIcon[trend],
					"aria-hidden": true
				}), delta]
			}), note !== void 0 && /* @__PURE__ */ jsx("span", {
				className: stat_card_module_default.note,
				children: note
			})]
		}),
		!loading && !failed && action !== void 0 && /* @__PURE__ */ jsx("div", {
			className: stat_card_module_default.action,
			children: action
		}),
		!loading && !failed && chart !== void 0 && /* @__PURE__ */ jsx("div", {
			"data-slot": "stat-card-chart",
			"data-placement": chartPlacement,
			className: stat_card_module_default.chart,
			style: { height: chartHeight[chartSize] },
			children: /* @__PURE__ */ jsx(StatCardChartHeight, {
				value: chartHeight[chartSize],
				children: chart
			})
		})
	] });
	return /* @__PURE__ */ jsx(Card, {
		"data-slot": "stat-card",
		role: "group",
		"aria-labelledby": labelId,
		"aria-busy": loading || void 0,
		variant: variant ?? (inFrame ? "plain" : "framed"),
		footer,
		footerPlacement,
		className: cn(stat_card_module_default.statCard, className),
		...props,
		children: footer === void 0 ? /* @__PURE__ */ jsx(CardContent, {
			className: stat_card_module_default.body,
			children: body
		}) : /* @__PURE__ */ jsx("div", {
			className: stat_card_module_default.body,
			children: body
		})
	});
}
/** Sets two to six StatCards side by side in one frame. A container too narrow to give each its own column puts them two to a row, compact and without charts, and one to a row on the narrowest. */
function StatGroup({ className, children, ...props }) {
	const body = React.useRef(null);
	const warned = React.useRef(null);
	React.useEffect(() => {
		if (!isDev) return;
		const count = body.current?.childElementCount ?? 0;
		if (count === warned.current || count >= 2 && count <= 6) return;
		warned.current = count;
		console.warn(`StatGroup holds two to six StatCards; it has ${count}.`);
	});
	return /* @__PURE__ */ jsx(Card, {
		variant: "framed",
		"data-slot": "stat-group",
		className: cn(stat_card_module_default.group, className),
		...props,
		children: /* @__PURE__ */ jsx(CardContent, {
			ref: body,
			className: stat_card_module_default.groupBody,
			children
		})
	});
}
export { StatCard, StatCardChartHeight, StatGroup };

//# sourceMappingURL=stat-card.js.map