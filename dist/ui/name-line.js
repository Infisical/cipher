"use client";
import { cn, titleIfClamped } from "../lib/utils.js";
import { Icon } from "./icon.js";
import name_line_module_default from "./name-line.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/ui/name-line.tsx
/** One line of media, name, badges and trailing content. Under pressure the badges give way first (use Badge collapse), then the name truncates to 12ch, or its full width when shorter, then each badge that no longer fits hides whole, and only then does the name shrink further; the trailing content always stays whole. The full name shows on hover, or title when given, such as an unabbreviated value. A RowLink or RowButton name with badges shows its hover glyph after the badges. */
function NameLine({ media, badges, trailing, children, className, ref, ...props }) {
	const nameRef = React.useRef(null);
	const mainRef = React.useRef(null);
	const badgesRef = React.useRef(null);
	const glyphRef = React.useRef(null);
	const hasBadges = Boolean(badges);
	const [glyph, setGlyph] = React.useState();
	React.useLayoutEffect(() => {
		const name = nameRef.current;
		if (!hasBadges || !name) return setGlyph(void 0);
		const detect = () => {
			const own = name.querySelector("[data-row-link]:not([data-disabled]) > :is([data-row-link-chevron], [data-row-button-glyph]), [data-row-button] > [data-row-button-glyph]");
			setGlyph(own ? own.hasAttribute("data-row-button-glyph") ? "expand" : "chev-right" : void 0);
		};
		detect();
		const mutation = new MutationObserver(detect);
		mutation.observe(name, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ["data-disabled"]
		});
		return () => mutation.disconnect();
	}, [hasBadges]);
	React.useLayoutEffect(() => {
		const main = mainRef.current;
		const group = badgesRef.current;
		const name = nameRef.current;
		if (!main || !group || !name) return;
		const fit = () => {
			const edge = main.getBoundingClientRect();
			const reserve = glyphRef.current ? glyphRef.current.getBoundingClientRect().width + parseFloat(getComputedStyle(main).columnGap) : 0;
			for (const badge of Array.from(group.children)) {
				const box = badge.getBoundingClientRect();
				badge.toggleAttribute("data-clipped", box.right > edge.right - reserve + .5 || box.left < edge.left - .5);
			}
		};
		fit();
		const resize = new ResizeObserver(fit);
		resize.observe(main);
		resize.observe(name);
		const mutation = new MutationObserver(fit);
		mutation.observe(main, {
			subtree: true,
			childList: true,
			characterData: true
		});
		return () => {
			resize.disconnect();
			mutation.disconnect();
		};
	}, [hasBadges, glyph]);
	return /* @__PURE__ */ jsxs("div", {
		ref,
		"data-slot": "name-line",
		"data-glyph": glyph ? "" : void 0,
		className: cn(name_line_module_default.line, className),
		...props,
		children: [
			media && /* @__PURE__ */ jsx("span", {
				"data-slot": "name-line-media",
				className: name_line_module_default.media,
				children: media
			}),
			/* @__PURE__ */ jsxs("span", {
				ref: mainRef,
				"data-slot": "name-line-main",
				className: name_line_module_default.main,
				children: [
					/* @__PURE__ */ jsx("span", {
						"data-slot": "name-line-name",
						ref: nameRef,
						className: name_line_module_default.name,
						onPointerEnter: props.title === void 0 ? (event) => {
							const name = event.currentTarget;
							if (!(name.querySelector("[data-row-link], [data-row-button]") && name.closest("[data-stretched-link]"))) titleIfClamped(name);
						} : void 0,
						children
					}),
					badges && /* @__PURE__ */ jsx("span", {
						ref: badgesRef,
						"data-slot": "name-line-badges",
						className: name_line_module_default.badges,
						children: badges
					}),
					glyph && /* @__PURE__ */ jsx(Icon, {
						ref: glyphRef,
						name: glyph,
						"aria-hidden": true,
						"data-slot": "name-line-glyph",
						className: name_line_module_default.glyph
					})
				]
			}),
			trailing && /* @__PURE__ */ jsx("span", {
				"data-slot": "name-line-trailing",
				className: name_line_module_default.trailing,
				children: trailing
			})
		]
	});
}
NameLine.displayName = "NameLine";
export { NameLine };

//# sourceMappingURL=name-line.js.map