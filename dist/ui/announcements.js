"use client";
import { useControllableState } from "../lib/use-controllable-state.js";
import { Button } from "./button.js";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog.js";
import { Eyebrow } from "./text.js";
import announcements_module_default from "./announcements.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/ui/announcements.tsx
var isImage = (media) => React.isValidElement(media) && media.type === "img";
var Announcements = ({ items, open, defaultOpen = false, onOpenChange, index, defaultIndex = 0, onIndexChange, onSeen, onDone, loop = true, label = "What's new" }) => {
	const [isOpen, setOpen] = useControllableState({
		value: open,
		defaultValue: defaultOpen,
		onChange: onOpenChange
	});
	const [current, setCurrent] = useControllableState({
		value: index,
		defaultValue: defaultIndex,
		onChange: onIndexChange
	});
	const next = React.useRef(null);
	const opener = React.useRef(null);
	React.useLayoutEffect(() => {
		if (isOpen && !opener.current) opener.current = document.activeElement;
	}, [isOpen]);
	const item = items[current];
	const last = current === items.length - 1;
	const seen = React.useEffectEvent((id) => onSeen?.(id));
	const itemId = item?.id;
	React.useEffect(() => {
		if (isOpen && itemId) seen(itemId);
	}, [isOpen, itemId]);
	const go = (target) => {
		const wrapped = loop ? (target + items.length) % items.length : target;
		if (wrapped < 0 || wrapped >= items.length || wrapped === current) return;
		setCurrent(wrapped);
	};
	if (!item) return null;
	return /* @__PURE__ */ jsx(Dialog, {
		open: isOpen,
		onOpenChange: setOpen,
		children: /* @__PURE__ */ jsxs(DialogContent, {
			"data-slot": "announcements",
			showCloseButton: false,
			"aria-roledescription": "carousel",
			className: announcements_module_default.dialog,
			onOpenAutoFocus: (event) => {
				event.preventDefault();
				next.current?.focus();
			},
			onCloseAutoFocus: (event) => {
				if (!opener.current?.isConnected) return;
				event.preventDefault();
				opener.current.focus();
				opener.current = null;
			},
			onKeyDown: (event) => {
				if (event.key === "ArrowRight") go(current + 1);
				if (event.key === "ArrowLeft") go(current - 1);
			},
			children: [
				/* @__PURE__ */ jsx(DialogTitle, {
					className: "sr-only",
					children: label
				}),
				/* @__PURE__ */ jsx("div", {
					className: announcements_module_default.viewport,
					children: items.map((entry, position) => {
						const active = position === current;
						const distance = Math.abs(position - current);
						const near = distance <= 1 || loop && distance === items.length - 1;
						const image = isImage(entry.media);
						const description = entry.description && /* @__PURE__ */ jsx("div", {
							className: announcements_module_default.description,
							children: entry.description
						});
						return /* @__PURE__ */ jsxs("div", {
							role: "group",
							"aria-roledescription": "slide",
							"aria-label": `${position + 1} of ${items.length}`,
							"data-current": active || void 0,
							inert: !active,
							className: announcements_module_default.card,
							children: [entry.media && /* @__PURE__ */ jsx("div", {
								className: announcements_module_default.media,
								"data-image": image || void 0,
								"aria-hidden": "true",
								inert: true,
								children: (near || !image) && entry.media
							}), /* @__PURE__ */ jsxs("div", {
								className: announcements_module_default.copy,
								children: [
									/* @__PURE__ */ jsx(Eyebrow, { children: entry.eyebrow }),
									/* @__PURE__ */ jsx("h3", {
										className: announcements_module_default.title,
										children: entry.title
									}),
									active ? /* @__PURE__ */ jsx(DialogDescription, {
										asChild: true,
										children: description
									}) : description,
									entry.action && (entry.action.href ? /* @__PURE__ */ jsx(Button, {
										variant: "link",
										size: "sm",
										asChild: true,
										className: announcements_module_default.action,
										children: /* @__PURE__ */ jsx("a", {
											href: entry.action.href,
											target: entry.action.external ? "_blank" : void 0,
											rel: entry.action.external ? "noreferrer" : void 0,
											children: entry.action.label
										})
									}) : /* @__PURE__ */ jsx(Button, {
										variant: "link",
										size: "sm",
										className: announcements_module_default.action,
										onClick: entry.action.onClick,
										children: entry.action.label
									}))
								]
							})]
						}, entry.id);
					})
				}),
				/* @__PURE__ */ jsx("p", {
					className: "sr-only",
					"aria-live": "polite",
					children: `${current + 1} of ${items.length}: ${item.title}`
				}),
				/* @__PURE__ */ jsxs("div", {
					className: announcements_module_default.footer,
					children: [/* @__PURE__ */ jsx("div", {
						className: announcements_module_default.dots,
						children: items.map((entry, position) => /* @__PURE__ */ jsx("button", {
							type: "button",
							className: announcements_module_default.dot,
							"data-current": position === current || void 0,
							"aria-label": `Show ${position + 1} of ${items.length}`,
							"aria-current": position === current ? "true" : void 0,
							onClick: () => go(position)
						}, entry.id))
					}), /* @__PURE__ */ jsxs("div", {
						className: announcements_module_default.buttons,
						children: [/* @__PURE__ */ jsx(Button, {
							variant: "ghost",
							size: "sm",
							disabledReason: !loop && current === 0 ? "This is the first one" : void 0,
							onClick: () => go(current - 1),
							children: "Back"
						}), /* @__PURE__ */ jsx(Button, {
							ref: next,
							variant: "primary",
							size: "sm",
							className: announcements_module_default.step,
							onClick: () => {
								if (last) {
									setOpen(false);
									onDone?.();
								} else go(current + 1);
							},
							children: last ? "Done" : "Next"
						})]
					})]
				})
			]
		})
	});
};
export { Announcements };

//# sourceMappingURL=announcements.js.map