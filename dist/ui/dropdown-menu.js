"use client";
import { useCollisionBoundary, usePortalContainer } from "../scope.js";
import { ListHighlight } from "../lib/list-highlight.js";
import { MenuInLayerContext, rowActionClose, useInheritedModal, useMenuPrimitive } from "../lib/menu-kind.js";
import { cn } from "../lib/utils.js";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { menuRowContent, menuShortcutContent } from "./menu-content.js";
import { useMenuInset } from "./menu-inset.js";
import { useSubPlacement } from "./menu-sub-placement.js";
import { LabelTip, useReason } from "./tooltip.js";
import menu_module_default from "./menu.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { DropdownMenu as DropdownMenu$1 } from "radix-ui";
import { useComposedRefs } from "radix-ui/internal";
// src/ui/dropdown-menu.tsx
var TriggerNodeContext = React.createContext(null);
function DropdownMenu({ modal, onOpenChange, ...props }) {
	const [inheritedModal, trackOpen, inLayer] = useInheritedModal(modal, props.open, props.defaultOpen);
	const triggerNode = React.useRef(null);
	return /* @__PURE__ */ jsx(MenuInLayerContext, {
		value: inLayer,
		children: /* @__PURE__ */ jsx(TriggerNodeContext, {
			value: triggerNode,
			children: /* @__PURE__ */ jsx(DropdownMenu$1.Root, {
				"data-slot": "dropdown-menu",
				...props,
				modal: inheritedModal,
				onOpenChange: (open) => {
					trackOpen(open);
					onOpenChange?.(open);
				}
			})
		})
	});
}
function DropdownMenuPortal({ ...props }) {
	return /* @__PURE__ */ jsx(DropdownMenu$1.Portal, {
		container: usePortalContainer(),
		"data-slot": "dropdown-menu-portal",
		...props
	});
}
function DropdownMenuTrigger({ className, asChild, children, ref, ...props }) {
	const triggerNode = React.useContext(TriggerNodeContext);
	const setRefs = useComposedRefs(ref, (node) => {
		if (triggerNode) triggerNode.current = node;
	});
	return asChild ? /* @__PURE__ */ jsx(DropdownMenu$1.Trigger, {
		ref: setRefs,
		asChild: true,
		"data-slot": "dropdown-menu-trigger",
		className,
		...props,
		children
	}) : /* @__PURE__ */ jsx(DropdownMenu$1.Trigger, {
		ref: setRefs,
		asChild: true,
		"data-slot": "dropdown-menu-trigger",
		...props,
		children: /* @__PURE__ */ jsx(Button, {
			type: "button",
			variant: "outline",
			className,
			children
		})
	});
}
DropdownMenuTrigger.displayName = "DropdownMenuTrigger";
function DropdownMenuContent({ className, children, collisionPadding = 16, align = "start", sideOffset = 4, onCloseAutoFocus, ref, ...props }) {
	const insetRef = useMenuInset();
	const inLayer = React.useContext(MenuInLayerContext);
	const triggerNode = React.useContext(TriggerNodeContext);
	return /* @__PURE__ */ jsx(DropdownMenu$1.Portal, {
		container: usePortalContainer(),
		children: /* @__PURE__ */ jsx(DropdownMenu$1.Content, {
			ref,
			"data-slot": "dropdown-menu-content",
			collisionPadding,
			collisionBoundary: useCollisionBoundary(),
			sideOffset,
			align,
			className: cn("z-50", menu_module_default.surface, menu_module_default.panel, menu_module_default.scrollHost, menu_module_default.motion, className),
			...props,
			onCloseAutoFocus: (event) => {
				onCloseAutoFocus?.(event);
				if (event.defaultPrevented || !inLayer) return;
				event.preventDefault();
				triggerNode?.current?.focus({ preventScroll: true });
			},
			children: /* @__PURE__ */ jsxs("div", {
				ref: insetRef,
				"data-slot": "dropdown-menu-scroll",
				"data-scroll-fade": "y",
				className: cn(menu_module_default.scroller, menu_module_default.inset),
				children: [children, /* @__PURE__ */ jsx(ListHighlight, { tip: LabelTip })]
			})
		})
	});
}
DropdownMenuContent.displayName = "DropdownMenuContent";
function DropdownMenuGroup({ ref, ...props }) {
	const Primitive = useMenuPrimitive();
	return /* @__PURE__ */ jsx(Primitive.Group, {
		ref,
		"data-slot": "dropdown-menu-group",
		...props
	});
}
DropdownMenuGroup.displayName = "DropdownMenuGroup";
var moveFromAction = (event) => {
	const button = event.currentTarget;
	const row = button.parentElement?.previousElementSibling;
	if (event.key === " ") event.stopPropagation();
	if (event.key === "ArrowLeft") (button.previousElementSibling ?? row)?.focus();
	else if (event.key === "ArrowRight") button.nextElementSibling?.focus();
	else if ([
		"ArrowUp",
		"ArrowDown",
		"Home",
		"End"
	].includes(event.key)) {
		row?.focus();
		row?.dispatchEvent(new KeyboardEvent("keydown", {
			key: event.key,
			bubbles: true,
			cancelable: true
		}));
	} else return;
	event.preventDefault();
};
/** The actions row shared by every menu item kind: the trailing buttons, their keyboard and pointer handling, and closing the menu through the row's own select path without running its onSelect or onClick. */
function useRowActions(actions, { onClick, onKeyDown, onPointerLeave }) {
	const [actionFocused, setActionFocused] = React.useState(false);
	const rowProps = {
		...actionFocused && { "data-highlighted": "" },
		onClick: (event) => {
			if (!rowActionClose.active) onClick?.(event);
		},
		onKeyDown: (event) => {
			onKeyDown?.(event);
			if (!actions?.length || event.defaultPrevented || event.target !== event.currentTarget) return;
			if (event.key !== "ArrowRight") return;
			event.preventDefault();
			(event.currentTarget.nextElementSibling?.firstElementChild)?.focus();
		},
		onPointerLeave: (event) => {
			onPointerLeave?.(event);
			const into = event.relatedTarget;
			if (actions?.length && into instanceof Node && event.currentTarget.nextElementSibling?.contains(into)) event.preventDefault();
		}
	};
	const wrap = (item) => actions?.length ? /* @__PURE__ */ jsxs("div", {
		role: "none",
		"data-slot": "dropdown-menu-item-row",
		className: menu_module_default.actionRow,
		style: { "--cipher-menu-action-count": actions.length },
		children: [item, /* @__PURE__ */ jsx("div", {
			role: "none",
			"data-slot": "dropdown-menu-item-actions",
			className: menu_module_default.actions,
			onFocus: () => setActionFocused(true),
			onBlur: (event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) setActionFocused(false);
			},
			onPointerLeave: (event) => {
				const row = event.currentTarget.previousElementSibling;
				const into = event.relatedTarget;
				if (event.pointerType !== "mouse" || event.currentTarget.contains(document.activeElement)) return;
				if (into instanceof Node && row?.contains(into)) return;
				event.currentTarget.closest("[data-radix-menu-content]")?.focus();
			},
			children: actions.map((action) => /* @__PURE__ */ jsx(Button, {
				variant: action.variant === "destructive" ? "danger-ghost" : "ghost",
				size: "icon-xs",
				icon: action.icon,
				iconOnly: true,
				tabIndex: -1,
				onKeyDown: moveFromAction,
				onClick: (event) => {
					action.onSelect(event);
					if (event.defaultPrevented) return;
					const row = event.currentTarget.parentElement?.previousElementSibling;
					const view = event.currentTarget.ownerDocument.defaultView;
					const stayOnPage = (click) => click.preventDefault();
					view?.addEventListener("click", stayOnPage);
					rowActionClose.active = true;
					row?.click();
					rowActionClose.active = false;
					view?.removeEventListener("click", stayOnPage);
				},
				children: action.label
			}, action.label))
		})]
	}) : item;
	return {
		rowProps,
		wrap
	};
}
function DropdownMenuItem({ className, inset, variant = "default", description, disabledReason, disabledHint, actions, onSelect, onClick, onClickCapture, onAuxClickCapture, onKeyDown, onPointerLeave, children, ref, ...props }) {
	const Primitive = useMenuPrimitive();
	const rowActions = useRowActions(actions, {
		onClick,
		onKeyDown,
		onPointerLeave
	});
	const reason = disabledReason || void 0;
	const reasonTooltip = useReason(reason);
	const rowDescription = reason ? disabledHint ?? description : description;
	const slotted = props.asChild && React.isValidElement(children) ? children : null;
	return rowActions.wrap(reasonTooltip.wrap(/* @__PURE__ */ jsx(Primitive.Item, {
		ref,
		"data-slot": "dropdown-menu-item",
		"data-inset": inset,
		"data-variant": variant,
		"data-disabled-reason": reason ? "" : void 0,
		className: cn(menu_module_default.row, className),
		...props,
		...rowActions.rowProps,
		"aria-disabled": reason ? true : props["aria-disabled"],
		"aria-describedby": reasonTooltip.describedBy(props["aria-describedby"]),
		onClickCapture: (event) => {
			if (reason && !rowActionClose.active) {
				event.preventDefault();
				event.stopPropagation();
				return;
			}
			onClickCapture?.(event);
		},
		onAuxClickCapture: (event) => {
			if (reason) {
				event.preventDefault();
				event.stopPropagation();
				return;
			}
			onAuxClickCapture?.(event);
		},
		onSelect: (event) => {
			if (rowActionClose.active) return;
			if (reason) {
				event.preventDefault();
				return;
			}
			onSelect?.(event);
		},
		children: slotted ? React.cloneElement(slotted, void 0, menuRowContent(slotted.props.children, rowDescription), reasonTooltip.description) : /* @__PURE__ */ jsxs(Fragment, { children: [menuRowContent(children, rowDescription), reasonTooltip.description] })
	})));
}
DropdownMenuItem.displayName = "DropdownMenuItem";
function DropdownMenuCheckboxItem({ className, children, description, checked, onCheckedChange, inset, actions, onSelect, onClick, onKeyDown, onPointerLeave, closeOnSelect = false, ref, ...props }) {
	const Primitive = useMenuPrimitive();
	const rowActions = useRowActions(actions, {
		onClick,
		onKeyDown,
		onPointerLeave
	});
	return rowActions.wrap(/* @__PURE__ */ jsxs(Primitive.CheckboxItem, {
		ref,
		"data-slot": "dropdown-menu-checkbox-item",
		"data-inset": inset,
		className: cn(menu_module_default.row, className),
		checked,
		...props,
		...rowActions.rowProps,
		onCheckedChange: (next) => {
			if (!rowActionClose.active) onCheckedChange?.(next);
		},
		onSelect: (event) => {
			if (rowActionClose.active) return;
			onSelect?.(event);
			if (!closeOnSelect) event.preventDefault();
		},
		children: [/* @__PURE__ */ jsx("span", {
			className: menu_module_default.indicator,
			"data-slot": "dropdown-menu-checkbox-item-indicator",
			children: /* @__PURE__ */ jsx(Primitive.ItemIndicator, { children: /* @__PURE__ */ jsx(Icon, { name: "check" }) })
		}), menuRowContent(children, description)]
	}));
}
DropdownMenuCheckboxItem.displayName = "DropdownMenuCheckboxItem";
function DropdownMenuRadioGroup({ ref, onValueChange, ...props }) {
	const Primitive = useMenuPrimitive();
	return /* @__PURE__ */ jsx(Primitive.RadioGroup, {
		ref,
		"data-slot": "dropdown-menu-radio-group",
		...props,
		onValueChange: (value) => {
			if (!rowActionClose.active) onValueChange?.(value);
		}
	});
}
DropdownMenuRadioGroup.displayName = "DropdownMenuRadioGroup";
function DropdownMenuRadioItem({ className, children, description, inset, actions, onSelect, onClick, onKeyDown, onPointerLeave, closeOnSelect = false, ref, ...props }) {
	const Primitive = useMenuPrimitive();
	const rowActions = useRowActions(actions, {
		onClick,
		onKeyDown,
		onPointerLeave
	});
	return rowActions.wrap(/* @__PURE__ */ jsxs(Primitive.RadioItem, {
		ref,
		"data-slot": "dropdown-menu-radio-item",
		"data-inset": inset,
		className: cn(menu_module_default.row, className),
		...props,
		...rowActions.rowProps,
		onSelect: (event) => {
			if (rowActionClose.active) return;
			onSelect?.(event);
			if (!closeOnSelect) event.preventDefault();
		},
		children: [/* @__PURE__ */ jsx("span", {
			className: menu_module_default.indicator,
			"data-slot": "dropdown-menu-radio-item-indicator",
			children: /* @__PURE__ */ jsx(Primitive.ItemIndicator, { children: /* @__PURE__ */ jsx(Icon, { name: "check" }) })
		}), menuRowContent(children, description)]
	}));
}
DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";
function DropdownMenuLabel({ className, inset, ref, ...props }) {
	const Primitive = useMenuPrimitive();
	return /* @__PURE__ */ jsx(Primitive.Label, {
		ref,
		"data-slot": "dropdown-menu-label",
		"data-inset": inset,
		className: cn(menu_module_default.label, className),
		...props
	});
}
DropdownMenuLabel.displayName = "DropdownMenuLabel";
function DropdownMenuSeparator({ className, ref, ...props }) {
	const Primitive = useMenuPrimitive();
	return /* @__PURE__ */ jsx(Primitive.Separator, {
		ref,
		"data-slot": "dropdown-menu-separator",
		className: cn(menu_module_default.separator, className),
		...props
	});
}
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";
function DropdownMenuShortcut({ className, children, ref, ...props }) {
	return /* @__PURE__ */ jsx("span", {
		ref,
		"data-slot": "dropdown-menu-shortcut",
		className: cn(menu_module_default.shortcut, className),
		...props,
		children: menuShortcutContent(children)
	});
}
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";
function DropdownMenuSub({ ...props }) {
	const Primitive = useMenuPrimitive();
	return /* @__PURE__ */ jsx(Primitive.Sub, {
		"data-slot": "dropdown-menu-sub",
		...props
	});
}
function DropdownMenuSubTrigger({ className, inset, children, ref, ...props }) {
	const Primitive = useMenuPrimitive();
	return /* @__PURE__ */ jsxs(Primitive.SubTrigger, {
		ref,
		"data-slot": "dropdown-menu-sub-trigger",
		"data-inset": inset,
		className: cn(menu_module_default.row, className),
		...props,
		children: [menuRowContent(children), /* @__PURE__ */ jsx(Icon, {
			name: "chev-right",
			className: menu_module_default.trail
		})]
	});
}
DropdownMenuSubTrigger.displayName = "DropdownMenuSubTrigger";
function DropdownMenuSubContent({ className, children, collisionPadding = 16, sideOffset = 4, alignOffset = -3, ref, ...props }) {
	const Primitive = useMenuPrimitive();
	const insetRef = useMenuInset();
	const placement = useSubPlacement(ref, {
		sideOffset,
		alignOffset,
		collisionPadding
	});
	return /* @__PURE__ */ jsx(Primitive.Portal, {
		container: usePortalContainer(),
		children: /* @__PURE__ */ jsx(Primitive.SubContent, {
			ref: placement.ref,
			"data-slot": "dropdown-menu-sub-content",
			collisionPadding,
			collisionBoundary: useCollisionBoundary(),
			sideOffset: placement.sideOffset,
			alignOffset: placement.alignOffset,
			className: cn("z-50", menu_module_default.surface, menu_module_default.panel, menu_module_default.sub, menu_module_default.scrollHost, menu_module_default.motion, className),
			...props,
			children: /* @__PURE__ */ jsxs("div", {
				ref: insetRef,
				"data-slot": "dropdown-menu-sub-scroll",
				"data-scroll-fade": "y",
				className: cn(menu_module_default.scroller, menu_module_default.inset),
				children: [children, /* @__PURE__ */ jsx(ListHighlight, { tip: LabelTip })]
			})
		})
	});
}
DropdownMenuSubContent.displayName = "DropdownMenuSubContent";
export { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuPortal, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger };

//# sourceMappingURL=dropdown-menu.js.map