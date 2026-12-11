"use client";
import { assignRef } from "../lib/descendant-flags.js";
import { useCollisionBoundary } from "../scope.js";
import * as React from "react";
// src/ui/menu-sub-placement.ts
var availableWidth = "--radix-popper-available-width";
/**
* Radix opens a submenu beside its trigger and only flips sides, so where neither side has room it
* keeps the preferred one and runs off the edge. This measures the panel as it opens and on resize and,
* only then, offsets it to sit below its trigger, over the parent menu and inside the boundary. Left arrow and
* Escape still close it back to the trigger.
*/
function useSubPlacement(forwardedRef, { sideOffset, alignOffset, collisionPadding }) {
	const boundary = useCollisionBoundary();
	const [stacked, setStacked] = React.useState(null);
	const padLeft = typeof collisionPadding === "number" ? collisionPadding : collisionPadding.left ?? 0;
	const padRight = typeof collisionPadding === "number" ? collisionPadding : collisionPadding.right ?? 0;
	return {
		ref: React.useCallback((element) => {
			if (!element) return;
			const detach = typeof forwardedRef === "function" ? forwardedRef(element) : assignRef(forwardedRef, element);
			const measure = () => {
				const labelledBy = element.getAttribute("aria-labelledby");
				const trigger = labelledBy ? element.ownerDocument.getElementById(labelledBy) : null;
				if (!trigger) return;
				const view = element.ownerDocument.documentElement;
				const box = boundary?.getBoundingClientRect();
				const left = Math.max(0, box?.left ?? 0) + padLeft;
				const right = Math.min(view.clientWidth, box?.right ?? view.clientWidth) - padRight;
				const anchor = trigger.getBoundingClientRect();
				const wrapper = element.parentElement;
				const available = wrapper?.style.getPropertyValue(availableWidth) ?? "";
				if (available) wrapper?.style.removeProperty(availableWidth);
				const width = element.offsetWidth;
				if (available) wrapper?.style.setProperty(availableWidth, available);
				if (width <= Math.max(right - anchor.right, anchor.left - left) - sideOffset) {
					setStacked(null);
					return;
				}
				const x = Math.max(left, Math.min(anchor.left, right - width));
				setStacked({
					sideOffset: element.dir === "rtl" ? anchor.left - x - width : x - anchor.right,
					alignOffset: anchor.height + 4
				});
			};
			measure();
			let frame = 0;
			const remeasure = () => {
				cancelAnimationFrame(frame);
				frame = requestAnimationFrame(measure);
			};
			const view = element.ownerDocument.defaultView;
			view?.addEventListener("resize", remeasure);
			return () => {
				view?.removeEventListener("resize", remeasure);
				cancelAnimationFrame(frame);
				setStacked(null);
				if (typeof detach === "function") detach();
				else assignRef(forwardedRef, null);
			};
		}, [
			forwardedRef,
			boundary,
			padLeft,
			padRight,
			sideOffset
		]),
		sideOffset: stacked?.sideOffset ?? sideOffset,
		alignOffset: stacked?.alignOffset ?? alignOffset
	};
}
export { useSubPlacement };

//# sourceMappingURL=menu-sub-placement.js.map