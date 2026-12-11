"use client";
import { ActionLabelCollapseContext } from "../lib/header-actions.js";
import { cn } from "../lib/utils.js";
import { Icon } from "./icon.js";
import { Spinner } from "./spinner.js";
import { Tooltip as Tooltip$1, useReason } from "./tooltip.js";
import button_geometry_module_default from "./button-geometry.module.js";
import button_material_module_default from "./button-material.module.js";
import controls_module_default from "./controls.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Slot } from "radix-ui";
import { cva } from "class-variance-authority";
// src/ui/button.tsx
var buttonVariants = cva([
	button_geometry_module_default.button,
	controls_module_default.focusOutline,
	"group/button inline-flex shrink-0 items-center justify-center border-transparent bg-clip-border whitespace-nowrap select-none disabled:pointer-events-none aria-invalid:border-[color:var(--cipher-control-invalid-border)] [&_svg]:pointer-events-none [&_svg]:shrink-0"
], {
	variants: {
		variant: {
			primary: button_material_module_default.ink,
			accent: button_material_module_default.material,
			"danger-ghost": "text-destructive hover:bg-destructive/10",
			default: button_material_module_default.ink,
			outline: ["border-[color:var(--cipher-action-outline-border)] bg-[color:var(--cipher-action-outline-surface)] hover:bg-[color:var(--cipher-action-outline-hover)] hover:text-foreground [&[aria-haspopup]:is([data-state=open],[aria-expanded=true])]:bg-muted [&[aria-haspopup]:is([data-state=open],[aria-expanded=true])]:text-foreground", button_material_module_default.neutralSelection],
			secondary: ["bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] [&[aria-haspopup]:is([data-state=open],[aria-expanded=true])]:bg-secondary [&[aria-haspopup]:is([data-state=open],[aria-expanded=true])]:text-secondary-foreground", button_material_module_default.neutralSelection],
			ghost: ["hover:bg-[color:var(--cipher-action-ghost-hover)] hover:text-foreground [&[aria-haspopup]:is([data-state=open],[aria-expanded=true])]:bg-[color:var(--cipher-action-ghost-hover)] [&[aria-haspopup]:is([data-state=open],[aria-expanded=true])]:text-foreground", button_material_module_default.neutralSelection],
			bare: button_material_module_default.bare,
			destructive: button_material_module_default.danger,
			success: button_material_module_default.success,
			link: button_material_module_default.link
		},
		size: {
			md: button_geometry_module_default.regular,
			default: button_geometry_module_default.default,
			xs: button_geometry_module_default.extraSmall,
			sm: button_geometry_module_default.default,
			lg: button_geometry_module_default.large,
			icon: button_geometry_module_default.icon,
			"icon-xs": button_geometry_module_default.iconExtraSmall,
			"icon-sm": button_geometry_module_default.iconSmall,
			"icon-lg": button_geometry_module_default.iconLarge,
			"icon-row": button_geometry_module_default.iconRow
		}
	},
	compoundVariants: [{
		variant: [
			"primary",
			"default",
			"danger-ghost",
			"outline",
			"secondary",
			"ghost",
			"bare",
			"link"
		],
		className: [
			button_material_module_default.paintTransition,
			"disabled:opacity-50",
			button_material_module_default.reasonDisabled
		]
	}, {
		variant: ["destructive", "success"],
		className: button_material_module_default.paintTransition
	}],
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
function Button({ className, variant = "default", size = "default", asChild = false, loading: loadingProp, loadingLabel, icon, iconRight, iconOnly: iconOnlyProp = false, selected, disabledReason, cornerBadge, layout, underline, applied = false, edited = false, children, onClickCapture, onPointerDownCapture, onKeyDownCapture, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, style, type, ref, ...props }) {
	const Comp = asChild ? Slot.Root : "button";
	const loading = loadingProp ?? false;
	const reason = disabledReason || void 0;
	const reasonTooltip = useReason(reason);
	const editedId = React.useId();
	const describedBy = reasonTooltip.describedBy([
		edited ? editedId : void 0,
		props["aria-describedby"],
		asChild && React.isValidElement(children) ? children.props["aria-describedby"] : void 0
	].filter(Boolean).join(" ") || void 0);
	const headerCollapsed = React.useContext(ActionLabelCollapseContext);
	const collapsible = headerCollapsed !== void 0 && Boolean(icon) && !iconOnlyProp && layout !== "trigger" && !reason;
	const iconOnly = iconOnlyProp || collapsible && headerCollapsed;
	const inactive = loading || Boolean(reason) || props.disabled || props["aria-disabled"] === true || props["aria-disabled"] === "true";
	const material = variant === "accent";
	const iconToggle = (selected ?? props["aria-pressed"]) !== void 0 && (iconOnly || size?.startsWith("icon"));
	const resolvedVariant = variant === "ghost" && iconToggle ? "bare" : variant;
	const preventActivation = (event) => {
		event.preventDefault();
		event.stopPropagation();
	};
	const popup = props["aria-haspopup"];
	const hasPopup = popup !== void 0 && popup !== false && popup !== "false";
	const activationKey = (key) => key === "Enter" || key === " " || hasPopup && (key === "ArrowDown" || key === "ArrowUp");
	const progress = /* @__PURE__ */ jsx(Spinner, {
		"data-slot": "button-progress",
		className: button_material_module_default.progress,
		"data-active": loading || void 0
	});
	let iconSize = 14;
	if (size === "xs" || size === "icon-xs") iconSize = 12;
	else if (size === "md" || size === "lg") iconSize = 16;
	else if (size === "icon-row") iconSize = void 0;
	const iconDimension = iconSize === void 0 ? void 0 : iconOnly || size?.startsWith("icon") ? `var(--cipher-button-icon-size, ${iconSize}px)` : "var(--cipher-action-icon-size)";
	const trigger = layout === "trigger";
	const gateTooltip = (handler) => (event) => {
		handler?.(event);
		if (!headerCollapsed) event.preventDefault();
	};
	const editedMarker = edited ? /* @__PURE__ */ jsx("span", {
		"aria-hidden": true,
		"data-slot": "button-edited",
		className: button_geometry_module_default.editedDot
	}) : null;
	const editedDescription = edited ? /* @__PURE__ */ jsx("span", {
		id: editedId,
		hidden: true,
		children: "Edited"
	}) : null;
	const content = (label) => {
		const labelGroup = trigger ? /* @__PURE__ */ jsxs(Fragment, { children: [
			icon && /* @__PURE__ */ jsx(Icon, {
				icon,
				size: iconDimension,
				"data-button-icon": ""
			}),
			/* @__PURE__ */ jsx("span", {
				"data-slot": "button-label",
				className: cn(button_geometry_module_default.triggerLabel, edited && button_geometry_module_default.triggerLabelFit),
				children: label
			}),
			editedMarker,
			/* @__PURE__ */ jsx(Icon, {
				icon: iconRight ?? "chev-down",
				"data-slot": "button-chevron",
				className: button_geometry_module_default.triggerChevron
			})
		] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
			icon && /* @__PURE__ */ jsx(Icon, {
				icon,
				size: iconDimension,
				"data-button-icon": ""
			}),
			iconOnly && (icon || iconRight) ? /* @__PURE__ */ jsx("span", {
				className: "sr-only",
				children: label
			}) : label != null && label !== false && label !== "" && /* @__PURE__ */ jsx("span", {
				"data-slot": "button-text",
				children: label
			}),
			!iconOnly && editedMarker,
			iconRight && /* @__PURE__ */ jsx(Icon, {
				icon: iconRight,
				size: iconDimension
			})
		] });
		if (loadingProp === void 0) return labelGroup;
		if (loadingLabel !== void 0) return /* @__PURE__ */ jsx("span", {
			"data-slot": "button-label-group",
			className: button_material_module_default.labelGroup,
			children: loading ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Spinner, {}), loadingLabel] }) : labelGroup
		});
		return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
			"data-slot": "button-label-group",
			className: button_material_module_default.labelGroup,
			children: labelGroup
		}), progress] });
	};
	const badge = cornerBadge ? /* @__PURE__ */ jsx("span", {
		"data-slot": "button-corner-badge",
		className: button_geometry_module_default.cornerBadge,
		children: cornerBadge
	}) : null;
	const marker = applied ? /* @__PURE__ */ jsx("span", {
		"aria-hidden": true,
		"data-slot": "button-applied",
		className: button_geometry_module_default.appliedDot
	}) : null;
	const child = asChild && React.isValidElement(children) ? React.cloneElement(children, inactive ? {
		...reason && { "aria-describedby": describedBy },
		onClickCapture: preventActivation,
		onPointerDownCapture: preventActivation,
		onKeyDownCapture: (event) => {
			if (activationKey(event.key)) preventActivation(event);
			else children.props.onKeyDownCapture?.(event);
		}
	} : void 0, /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx("span", {
			"data-press": "",
			children: content(children.props.children)
		}),
		badge,
		marker,
		editedDescription,
		reasonTooltip.description
	] })) : /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx("span", {
			"data-press": "",
			children: content(children)
		}),
		badge,
		marker,
		editedDescription,
		reasonTooltip.description
	] });
	const button = /* @__PURE__ */ jsx(Comp, {
		ref,
		"data-slot": "button",
		"data-variant": resolvedVariant,
		"data-size": size,
		"data-layout": layout,
		"data-applied": applied || void 0,
		"data-edited": edited || void 0,
		"data-underline": variant === "link" ? underline ?? "always" : void 0,
		type: asChild ? type : type ?? "button",
		...props,
		disabled: reason ? void 0 : props.disabled,
		"data-cipher-button": "",
		"data-icon-only": iconOnly || void 0,
		"data-cipher-button-material": material ? "" : void 0,
		"data-disabled-reason": reason ? "" : void 0,
		"aria-busy": loading || void 0,
		"aria-disabled": loading || Boolean(reason) || props.disabled || props["aria-disabled"] || void 0,
		"aria-describedby": describedBy,
		"aria-pressed": selected ?? props["aria-pressed"],
		onPointerMove: collapsible ? gateTooltip(props.onPointerMove) : props.onPointerMove,
		onFocus: collapsible ? gateTooltip(props.onFocus) : props.onFocus,
		className: cn(buttonVariants({
			variant: resolvedVariant,
			size
		}), iconOnly && button_geometry_module_default.iconOnly, badge && button_geometry_module_default.badged, applied && button_geometry_module_default.applied, trigger && button_geometry_module_default.triggerLayout, loadingProp !== void 0 && loadingLabel === void 0 && button_material_module_default.pendable, loading && loadingLabel === void 0 && button_material_module_default.pending, className),
		style,
		onPointerDown,
		onPointerUp,
		onPointerLeave,
		onPointerCancel,
		onPointerDownCapture: (event) => {
			if (inactive) preventActivation(event);
			else onPointerDownCapture?.(event);
		},
		onKeyDownCapture: (event) => {
			if (inactive && activationKey(event.key)) preventActivation(event);
			else onKeyDownCapture?.(event);
		},
		onClickCapture: (event) => {
			if (inactive) {
				event.preventDefault();
				event.stopPropagation();
				return;
			}
			onClickCapture?.(event);
		},
		children: child
	});
	if (collapsible) return /* @__PURE__ */ jsx(Tooltip$1, {
		delayDuration: 200,
		content: asChild && React.isValidElement(children) ? children.props.children : children,
		children: button
	});
	return reasonTooltip.wrap(button);
}
Button.displayName = "Button";
export { Button, buttonVariants };

//# sourceMappingURL=button.js.map