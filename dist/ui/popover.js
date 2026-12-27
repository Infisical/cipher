"use client";
import { useIsMobile } from "../hooks/use-mobile.js";
import { useCollisionBoundary, usePortalContainer } from "../scope.js";
import { FrameScope } from "../lib/frame-context.js";
import { ModalScrim, ScrimStateContext, outsideModalLayer, pressClosedMenu } from "../lib/modal-scrim.js";
import { splitOverlaySections } from "../lib/overlay-sections.js";
import { useOwnedEscape } from "../lib/use-owned-escape.js";
import { cn } from "../lib/utils.js";
import { EmptySurface } from "./empty.js";
import { Icon } from "./icon.js";
import { MobileDrawer } from "./mobile-drawer.js";
import controls_module_default from "./controls.module.js";
import menu_module_default from "./menu.module.js";
import overlay_module_default from "./overlay.module.js";
import popover_module_default from "./popover.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Dialog, Popover as Popover$1, Slot } from "radix-ui";
import { GripHorizontalIcon } from "lucide-react";
// src/ui/popover.tsx
var PopoverOpenContext = React.createContext(false);
var PopoverStateContext = React.createContext(null);
/** Which drawer a PopoverTitle sits in: feed takes it as the dialog's title, titled already has one. */
var PopoverDrawerContext = React.createContext(null);
/**
* With mobile="drawer", PopoverContent opens in a bottom drawer below 768px on the same open state.
* Its className, style and placement props size the anchored panel only and don't reach the drawer.
*/
function Popover({ open, defaultOpen = false, onOpenChange, mobile, mobileTitle, ...props }) {
	const drawerId = React.useId();
	const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
	const current = open ?? uncontrolled;
	const trigger = React.useRef(null);
	const setOpen = (next) => {
		if (open === void 0) setUncontrolled(next);
		onOpenChange?.(next);
	};
	return /* @__PURE__ */ jsx(PopoverOpenContext, {
		value: current,
		children: /* @__PURE__ */ jsx(PopoverStateContext, {
			value: {
				setOpen,
				trigger,
				drawer: mobile === "drawer" ? {
					id: drawerId,
					title: mobileTitle
				} : void 0
			},
			children: /* @__PURE__ */ jsx(Popover$1.Root, {
				"data-slot": "popover",
				open: current,
				onOpenChange: setOpen,
				...props
			})
		})
	});
}
function PopoverTrigger({ ref, ...props }) {
	const state = React.useContext(PopoverStateContext);
	const open = React.useContext(PopoverOpenContext);
	return /* @__PURE__ */ jsx(Popover$1.Trigger, {
		ref: (node) => {
			if (state) state.trigger.current = node;
			const cleanup = typeof ref === "function" ? ref(node) : void 0;
			if (ref && typeof ref !== "function") ref.current = node;
			return () => {
				if (state) state.trigger.current = null;
				if (typeof cleanup === "function") cleanup();
				else if (typeof ref === "function") ref(null);
				else if (ref) ref.current = null;
			};
		},
		"data-slot": "popover-trigger",
		...state?.drawer && { "aria-controls": open ? state.drawer.id : void 0 },
		...props
	});
}
PopoverTrigger.displayName = "PopoverTrigger";
var restingOffset = {
	x: 0,
	y: 0
};
var tabbable = "a[href], button:not([disabled]), input:not([disabled]):not([type=\"hidden\"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"])";
var dragKeys = {
	ArrowLeft: {
		x: -1,
		y: 0
	},
	ArrowRight: {
		x: 1,
		y: 0
	},
	ArrowUp: {
		x: 0,
		y: -1
	},
	ArrowDown: {
		x: 0,
		y: 1
	}
};
function clampDragOffset(content, current, next, padding, boundary) {
	const inset = typeof padding === "number" ? {
		top: padding,
		right: padding,
		bottom: padding,
		left: padding
	} : {
		top: 0,
		right: 0,
		bottom: 0,
		left: 0,
		...padding
	};
	const frame = boundary?.getBoundingClientRect();
	const viewport = document.documentElement;
	const minLeft = Math.max(frame?.left ?? 0, 0) + inset.left;
	const minTop = Math.max(frame?.top ?? 0, 0) + inset.top;
	const maxRight = Math.min(frame?.right ?? Infinity, viewport.clientWidth) - inset.right;
	const maxBottom = Math.min(frame?.bottom ?? Infinity, viewport.clientHeight) - inset.bottom;
	const rect = content.getBoundingClientRect();
	const left = rect.left - current.x;
	const top = rect.top - current.y;
	return {
		x: Math.max(minLeft - left, Math.min(next.x, maxRight - left - rect.width)),
		y: Math.max(minTop - top, Math.min(next.y, maxBottom - top - rect.height))
	};
}
var swipeStart = 6;
var swipeVelocity = .5;
function PopoverDrawer({ open, className, style, children, onOpenAutoFocus, onCloseAutoFocus, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onPointerDownOutside, ...props }) {
	const state = React.useContext(PopoverStateContext);
	const [drag, setDrag] = React.useState(0);
	const [dismissing, setDismissing] = React.useState(false);
	const [openedFor, setOpenedFor] = React.useState(open);
	if (open !== openedFor) {
		setOpenedFor(open);
		setDismissing(false);
		if (open) setDrag(0);
	} else if (dismissing && open) {
		setDismissing(false);
		setDrag(0);
	}
	const swipe = React.useRef(void 0);
	const release = (panel, y) => {
		const start = swipe.current;
		swipe.current = void 0;
		if (!start?.dragging) return;
		const distance = Math.max(0, y - start.y);
		const velocity = distance / Math.max(1, performance.now() - start.time);
		if (distance <= panel.offsetHeight / 4 && velocity <= swipeVelocity) {
			setDrag(0);
			return;
		}
		setDismissing(true);
		state?.setOpen(false);
	};
	return /* @__PURE__ */ jsx(ScrimStateContext, {
		value: {
			open,
			modal: true
		},
		children: /* @__PURE__ */ jsx(Dialog.Root, {
			open,
			onOpenChange: (next) => state?.setOpen(next),
			children: /* @__PURE__ */ jsxs(Dialog.Portal, {
				container: usePortalContainer(),
				children: [/* @__PURE__ */ jsx(ModalScrim, {
					"data-slot": "popover-drawer-overlay",
					className: cn("z-50", overlay_module_default.scrim)
				}), /* @__PURE__ */ jsxs(Dialog.Content, {
					"data-slot": "popover-drawer",
					"data-cipher-layer": "",
					"data-size": "feed",
					"data-side": "bottom",
					"data-dragging": drag > 0 || void 0,
					"aria-describedby": void 0,
					...props,
					className: cn("z-50", menu_module_default.surface, overlay_module_default.sheet, menu_module_default.feedDrawer, className),
					style: drag ? {
						...style,
						transform: `translateY(${drag}px)`
					} : style,
					onOpenAutoFocus: (event) => {
						onOpenAutoFocus?.(event);
						if (event.defaultPrevented) return;
						event.preventDefault();
						event.currentTarget.focus();
					},
					onCloseAutoFocus: (event) => {
						onCloseAutoFocus?.(event);
						if (event.defaultPrevented) return;
						event.preventDefault();
						state?.trigger.current?.focus();
					},
					onPointerDownOutside: (event) => {
						onPointerDownOutside?.(event);
						if (pressClosedMenu()) event.preventDefault();
					},
					onPointerDown: (event) => {
						onPointerDown?.(event);
						if (event.defaultPrevented || event.button !== 0) return;
						if (!event.target.closest("[data-slot=\"popover-drawer-grabber\"], [data-slot=\"popover-header\"]")) return;
						swipe.current = {
							id: event.pointerId,
							y: event.clientY,
							time: performance.now(),
							dragging: false
						};
					},
					onPointerMove: (event) => {
						onPointerMove?.(event);
						const start = swipe.current;
						if (!start || start.id !== event.pointerId) return;
						const distance = event.clientY - start.y;
						if (!start.dragging) {
							if (Math.abs(distance) < swipeStart) return;
							if (distance < 0) {
								swipe.current = void 0;
								return;
							}
							start.dragging = true;
							start.y = event.clientY;
							start.time = performance.now();
							event.currentTarget.setPointerCapture(event.pointerId);
							return;
						}
						setDrag(Math.max(0, distance));
					},
					onPointerUp: (event) => {
						onPointerUp?.(event);
						release(event.currentTarget, event.clientY);
					},
					onPointerCancel: (event) => {
						onPointerCancel?.(event);
						swipe.current = void 0;
						setDrag(0);
					},
					children: [/* @__PURE__ */ jsx("div", {
						"data-slot": "popover-drawer-grabber",
						className: menu_module_default.feedGrabber,
						"aria-hidden": true
					}), /* @__PURE__ */ jsx(PopoverDrawerContext, {
						value: "feed",
						children
					})]
				})]
			})
		})
	});
}
function PopoverContent({ className, collisionPadding = 16, align = "center", sideOffset = 4, surface = "card", size, flush, draggable = false, onEscapeKeyDown, onOpenAutoFocus, style, children, ref, ...props }) {
	const escape = useOwnedEscape(ref, onEscapeKeyDown);
	const container = usePortalContainer();
	const boundary = useCollisionBoundary();
	const open = React.useContext(PopoverOpenContext);
	const state = React.useContext(PopoverStateContext);
	const [offset, setOffset] = React.useState(restingOffset);
	const [openedFor, setOpenedFor] = React.useState(open);
	if (open !== openedFor) {
		setOpenedFor(open);
		if (open) setOffset(restingOffset);
	}
	const content = React.useRef(null);
	const pointer = React.useRef(void 0);
	const instructions = React.useId();
	const dragged = offset.x !== 0 || offset.y !== 0;
	const narrow = useIsMobile();
	const feed = size === "feed";
	const moveTo = (next) => {
		if (!content.current) return;
		setOffset(clampDragOffset(content.current, offset, next, collisionPadding, boundary));
	};
	const grab = (handle) => {
		content.current = handle.closest("[data-slot=\"popover-content\"]");
	};
	React.useEffect(() => {
		if (!dragged) return void 0;
		let frame = 0;
		const reclamp = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				const node = content.current;
				if (node) setOffset((current) => clampDragOffset(node, current, current, collisionPadding, boundary));
			});
		};
		window.addEventListener("resize", reclamp);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("resize", reclamp);
		};
	}, [
		dragged,
		collisionPadding,
		boundary
	]);
	const sections = feed ? splitOverlaySections(children, {
		header: PopoverHeader,
		footer: PopoverFooter
	}, { pinHeader: true }) : null;
	const scroll = (content) => /* @__PURE__ */ jsx("div", {
		"data-slot": "popover-scroll",
		"data-scroll-fade": "y",
		className: menu_module_default.scroller,
		children: content
	});
	const layout = /* @__PURE__ */ jsx(FrameScope, {
		framed: false,
		children: /* @__PURE__ */ jsx(EmptySurface, { children: sections ? /* @__PURE__ */ jsxs(Fragment, { children: [
			sections.pinned,
			scroll(sections.scroll),
			sections.footer
		] }) : scroll(children) })
	});
	const drawer = feed ? void 0 : state?.drawer;
	if (narrow && (feed || drawer)) {
		const { side, alignOffset, avoidCollisions, sticky, hideWhenDetached, arrowPadding, updatePositionStrategy, collisionBoundary, ...drawerProps } = props;
		if (state && drawer) return /* @__PURE__ */ jsx(MobileDrawer, {
			id: drawer.id,
			...drawerProps,
			ref: escape.ref,
			title: drawer.title,
			open,
			onOpenChange: state.setOpen,
			trigger: state.trigger,
			onOpenAutoFocus,
			onEscapeKeyDown: escape.onEscapeKeyDown,
			children: /* @__PURE__ */ jsx(PopoverDrawerContext, {
				value: "titled",
				children
			})
		});
		return /* @__PURE__ */ jsx(PopoverDrawer, {
			...drawerProps,
			ref: escape.ref,
			open,
			className,
			style,
			onOpenAutoFocus,
			onEscapeKeyDown: escape.onEscapeKeyDown,
			children: layout
		});
	}
	return /* @__PURE__ */ jsx(ScrimStateContext, {
		value: outsideModalLayer,
		children: /* @__PURE__ */ jsx(Popover$1.Portal, {
			container,
			children: /* @__PURE__ */ jsxs(Popover$1.Content, {
				ref: escape.ref,
				...state?.drawer && { id: state.drawer.id },
				"data-slot": "popover-content",
				collisionPadding,
				collisionBoundary: boundary,
				align,
				sideOffset,
				"data-surface": surface,
				"data-size": size,
				"data-flush": draggable ? false : flush,
				className: cn("z-50", menu_module_default.surface, surface === "menu" ? menu_module_default.panel : menu_module_default.card, menu_module_default.scrollHost, menu_module_default.motion, className),
				style: dragged ? {
					...style,
					transform: `translate(${offset.x}px, ${offset.y}px)`
				} : style,
				...props,
				onEscapeKeyDown: escape.onEscapeKeyDown,
				onOpenAutoFocus: (event) => {
					onOpenAutoFocus?.(event);
					if (event.defaultPrevented) return;
					if (feed) {
						event.preventDefault();
						event.currentTarget.focus();
						return;
					}
					if (!draggable) return;
					event.preventDefault();
					const panel = event.currentTarget;
					(Array.from(panel.querySelectorAll(tabbable)).find((element) => element.dataset.slot !== "popover-drag-handle" && !element.closest("[hidden]")) ?? panel).focus();
				},
				children: [draggable && /* @__PURE__ */ jsxs("button", {
					type: "button",
					"data-slot": "popover-drag-handle",
					"aria-label": "Move",
					"aria-describedby": instructions,
					className: cn(popover_module_default.dragHandle, controls_module_default.focusOutline),
					onPointerDown: (event) => {
						if (event.button !== 0) return;
						grab(event.currentTarget);
						event.currentTarget.setPointerCapture(event.pointerId);
						pointer.current = {
							x: event.clientX,
							y: event.clientY,
							offset
						};
					},
					onPointerMove: (event) => {
						const start = pointer.current;
						if (!start) return;
						moveTo({
							x: start.offset.x + event.clientX - start.x,
							y: start.offset.y + event.clientY - start.y
						});
					},
					onPointerUp: () => {
						pointer.current = void 0;
					},
					onLostPointerCapture: () => {
						pointer.current = void 0;
					},
					onKeyDown: (event) => {
						const direction = dragKeys[event.key];
						if (!direction) return;
						event.preventDefault();
						grab(event.currentTarget);
						const step = parseFloat(getComputedStyle(event.currentTarget).getPropertyValue(event.shiftKey ? "--cipher-space-48" : "--cipher-space-8"));
						moveTo({
							x: offset.x + direction.x * step,
							y: offset.y + direction.y * step
						});
					},
					children: [/* @__PURE__ */ jsx(Icon, { icon: GripHorizontalIcon }), /* @__PURE__ */ jsx("span", {
						id: instructions,
						hidden: true,
						children: "Use the arrow keys to move the popover. Hold Shift to move it further."
					})]
				}), /* @__PURE__ */ jsx(PopoverDrawerContext, {
					value: null,
					children: layout
				})]
			})
		})
	});
}
PopoverContent.displayName = "PopoverContent";
function PopoverAnchor({ asChild, virtualRef, ref, ...props }) {
	const node = React.useRef(null);
	const attach = React.useCallback((element) => {
		node.current = element;
		if (typeof ref === "function") ref(element);
		else if (ref) ref.current = element;
	}, [ref]);
	const generation = React.useContext(PopoverOpenContext) ? "open" : "closed";
	if (virtualRef) return /* @__PURE__ */ jsx(Popover$1.Anchor, {
		ref,
		"data-slot": "popover-anchor",
		virtualRef,
		hidden: true,
		...props
	}, generation);
	const Comp = asChild ? Slot.Root : "div";
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Comp, {
		ref: attach,
		"data-slot": "popover-anchor",
		...props
	}), /* @__PURE__ */ jsx(Popover$1.Anchor, {
		virtualRef: node,
		hidden: true
	}, generation)] });
}
PopoverAnchor.displayName = "PopoverAnchor";
function PopoverHeader({ className, menu: leading, action, tabs, children, ref, ...props }) {
	return /* @__PURE__ */ jsxs("div", {
		ref,
		"data-slot": "popover-header",
		"data-tabs": tabs ? "" : void 0,
		className: cn("flex flex-col gap-0.5", popover_module_default.header, className),
		...props,
		children: [leading || action ? /* @__PURE__ */ jsxs("div", {
			className: popover_module_default.headerRow,
			children: [
				leading,
				/* @__PURE__ */ jsx("div", {
					className: popover_module_default.headerText,
					children
				}),
				action
			]
		}) : children, tabs && /* @__PURE__ */ jsx("div", {
			"data-slot": "popover-header-tabs",
			className: popover_module_default.headerTabs,
			children: tabs
		})]
	});
}
PopoverHeader.displayName = "PopoverHeader";
function PopoverFooter({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("div", {
		ref,
		"data-slot": "popover-footer",
		className: cn(popover_module_default.footer, className),
		...props
	});
}
PopoverFooter.displayName = "PopoverFooter";
/** Doesn't render in a mobile="drawer" drawer, whose header already shows mobileTitle. */
function PopoverTitle({ className, children, ref, ...props }) {
	const drawer = React.useContext(PopoverDrawerContext);
	if (drawer === "titled") return null;
	const Title = drawer === "feed" ? Dialog.Title : "h2";
	return /* @__PURE__ */ jsx(Title, {
		ref,
		"data-slot": "popover-title",
		className: cn("", className),
		...props,
		children
	});
}
PopoverTitle.displayName = "PopoverTitle";
function PopoverDescription({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("p", {
		ref,
		"data-slot": "popover-description",
		className: cn("text-muted-foreground", className),
		...props
	});
}
PopoverDescription.displayName = "PopoverDescription";
export { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverFooter, PopoverHeader, PopoverTitle, PopoverTrigger };

//# sourceMappingURL=popover.js.map