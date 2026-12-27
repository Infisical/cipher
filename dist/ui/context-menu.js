"use client";
import { useCollisionBoundary, usePortalContainer } from "../scope.js";
import { ListHighlight } from "../lib/list-highlight.js";
import { MenuInLayerContext, MenuKindContext, rowActionClose, useInheritedModal } from "../lib/menu-kind.js";
import { cn } from "../lib/utils.js";
import { DropdownMenuItem } from "./dropdown-menu.js";
import { Icon } from "./icon.js";
import { menuRowContent, menuShortcutContent } from "./menu-content.js";
import { useMenuInset } from "./menu-inset.js";
import { useSubPlacement } from "./menu-sub-placement.js";
import menu_module_default from "./menu.module.js";
import { LabelTip } from "./tooltip.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { ContextMenu as ContextMenu$1 } from "radix-ui";
// src/ui/context-menu.tsx
/**
* Whether a pointer has pressed inside the open menu. Radix selects the item under a pointerup that
* had no pointerdown on it, so the release of the opening right-click or long press would select
* whichever item the menu placed under the cursor. Items take pointer releases only after a press.
*/
var PressedSinceOpenContext = React.createContext(null);
var FocusBeforeOpenContext = React.createContext(null);
var TriggerNodeContext = React.createContext(null);
/** Like a native context menu, an open menu closes when the window or a scroller holding its trigger scrolls, since it is anchored to the pointer and would otherwise drift from what was right-clicked. Scrolling the menu itself, or anything else, keeps it open. */
function ContextMenu({ modal, open: openProp, onOpenChange, ...props }) {
	const pressedSinceOpen = React.useRef(false);
	const triggerNode = React.useRef(null);
	const [localOpen, setLocalOpen] = React.useState(false);
	const open = openProp ?? localOpen;
	const [inheritedModal, trackOpen, inLayer] = useInheritedModal(modal, openProp, void 0);
	const focusBeforeOpen = React.useRef(null);
	const changeOpen = (next) => {
		if (next) focusBeforeOpen.current = document.activeElement;
		setLocalOpen(next);
		trackOpen(next);
		onOpenChange?.(next);
	};
	const closeOnScroll = React.useEffectEvent((event) => {
		if (event.target instanceof Node && event.target.contains(triggerNode.current)) changeOpen(false);
	});
	React.useEffect(() => {
		if (!open) return;
		const onScroll = (event) => closeOnScroll(event);
		document.addEventListener("scroll", onScroll, {
			capture: true,
			passive: true
		});
		return () => document.removeEventListener("scroll", onScroll, { capture: true });
	}, [open]);
	return /* @__PURE__ */ jsx(PressedSinceOpenContext, {
		value: pressedSinceOpen,
		children: /* @__PURE__ */ jsx(TriggerNodeContext, {
			value: triggerNode,
			children: /* @__PURE__ */ jsx(MenuInLayerContext, {
				value: inLayer,
				children: /* @__PURE__ */ jsx(FocusBeforeOpenContext, {
					value: focusBeforeOpen,
					children: /* @__PURE__ */ jsx(ContextMenu$1.Root, {
						"data-slot": "context-menu",
						...props,
						open,
						modal: inheritedModal,
						onOpenChange: changeOpen
					})
				})
			})
		})
	});
}
function ContextMenuTrigger({ className, disabled, onKeyDown, onContextMenuCapture, ref, ...props }) {
	const pressedSinceOpen = React.useContext(PressedSinceOpenContext);
	const triggerNode = React.useContext(TriggerNodeContext);
	const setRefs = React.useCallback((node) => {
		if (triggerNode) triggerNode.current = node;
		if (typeof ref === "function") return ref(node);
		if (ref) ref.current = node;
	}, [ref, triggerNode]);
	return /* @__PURE__ */ jsx(ContextMenu$1.Trigger, {
		ref: setRefs,
		"data-slot": "context-menu-trigger",
		className: cn("select-none", className),
		disabled,
		...props,
		onContextMenuCapture: (event) => {
			onContextMenuCapture?.(event);
			if (pressedSinceOpen) pressedSinceOpen.current = false;
		},
		onKeyDown: (event) => {
			onKeyDown?.(event);
			if (event.defaultPrevented || disabled || event.repeat) return;
			if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
			event.preventDefault();
			const rect = event.currentTarget.getBoundingClientRect();
			event.currentTarget.dispatchEvent(new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
				clientX: rect.left + rect.width / 2,
				clientY: rect.top + rect.height / 2
			}));
		}
	});
}
ContextMenuTrigger.displayName = "ContextMenuTrigger";
function ContextMenuGroup({ ref, ...props }) {
	return /* @__PURE__ */ jsx(ContextMenu$1.Group, {
		ref,
		"data-slot": "context-menu-group",
		...props
	});
}
ContextMenuGroup.displayName = "ContextMenuGroup";
function ContextMenuPortal({ ...props }) {
	return /* @__PURE__ */ jsx(ContextMenu$1.Portal, {
		container: usePortalContainer(),
		"data-slot": "context-menu-portal",
		...props
	});
}
function ContextMenuSub({ ...props }) {
	return /* @__PURE__ */ jsx(ContextMenu$1.Sub, {
		"data-slot": "context-menu-sub",
		...props
	});
}
function ContextMenuRadioGroup({ ref, onValueChange, ...props }) {
	return /* @__PURE__ */ jsx(ContextMenu$1.RadioGroup, {
		ref,
		"data-slot": "context-menu-radio-group",
		...props,
		onValueChange: (value) => {
			if (!rowActionClose.active) onValueChange?.(value);
		}
	});
}
ContextMenuRadioGroup.displayName = "ContextMenuRadioGroup";
function ContextMenuContent({ className, children, collisionPadding = 16, onPointerDownCapture, onPointerUpCapture, onCloseAutoFocus, ref, ...props }) {
	const pressedSinceOpen = React.useContext(PressedSinceOpenContext);
	const insetRef = useMenuInset();
	const inLayer = React.useContext(MenuInLayerContext);
	const focusBeforeOpen = React.useContext(FocusBeforeOpenContext);
	return /* @__PURE__ */ jsx(ContextMenu$1.Portal, {
		container: usePortalContainer(),
		children: /* @__PURE__ */ jsx(ContextMenu$1.Content, {
			ref,
			"data-slot": "context-menu-content",
			collisionPadding,
			collisionBoundary: useCollisionBoundary(),
			className: cn("z-50", menu_module_default.surface, menu_module_default.panel, menu_module_default.scrollHost, menu_module_default.motion, className),
			...props,
			onPointerDownCapture: (event) => {
				onPointerDownCapture?.(event);
				if (pressedSinceOpen) pressedSinceOpen.current = true;
			},
			onPointerUpCapture: (event) => {
				onPointerUpCapture?.(event);
				if (pressedSinceOpen && !pressedSinceOpen.current) event.preventDefault();
			},
			onCloseAutoFocus: (event) => {
				onCloseAutoFocus?.(event);
				if (event.defaultPrevented || !inLayer) return;
				event.preventDefault();
				const previous = focusBeforeOpen?.current;
				if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
			},
			children: /* @__PURE__ */ jsxs("div", {
				ref: insetRef,
				"data-slot": "context-menu-scroll",
				"data-scroll-fade": "y",
				className: cn(menu_module_default.scroller, menu_module_default.inset),
				children: [/* @__PURE__ */ jsx(MenuKindContext, {
					value: "context",
					children
				}), /* @__PURE__ */ jsx(ListHighlight, { tip: LabelTip })]
			})
		})
	});
}
ContextMenuContent.displayName = "ContextMenuContent";
function ContextMenuItem(props) {
	return /* @__PURE__ */ jsx(MenuKindContext, {
		value: "context",
		children: /* @__PURE__ */ jsx(DropdownMenuItem, {
			"data-slot": "context-menu-item",
			...props
		})
	});
}
ContextMenuItem.displayName = "ContextMenuItem";
function ContextMenuSubTrigger({ className, inset, children, ref, ...props }) {
	return /* @__PURE__ */ jsxs(ContextMenu$1.SubTrigger, {
		ref,
		"data-slot": "context-menu-sub-trigger",
		"data-inset": inset,
		className: cn(menu_module_default.row, className),
		...props,
		children: [menuRowContent(children), /* @__PURE__ */ jsx(Icon, {
			name: "chev-right",
			className: menu_module_default.trail
		})]
	});
}
ContextMenuSubTrigger.displayName = "ContextMenuSubTrigger";
function ContextMenuSubContent({ className, children, collisionPadding = 16, sideOffset = 4, alignOffset = -3, ref, ...props }) {
	const insetRef = useMenuInset();
	const placement = useSubPlacement(ref, {
		sideOffset,
		alignOffset,
		collisionPadding
	});
	return /* @__PURE__ */ jsx(ContextMenu$1.Portal, {
		container: usePortalContainer(),
		children: /* @__PURE__ */ jsx(ContextMenu$1.SubContent, {
			ref: placement.ref,
			"data-slot": "context-menu-sub-content",
			collisionPadding,
			collisionBoundary: useCollisionBoundary(),
			sideOffset: placement.sideOffset,
			alignOffset: placement.alignOffset,
			className: cn("z-50", menu_module_default.surface, menu_module_default.panel, menu_module_default.sub, menu_module_default.scrollHost, menu_module_default.motion, className),
			...props,
			children: /* @__PURE__ */ jsxs("div", {
				ref: insetRef,
				"data-slot": "context-menu-sub-scroll",
				"data-scroll-fade": "y",
				className: cn(menu_module_default.scroller, menu_module_default.inset),
				children: [/* @__PURE__ */ jsx(MenuKindContext, {
					value: "context",
					children
				}), /* @__PURE__ */ jsx(ListHighlight, { tip: LabelTip })]
			})
		})
	});
}
ContextMenuSubContent.displayName = "ContextMenuSubContent";
function ContextMenuCheckboxItem({ className, children, description, checked, inset, onSelect, closeOnSelect = false, ref, ...props }) {
	return /* @__PURE__ */ jsxs(ContextMenu$1.CheckboxItem, {
		ref,
		"data-slot": "context-menu-checkbox-item",
		"data-inset": inset,
		className: cn(menu_module_default.row, className),
		checked,
		...props,
		onSelect: (event) => {
			onSelect?.(event);
			if (!closeOnSelect) event.preventDefault();
		},
		children: [/* @__PURE__ */ jsx("span", {
			className: menu_module_default.indicator,
			children: /* @__PURE__ */ jsx(ContextMenu$1.ItemIndicator, { children: /* @__PURE__ */ jsx(Icon, { name: "check" }) })
		}), menuRowContent(children, description)]
	});
}
ContextMenuCheckboxItem.displayName = "ContextMenuCheckboxItem";
function ContextMenuRadioItem({ className, children, description, inset, onSelect, closeOnSelect = false, ref, ...props }) {
	return /* @__PURE__ */ jsxs(ContextMenu$1.RadioItem, {
		ref,
		"data-slot": "context-menu-radio-item",
		"data-inset": inset,
		className: cn(menu_module_default.row, className),
		...props,
		onSelect: (event) => {
			onSelect?.(event);
			if (!closeOnSelect) event.preventDefault();
		},
		children: [/* @__PURE__ */ jsx("span", {
			className: menu_module_default.indicator,
			children: /* @__PURE__ */ jsx(ContextMenu$1.ItemIndicator, { children: /* @__PURE__ */ jsx(Icon, { name: "check" }) })
		}), menuRowContent(children, description)]
	});
}
ContextMenuRadioItem.displayName = "ContextMenuRadioItem";
function ContextMenuLabel({ className, inset, ref, ...props }) {
	return /* @__PURE__ */ jsx(ContextMenu$1.Label, {
		ref,
		"data-slot": "context-menu-label",
		"data-inset": inset,
		className: cn(menu_module_default.label, className),
		...props
	});
}
ContextMenuLabel.displayName = "ContextMenuLabel";
function ContextMenuSeparator({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx(ContextMenu$1.Separator, {
		ref,
		"data-slot": "context-menu-separator",
		className: cn(menu_module_default.separator, className),
		...props
	});
}
ContextMenuSeparator.displayName = "ContextMenuSeparator";
function ContextMenuShortcut({ className, children, ref, ...props }) {
	return /* @__PURE__ */ jsx("span", {
		ref,
		"data-slot": "context-menu-shortcut",
		className: cn(menu_module_default.shortcut, className),
		...props,
		children: menuShortcutContent(children)
	});
}
ContextMenuShortcut.displayName = "ContextMenuShortcut";
export { ContextMenu, ContextMenuCheckboxItem, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuLabel, ContextMenuPortal, ContextMenuRadioGroup, ContextMenuRadioItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger };

//# sourceMappingURL=context-menu.js.map