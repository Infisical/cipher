"use client";
import { useIsMobile } from "../hooks/use-mobile.js";
import { useCollisionBoundary, usePortalContainer } from "../scope.js";
import { FrameScope } from "../lib/frame-context.js";
import { useControllableState } from "../lib/use-controllable-state.js";
import { cn } from "../lib/utils.js";
import { EmptySurface } from "./empty.js";
import { MobileDrawer } from "./mobile-drawer.js";
import menu_module_default from "./menu.module.js";
import * as React from "react";
import { jsx } from "react/jsx-runtime";
import { HoverCard as HoverCard$1 } from "radix-ui";
import { useComposedRefs } from "radix-ui/internal";
// src/ui/hover-card.tsx
/** Set only while the card is a drawer: mobile="drawer" and below the mobile breakpoint. */
var HoverCardDrawerContext = React.createContext(null);
function DrawerHoverCard({ title, open: openProp, defaultOpen = false, onOpenChange, ...props }) {
	const narrow = useIsMobile();
	const id = React.useId();
	const trigger = React.useRef(null);
	const [open, setOpen] = useControllableState({
		value: openProp,
		defaultValue: defaultOpen,
		onChange: onOpenChange
	});
	return /* @__PURE__ */ jsx(HoverCardDrawerContext, {
		value: narrow ? {
			id,
			title,
			open,
			setOpen,
			trigger
		} : null,
		children: /* @__PURE__ */ jsx(HoverCard$1.Root, {
			"data-slot": "hover-card",
			...props,
			open: open && !narrow,
			onOpenChange: (next) => {
				if (!narrow) setOpen(next);
			}
		})
	});
}
/**
* With mobile="drawer", HoverCardContent opens in a bottom drawer below 768px when the trigger is
* pressed, and hover and focus don't open it. Make the trigger a button, since a link would navigate
* on the same press. The content's className, style, width and placement props don't reach the drawer.
*/
function HoverCard({ mobile, mobileTitle, ...props }) {
	if (mobile === "drawer") return /* @__PURE__ */ jsx(DrawerHoverCard, {
		title: mobileTitle,
		...props
	});
	return /* @__PURE__ */ jsx(HoverCardDrawerContext, {
		value: null,
		children: /* @__PURE__ */ jsx(HoverCard$1.Root, {
			"data-slot": "hover-card",
			...props
		})
	});
}
function HoverCardTrigger({ ref, onClick, ...props }) {
	const drawer = React.useContext(HoverCardDrawerContext);
	const setRefs = useComposedRefs(ref, drawer?.trigger);
	return /* @__PURE__ */ jsx(HoverCard$1.Trigger, {
		ref: setRefs,
		"data-slot": "hover-card-trigger",
		...drawer && {
			"aria-haspopup": "dialog",
			"aria-expanded": drawer.open,
			"aria-controls": drawer.open ? drawer.id : void 0,
			"data-state": drawer.open ? "open" : "closed"
		},
		...props,
		onClick: drawer ? (event) => {
			onClick?.(event);
			if (!event.defaultPrevented) drawer.setOpen(!drawer.open);
		} : onClick
	});
}
HoverCardTrigger.displayName = "HoverCardTrigger";
function HoverCardContent({ className, collisionPadding = 16, align = "center", sideOffset = 4, width = "default", flush, ref, children, ...props }) {
	const drawer = React.useContext(HoverCardDrawerContext);
	const container = usePortalContainer();
	const boundary = useCollisionBoundary();
	if (drawer) {
		const { side, alignOffset, avoidCollisions, sticky, hideWhenDetached, arrowPadding, updatePositionStrategy, collisionBoundary, style, ...drawerProps } = props;
		return /* @__PURE__ */ jsx(MobileDrawer, {
			id: drawer.id,
			...drawerProps,
			ref,
			title: drawer.title,
			open: drawer.open,
			onOpenChange: drawer.setOpen,
			trigger: drawer.trigger,
			children
		});
	}
	return /* @__PURE__ */ jsx(HoverCard$1.Portal, {
		container,
		"data-slot": "hover-card-portal",
		children: /* @__PURE__ */ jsx(HoverCard$1.Content, {
			ref,
			"data-slot": "hover-card-content",
			"data-width": width,
			"data-flush": flush,
			collisionPadding,
			collisionBoundary: boundary,
			align,
			sideOffset,
			className: cn("z-50", menu_module_default.surface, menu_module_default.card, menu_module_default.motion, className),
			...props,
			children: /* @__PURE__ */ jsx(FrameScope, {
				framed: false,
				children: /* @__PURE__ */ jsx(EmptySurface, { children })
			})
		})
	});
}
HoverCardContent.displayName = "HoverCardContent";
export { HoverCard, HoverCardContent, HoverCardTrigger };

//# sourceMappingURL=hover-card.js.map