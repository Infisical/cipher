"use client";
import { cn, titleIfClamped } from "../lib/utils.js";
import name_line_module_default from "./name-line.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/ui/name-line.tsx
/** One line of media, name, badges and trailing content. Under pressure the badges give way first (use Badge collapse), then the name truncates to 12ch, or its full width when shorter, then each badge that no longer fits hides whole, and only then does the name shrink further; the trailing content always stays whole. The full name shows on hover, or title when given, such as an unabbreviated value. */
function NameLine({ media, badges, trailing, children, className, ref, ...props }) {
	const nameRef = React.useRef(null);
	const mainRef = React.useRef(null);
	const badgesRef = React.useRef(null);
	const hasBadges = Boolean(badges);
	React.useLayoutEffect(() => {
		const main = mainRef.current;
		const group = badgesRef.current;
		const name = nameRef.current;
		if (!main || !group || !name) return;
		const fit = () => {
			const edge = main.getBoundingClientRect();
			for (const badge of Array.from(group.children)) {
				const box = badge.getBoundingClientRect();
				badge.toggleAttribute("data-clipped", box.right > edge.right + .5 || box.left < edge.left - .5);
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
	}, [hasBadges]);
	return /* @__PURE__ */ jsxs("div", {
		ref,
		"data-slot": "name-line",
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
				children: [/* @__PURE__ */ jsx("span", {
					"data-slot": "name-line-name",
					ref: nameRef,
					className: name_line_module_default.name,
					onPointerEnter: props.title === void 0 ? (event) => {
						const name = event.currentTarget;
						if (!(name.querySelector("[data-row-link], [data-row-button]") && name.closest("[data-stretched-link]"))) titleIfClamped(name);
					} : void 0,
					children
				}), badges && /* @__PURE__ */ jsx("span", {
					ref: badgesRef,
					"data-slot": "name-line-badges",
					className: name_line_module_default.badges,
					children: badges
				})]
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