"use client";
import { cn, titleIfClamped } from "../lib/utils.js";
import { Breadcrumb } from "./breadcrumb.js";
import { Button } from "./button.js";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "./dropdown-menu.js";
import { Icon } from "./icon.js";
import page_header_module_default from "./page-header.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/ui/page-header.tsx
var opensMenu = (action) => action.menu !== void 0 && !action.disabledReason;
function useTriggeredMenu() {
	const triggerRef = React.useRef(null);
	const [open, setOpen] = React.useState(false);
	React.useEffect(() => {
		const trigger = triggerRef.current;
		if (!open || !trigger) return;
		const observer = new ResizeObserver(() => {
			if (!trigger.getClientRects().length) setOpen(false);
		});
		observer.observe(trigger);
		return () => observer.disconnect();
	}, [open]);
	return {
		triggerRef,
		open,
		setOpen
	};
}
function InlineActionMenu({ action }) {
	const { triggerRef, open, setOpen } = useTriggeredMenu();
	return /* @__PURE__ */ jsxs(DropdownMenu, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ jsx(DropdownMenuTrigger, {
			ref: triggerRef,
			asChild: true,
			children: /* @__PURE__ */ jsx(Button, {
				variant: "outline",
				icon: action.icon,
				iconRight: "chev-down",
				children: action.label
			})
		}), /* @__PURE__ */ jsx(DropdownMenuContent, {
			align: "end",
			children: action.menu
		})]
	});
}
function PageHeader({ title, size = "lg", mono = false, breadcrumb, maxItems, scope, badges, description, actions, moreActions, moreLabel = "More actions", tabs, media, truncateTitle = false, className, ref, ...props }) {
	const titleRef = React.useRef(null);
	const mediaRef = React.useRef(null);
	const hasMedia = Boolean(media);
	const [titleClamped, setTitleClamped] = React.useState(false);
	const [titleExpanded, setTitleExpanded] = React.useState(false);
	React.useEffect(() => {
		const element = titleRef.current;
		if (!element || truncateTitle && !hasMedia) return;
		const titleCuts = () => {
			const style = getComputedStyle(element);
			if (style.getPropertyValue("--cipher-page-header-title-clamp").trim() !== "2") return false;
			if (truncateTitle) return element.scrollWidth > element.clientWidth;
			return (style.display === "inline" ? element.getClientRects().length : element.scrollHeight / parseFloat(style.lineHeight)) > 2.5;
		};
		const measure = () => {
			const mediaElement = mediaRef.current;
			if (mediaElement) {
				delete mediaElement.dataset.dropped;
				if (titleCuts()) mediaElement.dataset.dropped = "";
			}
			if (truncateTitle) return;
			const clamps = titleCuts();
			setTitleClamped(clamps);
			if (clamps) element.title = element.textContent ?? "";
			else {
				element.removeAttribute("title");
				setTitleExpanded(false);
			}
		};
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		if (element.parentElement) observer.observe(element.parentElement);
		const mutations = new MutationObserver(measure);
		mutations.observe(element, {
			subtree: true,
			childList: true,
			characterData: true
		});
		document.fonts.addEventListener("loadingdone", measure);
		return () => {
			observer.disconnect();
			mutations.disconnect();
			document.fonts.removeEventListener("loadingdone", measure);
		};
	}, [truncateTitle, hasMedia]);
	const titleToggle = !truncateTitle && titleClamped;
	const more = moreActions && moreActions.length > 0 ? moreActions : null;
	const { triggerRef: moreTriggerRef, open: moreOpen, setOpen: setMoreOpen } = useTriggeredMenu();
	return /* @__PURE__ */ jsxs("header", {
		ref,
		"data-slot": "page-header",
		"data-size": size,
		className: cn(page_header_module_default.header, className),
		...props,
		children: [
			breadcrumb && breadcrumb.length > 0 && /* @__PURE__ */ jsx(Breadcrumb, {
				"aria-label": "Page path",
				items: breadcrumb.map((crumb, index) => index === 0 ? {
					...crumb,
					media: crumb.media ?? /* @__PURE__ */ jsx(Icon, {
						name: "chev-left",
						size: 14
					})
				} : crumb),
				maxItems,
				lastIsCurrent: false,
				className: page_header_module_default.trail
			}),
			/* @__PURE__ */ jsxs("div", {
				className: page_header_module_default.main,
				children: [
					media && /* @__PURE__ */ jsx("span", {
						ref: mediaRef,
						"data-slot": "page-header-media",
						className: page_header_module_default.media,
						children: media
					}),
					scope && /* @__PURE__ */ jsxs("div", {
						"data-slot": "page-header-scope",
						className: page_header_module_default.scope,
						children: [scope.icon && /* @__PURE__ */ jsx(Icon, {
							icon: scope.icon,
							size: 14
						}), /* @__PURE__ */ jsx("span", {
							className: page_header_module_default.scopeLabel,
							onPointerEnter: (event) => titleIfClamped(event.currentTarget),
							children: scope.label
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: page_header_module_default.titleLine,
						"data-flow": truncateTitle || titleClamped && !titleExpanded ? void 0 : "inline",
						children: [
							/* @__PURE__ */ jsx("h1", {
								ref: titleRef,
								"data-truncate": truncateTitle || void 0,
								"data-expanded": titleExpanded || void 0,
								"data-clamped": titleClamped || void 0,
								className: cn(page_header_module_default.title, mono && page_header_module_default.mono),
								onPointerEnter: truncateTitle ? (event) => titleIfClamped(event.currentTarget) : void 0,
								children: titleToggle ? /* @__PURE__ */ jsx("span", {
									role: "button",
									tabIndex: 0,
									"aria-expanded": titleExpanded,
									className: page_header_module_default.titleToggle,
									onClick: () => {
										if (window.getSelection()?.isCollapsed !== false) setTitleExpanded(!titleExpanded);
									},
									onKeyDown: (event) => {
										if (event.key !== "Enter" && event.key !== " ") return;
										event.preventDefault();
										setTitleExpanded(!titleExpanded);
									},
									children: title
								}) : title
							}),
							badges && /* @__PURE__ */ jsx("span", {
								className: page_header_module_default.titleGap,
								children: " "
							}),
							badges && /* @__PURE__ */ jsx("span", {
								"data-slot": "page-header-badges",
								className: page_header_module_default.badges,
								children: badges
							})
						]
					}),
					(actions || more) && /* @__PURE__ */ jsxs("div", {
						"data-slot": "page-header-actions",
						className: page_header_module_default.actions,
						onPointerOver: (event) => {
							const button = event.target instanceof Element ? event.target.closest("[data-slot=button]") : null;
							const text = button?.querySelector("[data-slot=button-text]");
							if (!button || !text) return;
							const generated = button.dataset.autoTitle;
							if (generated !== void 0 && button.title !== generated) {
								delete button.dataset.autoTitle;
								return;
							}
							if (button.title && generated === void 0) return;
							if (getComputedStyle(text).position === "absolute") {
								const label = text.textContent ?? "";
								button.title = label;
								button.dataset.autoTitle = label;
							} else if (generated !== void 0) {
								button.removeAttribute("title");
								delete button.dataset.autoTitle;
							}
						},
						children: [more && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
							"data-slot": "page-header-more-inline",
							className: page_header_module_default.moreInline,
							children: more.map((action) => opensMenu(action) ? /* @__PURE__ */ jsx(InlineActionMenu, { action }, action.label) : /* @__PURE__ */ jsx(Button, {
								variant: "outline",
								icon: action.icon,
								iconRight: action.menu === void 0 ? void 0 : "chev-down",
								disabledReason: action.disabledReason,
								asChild: Boolean(action.href),
								onClick: action.href ? void 0 : action.onSelect,
								children: action.href ? /* @__PURE__ */ jsx("a", {
									href: action.href,
									children: action.label
								}) : action.label
							}, action.label))
						}), /* @__PURE__ */ jsxs(DropdownMenu, {
							open: moreOpen,
							onOpenChange: setMoreOpen,
							children: [/* @__PURE__ */ jsx(DropdownMenuTrigger, {
								ref: moreTriggerRef,
								asChild: true,
								children: /* @__PURE__ */ jsx(Button, {
									variant: "outline",
									icon: "more",
									iconOnly: true,
									className: page_header_module_default.moreMenu,
									children: moreLabel
								})
							}), /* @__PURE__ */ jsx(DropdownMenuContent, {
								align: "start",
								children: more.map((action) => opensMenu(action) ? /* @__PURE__ */ jsxs(DropdownMenuSub, { children: [/* @__PURE__ */ jsx(DropdownMenuSubTrigger, {
									"data-variant": action.variant,
									children: action.label
								}), /* @__PURE__ */ jsx(DropdownMenuSubContent, { children: action.menu })] }, action.label) : /* @__PURE__ */ jsx(DropdownMenuItem, {
									variant: action.variant,
									disabledReason: action.disabledReason,
									asChild: Boolean(action.href),
									onSelect: action.href ? void 0 : action.onSelect,
									children: action.href ? /* @__PURE__ */ jsx("a", {
										href: action.href,
										children: action.label
									}) : action.label
								}, action.label))
							})]
						})] }), actions]
					}),
					description && /* @__PURE__ */ jsx("div", {
						"data-slot": "page-header-description",
						className: page_header_module_default.description,
						children: description
					})
				]
			}),
			tabs && /* @__PURE__ */ jsx("div", {
				className: page_header_module_default.tabs,
				children: tabs
			})
		]
	});
}
PageHeader.displayName = "PageHeader";
export { PageHeader };

//# sourceMappingURL=page-header.js.map