"use client";
import { cn } from "../lib/utils.js";
import { Button } from "./button.js";
import data_module_default from "./data.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/ui/column-window.tsx
var SWIPE_DISTANCE = 48;
var atWidth = (value, width) => typeof value === "function" ? value(width) : value;
/**
* Pages a table's unpinned columns as a block when they don't all fit, so pinned names and actions keep
* their width instead of the table scrolling sideways. Pass the result to Table or DataTable as columnWindow
* and to a ColumnPager in a band above the table. With every column in view it changes nothing.
*/
function useColumnWindow({ total, columnMinWidth, reserve }) {
	const [container, setContainer] = React.useState(null);
	const [width, setWidth] = React.useState(null);
	const [overflowing, setOverflowing] = React.useState(false);
	const [suspended, suspend] = React.useState(false);
	const [requestedStart, setStart] = React.useState(0);
	React.useLayoutEffect(() => {
		if (!container) return void 0;
		const measure = () => {
			setWidth(container.clientWidth);
			const scrolls = ["auto", "scroll"].includes(getComputedStyle(container).overflowX);
			setOverflowing(scrolls && container.scrollWidth > container.clientWidth + 1);
		};
		measure();
		const observer = new ResizeObserver(measure);
		const observeContent = () => [...Array.from(container.children), ...container.querySelectorAll("table")].forEach((element) => observer.observe(element));
		observer.observe(container);
		observeContent();
		const children = new MutationObserver(() => {
			observeContent();
			measure();
		});
		children.observe(container, {
			childList: true,
			subtree: true
		});
		return () => {
			observer.disconnect();
			children.disconnect();
		};
	}, [container]);
	const fits = width === null ? total : Math.floor((width - atWidth(reserve, width)) / atWidth(columnMinWidth, width));
	const size = suspended ? total : Math.max(1, Math.min(total, fits));
	const paged = size < total;
	const start = paged ? Math.min(Math.max(requestedStart, 0), total - size) : 0;
	const canPrevious = start > 0;
	const canNext = start + size < total;
	const previous = React.useCallback(() => setStart(Math.max(start - size, 0)), [start, size]);
	const next = React.useCallback(() => setStart(Math.min(start + size, total - size)), [
		start,
		size,
		total
	]);
	React.useEffect(() => {
		if (!container || !paged || overflowing) return void 0;
		let origin = null;
		const down = (event) => {
			const owner = event.target?.closest("[data-column-window]");
			origin = event.pointerType === "mouse" || owner !== container ? null : {
				x: event.clientX,
				y: event.clientY,
				id: event.pointerId
			};
		};
		const up = (event) => {
			if (!origin || origin.id !== event.pointerId) return;
			const dx = event.clientX - origin.x;
			const dy = event.clientY - origin.y;
			origin = null;
			if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
			if (getComputedStyle(container).direction === "rtl" ? dx > 0 : dx < 0) next();
			else previous();
		};
		const cancel = () => {
			origin = null;
		};
		container.addEventListener("pointerdown", down);
		container.addEventListener("pointerup", up);
		container.addEventListener("pointercancel", cancel);
		return () => {
			container.removeEventListener("pointerdown", down);
			container.removeEventListener("pointerup", up);
			container.removeEventListener("pointercancel", cancel);
		};
	}, [
		container,
		paged,
		overflowing,
		next,
		previous
	]);
	const slice = React.useCallback((items) => paged ? items.slice(start, start + size) : [...items], [
		paged,
		start,
		size
	]);
	return React.useMemo(() => ({
		start,
		size,
		total,
		width,
		paged,
		overflowing,
		canPrevious,
		canNext,
		previous,
		next,
		slice,
		containerRef: setContainer,
		suspend
	}), [
		start,
		size,
		total,
		width,
		paged,
		overflowing,
		canPrevious,
		canNext,
		previous,
		next,
		slice
	]);
}
/** Attributes for the container a column window measures: the pinned columns' edge fades read them. */
var columnWindowAttributes = (columnWindow) => columnWindow?.paged ? {
	"data-column-window": "",
	"data-window-scroll": columnWindow.overflowing || void 0,
	"data-window-before": columnWindow.canPrevious || void 0,
	"data-window-after": columnWindow.canNext || void 0
} : {};
/**
* The columns in view, such as "Environments 1–3 of 9", with previous and next buttons, for a band above a
* table that pages its columns with useColumnWindow. Renders nothing while every column fits.
*/
function ColumnPager({ columnWindow, label = "Columns", shortLabel, className }) {
	if (!columnWindow.paged) return null;
	const { start, size, total } = columnWindow;
	const position = size === 1 ? `${shortLabel ?? label} ${start + 1} of ${total}` : `${label} ${start + 1}–${start + size} of ${total}`;
	const noun = label.toLowerCase();
	return /* @__PURE__ */ jsxs("div", {
		"data-slot": "column-pager",
		className: cn(data_module_default.columnPager, className),
		children: [
			/* @__PURE__ */ jsx("span", {
				className: data_module_default.columnPagerPosition,
				"aria-live": "polite",
				children: position
			}),
			/* @__PURE__ */ jsx(Button, {
				variant: "ghost",
				size: "icon-xs",
				icon: "chev-left",
				iconOnly: true,
				disabledReason: columnWindow.canPrevious ? void 0 : "Already at the start",
				onClick: columnWindow.previous,
				children: `Previous ${noun}`
			}),
			/* @__PURE__ */ jsx(Button, {
				variant: "ghost",
				size: "icon-xs",
				icon: "chev-right",
				iconOnly: true,
				disabledReason: columnWindow.canNext ? void 0 : "Already at the end",
				onClick: columnWindow.next,
				children: `Next ${noun}`
			})
		]
	});
}
export { ColumnPager, columnWindowAttributes, useColumnWindow };

//# sourceMappingURL=column-window.js.map