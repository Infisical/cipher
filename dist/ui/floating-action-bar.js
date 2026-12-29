"use client";
import { useActionBarHost } from "../lib/action-bar-host.js";
import { exit, snap, spring } from "../lib/motion.js";
import { isOwnedEscape } from "../lib/use-owned-escape.js";
import { cn } from "../lib/utils.js";
import { useCollisionBoundary, usePortalContainer, useToastLayer } from "../scope.js";
import { Button } from "./button.js";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu.js";
import { Icon } from "./icon.js";
import { Popover, PopoverAnchor, PopoverContent } from "./popover.js";
import { Tooltip, TooltipText } from "./tooltip.js";
import { useActionBarReserve } from "./top-bar.js";
import floating_action_bar_module_default from "./floating-action-bar.module.js";
import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/ui/floating-action-bar.tsx
var noActions = [];
var roving = (event, onClear) => {
	if (!event.currentTarget.contains(event.target)) return;
	if (event.defaultPrevented && !isOwnedEscape(event.nativeEvent)) return;
	if (event.key === "Escape") {
		event.preventDefault();
		event.stopPropagation();
		onClear();
		return;
	}
	if (![
		"ArrowLeft",
		"ArrowRight",
		"Home",
		"End"
	].includes(event.key)) return;
	const items = [...event.currentTarget.querySelectorAll("button:not(:disabled), [data-slot=\"tooltip-text\"][tabindex]")];
	const index = items.indexOf(document.activeElement);
	if (index === -1) return;
	event.preventDefault();
	items[event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length]?.focus();
};
var MenuAction = ({ action }) => {
	const reasonId = React.useId();
	const fix = action.disabledReason ? action.disabledFix : void 0;
	const label = [action.icon && /* @__PURE__ */ jsx(Icon, { icon: action.icon }, "icon"), action.loading ? `${action.label} (running)` : action.label];
	const row = /* @__PURE__ */ jsx(DropdownMenuItem, {
		variant: action.danger ? "destructive" : "default",
		disabled: action.disabled || Boolean(action.disabledReason) || action.loading,
		description: action.disabledReason && /* @__PURE__ */ jsx("span", {
			id: reasonId,
			children: action.disabledReason
		}),
		onSelect: action.onClick,
		children: label
	});
	if (!fix) return row;
	return /* @__PURE__ */ jsxs(DropdownMenuGroup, {
		className: floating_action_bar_module_default.blockedGroup,
		children: [row, /* @__PURE__ */ jsxs(DropdownMenuItem, {
			"aria-describedby": reasonId,
			onSelect: fix.onClick,
			children: [/* @__PURE__ */ jsx(Icon, { icon: fix.icon ?? "arrow-right" }), fix.label]
		})]
	});
};
var BlockedAction = ({ action, fix }) => {
	const [open, setOpen] = React.useState(false);
	const pressed = React.useRef(false);
	const timer = React.useRef(void 0);
	const trigger = React.useRef(null);
	const fixButton = React.useRef(null);
	const reasonId = React.useId();
	const later = (next, delay) => {
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => {
			if (next) pressed.current = false;
			setOpen(next);
		}, delay);
	};
	React.useEffect(() => () => window.clearTimeout(timer.current), []);
	const press = (event) => {
		event.preventDefault();
		event.stopPropagation();
		window.clearTimeout(timer.current);
		pressed.current = true;
		if (open) fixButton.current?.focus();
		setOpen(true);
	};
	const hover = (enter) => (event) => {
		if (event.pointerType !== "mouse") return;
		if (!enter) {
			if (!pressed.current) later(false, 200);
		} else if (open) window.clearTimeout(timer.current);
		else later(true, 150);
	};
	return /* @__PURE__ */ jsxs(Popover, {
		open,
		onOpenChange: (next) => {
			window.clearTimeout(timer.current);
			setOpen(next);
		},
		children: [/* @__PURE__ */ jsx(PopoverAnchor, {
			asChild: true,
			children: /* @__PURE__ */ jsxs("span", {
				className: floating_action_bar_module_default.blocked,
				onClickCapture: press,
				onKeyDownCapture: (event) => {
					if (event.key === "Enter" || event.key === " ") press(event);
				},
				onPointerEnter: hover(true),
				onPointerLeave: hover(false),
				children: [/* @__PURE__ */ jsx(Button, {
					ref: trigger,
					"data-action-label": action.label,
					variant: action.danger ? "danger-ghost" : "ghost",
					size: "sm",
					icon: action.icon,
					"aria-disabled": true,
					"aria-describedby": reasonId,
					"aria-haspopup": "dialog",
					"aria-expanded": open,
					children: action.label
				}), /* @__PURE__ */ jsx("span", {
					id: reasonId,
					hidden: true,
					children: action.disabledReason
				})]
			})
		}), /* @__PURE__ */ jsxs(PopoverContent, {
			side: "top",
			"aria-label": `${action.label} is unavailable`,
			className: floating_action_bar_module_default.reason,
			onOpenAutoFocus: (event) => {
				if (!pressed.current) event.preventDefault();
			},
			onCloseAutoFocus: (event) => {
				event.preventDefault();
				if (pressed.current) trigger.current?.focus();
			},
			onPointerEnter: hover(true),
			onPointerLeave: hover(false),
			children: [/* @__PURE__ */ jsx("p", { children: action.disabledReason }), /* @__PURE__ */ jsx(Button, {
				ref: fixButton,
				variant: "secondary",
				size: "sm",
				icon: fix.icon,
				onClick: (event) => {
					const bar = trigger.current?.closest("[role=\"toolbar\"]");
					fix.onClick();
					setOpen(false);
					requestAnimationFrame(() => bar?.querySelector(`[data-action-label="${CSS.escape(action.label)}"]`)?.focus());
					event.stopPropagation();
				},
				children: fix.label
			})]
		})]
	});
};
var InlineAction = ({ action }) => {
	if (action.disabledReason && action.disabledFix) return /* @__PURE__ */ jsx(BlockedAction, {
		action,
		fix: action.disabledFix
	});
	if (action.items && !action.disabled && !action.disabledReason && !action.loading) return /* @__PURE__ */ jsxs(DropdownMenu, { children: [/* @__PURE__ */ jsx(DropdownMenuTrigger, {
		asChild: true,
		children: /* @__PURE__ */ jsx(Button, {
			"data-action-label": action.label,
			variant: "ghost",
			size: "sm",
			layout: "trigger",
			icon: action.icon,
			children: action.label
		})
	}), /* @__PURE__ */ jsx(DropdownMenuContent, {
		side: "top",
		align: "start",
		children: action.items.map((item) => /* @__PURE__ */ jsx(MenuAction, { action: item }, item.label))
	})] });
	const button = /* @__PURE__ */ jsx(Button, {
		"data-action-label": action.label,
		variant: action.danger ? "danger-ghost" : "ghost",
		size: "sm",
		icon: action.icon,
		disabled: action.disabled,
		disabledReason: action.disabledReason,
		loading: action.loading,
		onClick: action.onClick,
		children: action.label
	});
	if (!action.shortcut || action.disabledReason) return button;
	return /* @__PURE__ */ jsx(Tooltip, {
		content: action.label,
		shortcut: action.shortcut,
		children: button
	});
};
var FloatingActionBar = ({ count, total, onSelectAll, selectAllLabel, selectAllLoading, actions: given = noActions, moreActions = noActions, onClear, clearLabel = "Clear selection", noun = "selected", countDetail, label = "Bulk actions", className }) => {
	const reduced = useReducedMotion();
	const [lastCount, setLastCount] = React.useState(count);
	const returnFocus = React.useRef(null);
	const bar = React.useRef(null);
	if (count > 0 && count !== lastCount) setLastCount(count);
	const shown = count > 0;
	const [clearOfToasts, setClearOfToasts] = React.useState(false);
	const host = useActionBarHost();
	const hosted = host !== void 0;
	useActionBarReserve(shown && !hosted, shown && !clearOfToasts);
	const scopeContainer = usePortalContainer();
	const portal = hosted ? host : scopeContainer;
	const boundary = useCollisionBoundary();
	const toastLayer = useToastLayer();
	React.useEffect(() => {
		if (shown || !bar.current?.contains(document.activeElement)) return;
		returnFocus.current?.focus();
	}, [shown]);
	const visibleCount = shown ? count : lastCount;
	const countText = /* @__PURE__ */ jsxs("span", {
		className: floating_action_bar_module_default.count,
		role: "status",
		children: [/* @__PURE__ */ jsx("span", {
			className: floating_action_bar_module_default.number,
			children: visibleCount.toLocaleString("en-US")
		}), /* @__PURE__ */ jsx("span", {
			className: floating_action_bar_module_default.noun,
			children: noun
		})]
	});
	const actionsRef = React.useRef(null);
	const actions = React.useMemo(() => [...given.filter((action) => !action.danger), ...given.filter((action) => action.danger)], [given]);
	const widths = React.useRef(/* @__PURE__ */ new Map());
	const [fit, setFit] = React.useState(actions.length);
	const measure = React.useCallback(() => {
		const node = bar.current;
		const group = actionsRef.current;
		if (!node || !group) return;
		const style = getComputedStyle(node);
		const viewport = document.documentElement.clientWidth;
		const inset = parseFloat(style.getPropertyValue("--cipher-space-16"));
		const toast = parseFloat(style.getPropertyValue("--cipher-size-toast"));
		const toastLeft = viewport - inset - Math.min(toast, viewport - 2 * inset);
		const besideToasts = node.getBoundingClientRect().right + inset <= toastLeft;
		const positions = toastLayer?.getAttribute("data-toast-position")?.split(" ") ?? [];
		const clear = positions.length > 0 && positions.every((position) => position.startsWith("top") || position === "bottom-right" && besideToasts);
		setClearOfToasts((current) => current === clear ? current : clear);
		group.querySelectorAll("[data-action-label]").forEach((button) => {
			widths.current.set(button.dataset.actionLabel ?? "", button.offsetWidth);
		});
		const more = group.querySelector("[data-action-more]");
		if (more) widths.current.set("\0more", more.offsetWidth);
		const hostStyle = host && getComputedStyle(host);
		const container = hostStyle ? host.clientWidth - parseFloat(hostStyle.paddingLeft) - parseFloat(hostStyle.paddingRight) : boundary?.clientWidth ?? viewport;
		const gap = parseFloat(getComputedStyle(group).columnGap) || 0;
		const available = Math.min(container - 32, parseFloat(style.maxWidth) || Infinity) - (node.offsetWidth - group.offsetWidth);
		if (!actions.every((action) => widths.current.has(action.label))) return;
		const moreWidth = widths.current.get("\0more") ?? 72;
		let next = actions.length;
		const split = (k) => {
			const shown = actions.slice(0, k);
			return shown.some((action) => action.danger) && shown.some((action) => !action.danger);
		};
		const total = (k) => actions.slice(0, k).reduce((sum, action) => sum + (widths.current.get(action.label) ?? 0), 0) + Math.max(0, k - 1 + (k < actions.length || moreActions.length ? 1 : 0)) * gap + (split(k) ? 1 + gap : 0) + (k > 0 && actions[k - 1].danger && (k < actions.length || moreActions.length) ? 1 + gap : 0) + (k < actions.length || moreActions.length ? moreWidth : 0);
		while (next > 0 && total(next) > available + .5) next -= 1;
		setFit((current) => current === next ? current : next);
	}, [
		actions,
		moreActions.length,
		host,
		boundary,
		toastLayer
	]);
	const labels = actions.map((action) => action.label).join("\0");
	React.useLayoutEffect(() => {
		setFit(labels ? labels.split("\0").length : 0);
	}, [labels]);
	React.useLayoutEffect(() => {
		if (!shown) return void 0;
		measure();
		const observer = new ResizeObserver(measure);
		if (host) observer.observe(host);
		else if (boundary) observer.observe(boundary);
		if (bar.current) observer.observe(bar.current);
		window.addEventListener("resize", measure);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", measure);
		};
	});
	const inline = actions.slice(0, fit);
	const overflow = [...actions.slice(fit), ...moreActions];
	const listed = overflow.flatMap((action) => action.items?.map((item, index) => ({
		...item,
		disabled: item.disabled || action.disabled || action.loading,
		disabledReason: item.disabledReason ?? action.disabledReason,
		disabledFix: item.disabledFix ?? (index === action.items?.findIndex((entry) => !entry.disabledReason) ? action.disabledFix : void 0)
	})) ?? [action]);
	const floating = /* @__PURE__ */ jsx(AnimatePresence, { children: shown && /* @__PURE__ */ jsxs(motion.div, {
		ref: bar,
		"data-slot": "floating-action-bar",
		"data-hosted": hosted || void 0,
		role: "toolbar",
		"data-cipher-escape-owner": "",
		"aria-label": label,
		className: cn(floating_action_bar_module_default.bar, className),
		initial: {
			opacity: 0,
			y: reduced ? 0 : 16
		},
		animate: {
			opacity: 1,
			y: 0,
			transition: reduced ? snap : spring.moderate
		},
		exit: {
			opacity: 0,
			y: reduced ? 0 : 16,
			transition: reduced ? snap : exit.moderate
		},
		onFocus: (event) => {
			const from = event.relatedTarget;
			if (from && !event.currentTarget.contains(from)) returnFocus.current = from;
		},
		onKeyDown: (event) => roving(event, onClear),
		children: [
			countDetail ? /* @__PURE__ */ jsx(TooltipText, {
				asChild: true,
				content: countDetail,
				children: countText
			}) : countText,
			total !== void 0 && onSelectAll && visibleCount < total && /* @__PURE__ */ jsx(Button, {
				variant: "link",
				size: "sm",
				className: floating_action_bar_module_default.selectAll,
				loading: selectAllLoading,
				onClick: onSelectAll,
				children: selectAllLabel ?? `Select all ${total.toLocaleString("en-US")}`
			}),
			/* @__PURE__ */ jsx(Tooltip, {
				content: clearLabel,
				children: /* @__PURE__ */ jsx(Button, {
					variant: "ghost",
					size: "sm",
					icon: "x",
					iconOnly: true,
					onClick: onClear,
					children: clearLabel
				})
			}),
			/* @__PURE__ */ jsx("span", {
				className: floating_action_bar_module_default.rule,
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ jsxs("span", {
				className: floating_action_bar_module_default.actions,
				ref: actionsRef,
				children: [
					inline.map((action, index) => /* @__PURE__ */ jsxs(React.Fragment, { children: [action.danger && index > 0 && !inline[index - 1].danger && /* @__PURE__ */ jsx("span", {
						className: floating_action_bar_module_default.rule,
						"aria-hidden": "true"
					}), /* @__PURE__ */ jsx(InlineAction, { action })] }, action.label)),
					overflow.length > 0 && inline.at(-1)?.danger && /* @__PURE__ */ jsx("span", {
						className: floating_action_bar_module_default.rule,
						"aria-hidden": "true"
					}),
					overflow.length > 0 && /* @__PURE__ */ jsxs(DropdownMenu, { children: [/* @__PURE__ */ jsx(DropdownMenuTrigger, {
						asChild: true,
						children: /* @__PURE__ */ jsx(Button, {
							variant: "ghost",
							size: "sm",
							layout: "trigger",
							"data-action-more": "",
							children: "More"
						})
					}), /* @__PURE__ */ jsxs(DropdownMenuContent, {
						side: "top",
						align: "end",
						children: [
							listed.filter((action) => !action.danger).map((action) => /* @__PURE__ */ jsx(MenuAction, { action }, action.label)),
							listed.some((action) => action.danger) && listed.some((action) => !action.danger) && /* @__PURE__ */ jsx(DropdownMenuSeparator, {}),
							listed.filter((action) => action.danger).map((action) => /* @__PURE__ */ jsx(MenuAction, { action }, action.label))
						]
					})] })
				]
			})
		]
	}, "bar") });
	return /* @__PURE__ */ jsxs(Fragment, { children: [shown && /* @__PURE__ */ jsx("span", {
		"data-slot": "floating-action-bar-reserve",
		className: floating_action_bar_module_default.reserve,
		hidden: true
	}), portal ? createPortal(floating, portal) : !hosted && floating] });
};
export { FloatingActionBar };

//# sourceMappingURL=floating-action-bar.js.map