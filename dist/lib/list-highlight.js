import { hueScope } from "./hue.js";
import { fade, snap, spring } from "./motion.js";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/lib/list-highlight.tsx
var LIST_HIGHLIGHT_ITEM = "[role=\"menuitem\"], [role=\"menuitemcheckbox\"], [role=\"menuitemradio\"], [role=\"option\"], [cmdk-item], [data-sidebar-target], [data-list-item]";
var ACTIVE = "[data-highlighted], [cmdk-item][data-selected=\"true\"], [role=\"option\"][data-active]";
var SHOWN_ACTIVE = `[data-highlight-default]:is(${ACTIVE}), [data-list-item]:focus-visible`;
var CURRENT = "[data-current], [aria-current=\"page\"], [role=\"option\"][data-state=\"checked\"], [role=\"menuitemradio\"][aria-checked=\"true\"]";
var HOLDS = "[data-holds-current]";
var KEEP_CURRENT = "[data-list-highlight-current=\"keep\"]";
var EXPANDED = "[aria-haspopup]:is([aria-expanded=\"true\"], [data-state=\"open\"])";
var DANGER = "[data-danger], [data-variant=\"destructive\"]";
var KEYS = [
	"ArrowDown",
	"ArrowUp",
	"Home",
	"End",
	"PageUp",
	"PageDown"
];
var SETTLE_MS = 120;
var TIP_DELAY_MS = 200;
var TIP_SKIP_MS = 300;
var TIPLESS = "[data-disabled-reason], [data-cipher-tooltip], [data-has-tooltip]";
/** The innermost single-line label in a row that is cut off with an ellipsis. */
var truncatedLabel = (row) => {
	const cut = [row, ...row.querySelectorAll("*")].filter((node) => node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).textOverflow === "ellipsis");
	return cut.find((node) => !cut.some((other) => other !== node && node.contains(other))) ?? null;
};
var hidden = {
	x: 0,
	y: 0,
	width: 0,
	height: 0,
	radius: "0px",
	danger: false,
	hue: void 0,
	target: -1,
	visible: false,
	placed: false,
	jump: true,
	first: true
};
var blocked = (element) => element.hasAttribute("disabled") || element.getAttribute("aria-disabled") === "true" || element.hasAttribute("data-disabled") && element.getAttribute("data-disabled") !== "false";
/** Offsets inside the list, through offsetParent, so open animations (scale, translate) never skew them. */
var offsetIn = (element, list) => {
	let x = 0;
	let y = 0;
	let node = element;
	while (node && node !== list) {
		x += node.offsetLeft;
		y += node.offsetTop;
		const parent = node.offsetParent;
		if (parent && parent !== list && list.contains(parent)) {
			x += parent.clientLeft - parent.scrollLeft;
			y += parent.clientTop - parent.scrollTop;
		}
		node = parent && list.contains(parent) ? parent : null;
	}
	return {
		x,
		y
	};
};
/**
* Two translucent thumbs per list. The hover thumb follows the pointer and the keyboard's active
* row and stays on the last row while the pointer is anywhere in the list. A row whose popover,
* flyout or submenu is open (aria-haspopup with aria-expanded="true" or data-state="open"; a
* wrapping Tooltip overwrites data-state, so aria-expanded is the reliable signal) pins the hover
* thumb until it closes, even after the pointer leaves for the popover. The selection thumb
* rests on the current row and shows only while the hover thumb is hidden, unless the list sits
* inside data-list-highlight-current="keep": then the selection thumb stays on the current row and
* the hover thumb never covers it, so the current row looks the same whatever the pointer does.
* Arrow keys in a field outside the list that names it with aria-controls move the hover thumb
* too. A row marked data-highlight-default shows the hover thumb while it is the active row,
* before any key or pointer moves it, so a lone Create row reads as what Enter does. A plain button marked
* data-list-item is a row too, highlighted while it has keyboard focus. Render it as the list's
* last child; it measures its parent. While the hovered or keyboard-active row's label is cut off
* with an ellipsis, tip renders its full text in a pass-through tooltip anchored to that label. A
* row with data-highlight-hue (degrees) gives the hover thumb that hue's scope while it rests
* there, so a list can tint one row's hover in its own hue; data-highlight-scope does the same for
* the selection thumb, so a current row can keep a scope other than the list's.
*/
function ListHighlight({ tip: Tip }) {
	const self = React.useRef(null);
	const reduced = useReducedMotion();
	const [hover, setHover] = React.useState(hidden);
	const [selection, setSelection] = React.useState(hidden);
	const [tip, setTip] = React.useState(null);
	const tips = React.useRef(Boolean(Tip));
	React.useLayoutEffect(() => {
		tips.current = Boolean(Tip);
	});
	React.useLayoutEffect(() => {
		const list = self.current?.parentElement;
		if (!list) return void 0;
		list.setAttribute("data-list-highlight", "");
		if (getComputedStyle(list).position === "static") list.style.position = "relative";
		const zone = list.closest("[data-radix-popper-content-wrapper]")?.firstElementChild ?? list;
		let hovered = null;
		let keyboard = false;
		let inside = false;
		let yielded = false;
		let frame = 0;
		let settle = 0;
		let tipTimer = 0;
		let tipClosedAt = 0;
		let wantedTip = null;
		let wantedText = null;
		let shownTip = null;
		const showTip = (label) => {
			if (shownTip && !label) tipClosedAt = performance.now();
			shownTip = label;
			setTip(label && { anchor: label });
		};
		const offerTip = (label) => {
			const text = label?.textContent ?? null;
			if (label === wantedTip && text === wantedText) return;
			wantedTip = label;
			wantedText = text;
			window.clearTimeout(tipTimer);
			if (!label || shownTip || performance.now() - tipClosedAt < TIP_SKIP_MS) showTip(label);
			else tipTimer = window.setTimeout(() => showTip(label), TIP_DELAY_MS);
		};
		const placed = /* @__PURE__ */ new Map();
		const own = (element) => element instanceof HTMLElement && element.closest("[data-list-highlight]") === list ? element : null;
		const shut = (element) => {
			const blocker = element.closest("[inert], [hidden]");
			return Boolean(blocker && list.contains(blocker));
		};
		const items = () => [...list.querySelectorAll(LIST_HIGHLIGHT_ITEM)].map(own).filter(Boolean).filter((item) => !shut(item));
		const measureOne = (kind, target, all, set, sync) => {
			if (!target || !target.isConnected) {
				placed.delete(kind);
				set((current) => current.visible ? {
					...current,
					visible: false,
					jump: false
				} : current);
				return;
			}
			const { x, y } = offsetIn(target, list);
			const width = target.offsetWidth;
			const height = target.offsetHeight;
			const radius = getComputedStyle(target).borderRadius;
			const danger = target.matches(DANGER);
			const hueAttribute = target.getAttribute(kind === "hover" ? "data-highlight-hue" : "data-highlight-scope");
			const hue = hueAttribute === null ? void 0 : Number(hueAttribute);
			const index = all.indexOf(target);
			const last = placed.get(kind);
			const node = self.current?.querySelector(`[data-thumb="${kind}"]`);
			placed.set(kind, {
				target,
				index,
				danger,
				hue
			});
			if (!sync && node && last?.target === target && last.index === index && last.danger === danger && last.hue === hue) {
				Object.assign(node.style, {
					left: `${x}px`,
					top: `${y}px`,
					width: `${width}px`,
					height: `${height}px`,
					borderRadius: radius
				});
				window.clearTimeout(settle);
				settle = window.setTimeout(() => measure(true), SETTLE_MS);
				return;
			}
			set((current) => current.visible && !current.first && current.x === x && current.y === y && current.width === width && current.height === height && current.radius === radius && current.danger === danger && current.hue === hue && current.target === index ? current : {
				x,
				y,
				width,
				height,
				radius,
				danger,
				hue,
				target: index,
				visible: true,
				placed: true,
				jump: !current.placed || !current.visible,
				first: !current.placed
			});
		};
		const measure = (sync = false) => {
			cancelAnimationFrame(frame);
			frame = 0;
			const all = items();
			const first = (selector) => all.find((item) => item.matches(selector)) ?? null;
			const current = first(CURRENT) ?? first(HOLDS);
			const expanded = first(EXPANDED);
			let hoverTarget = expanded && !blocked(expanded) ? expanded : null;
			if (!hoverTarget && keyboard) hoverTarget = first(ACTIVE) ?? current;
			else if (!hoverTarget && inside && hovered?.isConnected && !shut(hovered)) hoverTarget = hovered;
			if (!yielded) hoverTarget ??= first(SHOWN_ACTIVE);
			const keep = Boolean(list.closest(KEEP_CURRENT));
			if (keep && hoverTarget === current) hoverTarget = null;
			const tipRow = tips.current && hoverTarget && hoverTarget !== expanded && (keyboard || hoverTarget === hovered || hoverTarget.matches("[data-list-item]:focus-visible")) && !blocked(hoverTarget) && !hoverTarget.matches(TIPLESS) ? hoverTarget : null;
			offerTip(tipRow && truncatedLabel(tipRow));
			measureOne("hover", hoverTarget, all, setHover, sync);
			measureOne("selection", hoverTarget && !keep ? null : current, all, setSelection, sync);
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(() => measure());
		};
		const over = (event) => {
			if (event.pointerType === "touch") return;
			inside = true;
			const candidate = event.target instanceof Element ? event.target.closest(LIST_HIGHLIGHT_ITEM) : null;
			const item = own(candidate);
			if (item && !blocked(item)) {
				hovered = item;
				keyboard = false;
				yielded = false;
			} else if (candidate && !item) {
				hovered = null;
				keyboard = false;
			}
			schedule();
		};
		const leave = () => {
			inside = false;
			hovered = null;
			if (!list.contains(document.activeElement)) keyboard = false;
			schedule();
		};
		const controls = (target) => Boolean(list.id) && target instanceof Element && target.getAttribute("aria-controls") === list.id;
		const key = (event) => {
			if (yielded || !KEYS.includes(event.key)) return;
			if (!list.contains(document.activeElement) && !list.contains(event.target) && !list.closest(":focus-within") && !controls(event.target)) return;
			keyboard = true;
			schedule();
		};
		const focusIn = (event) => {
			const candidate = event.target instanceof Element ? event.target.closest(LIST_HIGHLIGHT_ITEM) : null;
			yielded = Boolean(candidate && !own(candidate));
			if (yielded) keyboard = false;
			if (yielded || candidate?.matches("[data-list-item]:focus-visible")) hovered = null;
			schedule();
		};
		const focusOut = (event) => {
			if (event.relatedTarget instanceof Node && list.contains(event.relatedTarget)) return;
			keyboard = false;
			schedule();
		};
		zone.addEventListener("pointerover", over);
		zone.addEventListener("pointerleave", leave);
		zone.addEventListener("focusin", focusIn);
		list.addEventListener("focusout", focusOut);
		list.addEventListener("animationend", schedule);
		list.addEventListener("transitionend", schedule);
		document.addEventListener("keydown", key, true);
		const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure());
		const sized = () => [
			list,
			...items(),
			...list.querySelectorAll("[data-slot=\"animated-collapse\"]")
		];
		sized().forEach((item) => resize?.observe(item));
		const mutations = new MutationObserver((records) => {
			if (resize && records.some((record) => record.type === "childList")) {
				resize.disconnect();
				sized().forEach((item) => resize.observe(item));
			}
			schedule();
		});
		mutations.observe(list, {
			subtree: true,
			childList: true,
			characterData: true,
			attributes: true,
			attributeFilter: [
				"data-highlighted",
				"data-selected",
				"data-active",
				"data-current",
				"aria-current",
				"data-holds-current",
				"data-highlight-hue",
				"data-highlight-scope",
				"data-state",
				"aria-expanded",
				"aria-checked"
			]
		});
		measure();
		return () => {
			cancelAnimationFrame(frame);
			window.clearTimeout(settle);
			window.clearTimeout(tipTimer);
			zone.removeEventListener("pointerover", over);
			zone.removeEventListener("pointerleave", leave);
			zone.removeEventListener("focusin", focusIn);
			list.removeEventListener("focusout", focusOut);
			list.removeEventListener("animationend", schedule);
			list.removeEventListener("transitionend", schedule);
			document.removeEventListener("keydown", key, true);
			resize?.disconnect();
			mutations.disconnect();
			list.removeAttribute("data-list-highlight");
		};
	}, []);
	const thumb = (state, kind) => {
		const scope = state.hue === void 0 ? void 0 : hueScope(state.hue);
		return /* @__PURE__ */ jsx(motion.span, {
			"aria-hidden": true,
			"data-slot": "list-highlight",
			"data-thumb": kind,
			"data-visible": state.visible || void 0,
			"data-target": state.target,
			"data-danger": state.danger || void 0,
			"data-hue": scope?.["data-hue"],
			initial: false,
			layout: true,
			layoutDependency: `${state.x},${state.y},${state.width},${state.height}`,
			style: {
				...scope?.style,
				left: state.x,
				top: state.y,
				width: state.width,
				height: state.height,
				borderRadius: state.radius
			},
			animate: { opacity: state.visible ? 1 : 0 },
			transition: {
				layout: state.jump || reduced ? snap : spring.moderate,
				opacity: reduced || state.first ? snap : fade.enter
			}
		});
	};
	return /* @__PURE__ */ jsxs("span", {
		ref: self,
		"data-slot": "list-highlight-layer",
		style: { display: "contents" },
		children: [
			thumb(selection, "selection"),
			thumb(hover, "hover"),
			tip && Tip && /* @__PURE__ */ jsx(Tip, { anchor: tip.anchor })
		]
	});
}
export { LIST_HIGHLIGHT_ITEM, ListHighlight };

//# sourceMappingURL=list-highlight.js.map