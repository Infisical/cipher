"use client";
import { cn } from "../lib/utils.js";
import { useControllableState } from "../lib/use-controllable-state.js";
import resizable_panels_module_default from "./resizable-panels.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/ui/resizable-panels.tsx
var KEYBOARD_STEP = 5;
function ResizablePanels({ direction = "horizontal", start, end, defaultSize = 50, size, onSizeChange, minSizes = [10, 10], separatorLabel = "Resize panels", className, style, ref, ...props }) {
	const [current, setCurrent] = useControllableState({
		value: size,
		defaultValue: defaultSize,
		onChange: onSizeChange
	});
	const [activePointer, setActivePointer] = React.useState(null);
	const panelsRef = React.useRef(null);
	const startId = React.useId();
	const min = minSizes[0];
	const max = 100 - minSizes[1];
	const horizontal = direction === "horizontal";
	const clamp = (next) => Math.min(max, Math.max(min, next));
	const effective = clamp(current);
	const resize = (next) => setCurrent(clamp(next));
	const value = Math.round(effective);
	const isRtl = () => !!panelsRef.current && getComputedStyle(panelsRef.current).direction === "rtl";
	const resizeFromPointer = (event) => {
		const bounds = panelsRef.current?.getBoundingClientRect();
		if (!bounds) return;
		const length = horizontal ? bounds.width : bounds.height;
		const offset = !horizontal ? event.clientY - bounds.top : isRtl() ? bounds.right - event.clientX : event.clientX - bounds.left;
		if (length > 0) resize(offset / length * 100);
	};
	return /* @__PURE__ */ jsx("div", {
		ref,
		"data-slot": "resizable-panels",
		"data-direction": direction,
		className: cn(resizable_panels_module_default.root, className),
		style: {
			...style,
			"--cipher-resizable-size": `${effective}%`
		},
		...props,
		children: /* @__PURE__ */ jsxs("div", {
			ref: panelsRef,
			className: resizable_panels_module_default.panels,
			"data-resizing": activePointer !== null || void 0,
			children: [
				/* @__PURE__ */ jsx("div", {
					id: startId,
					"data-slot": "resizable-panels-start",
					className: resizable_panels_module_default.start,
					children: start
				}),
				/* @__PURE__ */ jsx("div", {
					role: "separator",
					tabIndex: 0,
					"data-slot": "resizable-panels-separator",
					"aria-label": separatorLabel,
					"aria-controls": startId,
					"aria-orientation": horizontal ? "vertical" : "horizontal",
					"aria-valuemin": min,
					"aria-valuemax": max,
					"aria-valuenow": value,
					className: resizable_panels_module_default.separator,
					onPointerDown: (event) => {
						if (event.button !== 0 || activePointer !== null) return;
						event.preventDefault();
						event.currentTarget.setPointerCapture(event.pointerId);
						setActivePointer(event.pointerId);
					},
					onPointerMove: (event) => {
						if (event.pointerId === activePointer) resizeFromPointer(event);
					},
					onPointerUp: (event) => {
						if (event.pointerId !== activePointer) return;
						if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
						setActivePointer(null);
					},
					onPointerCancel: (event) => {
						if (event.pointerId === activePointer) setActivePointer(null);
					},
					onDoubleClick: () => resize(defaultSize),
					onKeyDown: (event) => {
						const grow = horizontal ? isRtl() ? "ArrowLeft" : "ArrowRight" : "ArrowDown";
						const next = {
							[horizontal ? isRtl() ? "ArrowRight" : "ArrowLeft" : "ArrowUp"]: effective - KEYBOARD_STEP,
							[grow]: effective + KEYBOARD_STEP,
							Home: min,
							End: max
						}[event.key];
						if (next === void 0) return;
						event.preventDefault();
						resize(next);
					}
				}),
				/* @__PURE__ */ jsx("div", {
					"data-slot": "resizable-panels-end",
					className: resizable_panels_module_default.end,
					children: end
				})
			]
		})
	});
}
ResizablePanels.displayName = "ResizablePanels";
export { ResizablePanels };

//# sourceMappingURL=resizable-panels.js.map