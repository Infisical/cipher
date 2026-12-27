"use client";
import { useDescendantFlags } from "../lib/descendant-flags.js";
import { useFieldControlAttributes, useFieldEdit } from "../lib/field-context.js";
import { useFittingPlaceholder } from "../lib/fitting-placeholder.js";
import { usePendingDisplay } from "../lib/pending-display.js";
import { useSlashShortcut } from "../lib/slash-shortcut.js";
import { cn } from "../lib/utils.js";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { Kbd } from "./kbd.js";
import { Spinner } from "./spinner.js";
import { Tooltip, TooltipProvider } from "./tooltip.js";
import controls_module_default from "./controls.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/ui/input.tsx
var field = `.${controls_module_default.field}`;
/** The state a field box draws from its slotted control or nested field: focus, invalid, disabled and read-only. */
var fieldBoxFlags = {
	"data-control-focus": `[data-field-control]:focus-visible, ${field}:is(:focus-visible, [aria-expanded="true"])`,
	"data-control-invalid": `:is([data-field-control], ${field})[aria-invalid="true"]`,
	"data-control-input-focus": "[data-field-control]:focus-visible",
	"data-control-invalid-focus": `[data-field-control][aria-invalid="true"]:focus-visible, ${field}[aria-invalid="true"]:is(:focus-visible, [aria-expanded="true"])`,
	"data-control-disabled": "[data-field-control]:is(:disabled, [aria-disabled=\"true\"])",
	"data-control-readonly": "[data-field-control][readonly]:not([aria-disabled=\"true\"])"
};
var fieldBoxWatch = {
	attributes: [
		"aria-invalid",
		"aria-expanded",
		"aria-disabled",
		"disabled",
		"readonly"
	],
	focus: true
};
function Input({ className, type, size = "sm", icon, mono = false, invalid, error, kbd, trailing, width, slashShortcut = false, suggestedValue, disabledReason, placeholder, placeholderShort, pending, onClear, clearLabel = "Clear", onChange, onKeyDown, onClick, onFocus, onBlur, ref, ...props }) {
	const field = useFieldControlAttributes(props);
	const fieldEdit = useFieldEdit();
	const inner = React.useRef(null);
	React.useImperativeHandle(ref, () => inner.current);
	const shownPlaceholder = useFittingPlaceholder(inner, placeholder, placeholderShort);
	useSlashShortcut(inner, {
		enabled: slashShortcut,
		onTrigger: () => {
			inner.current?.focus();
			inner.current?.select();
		}
	});
	const hintId = React.useId();
	const reasonId = React.useId();
	const errorId = React.useId();
	const reason = disabledReason || void 0;
	const problem = error || void 0;
	const [focused, setFocused] = React.useState(false);
	const [hovered, setHovered] = React.useState(false);
	const [dismissed, setDismissed] = React.useState();
	if (dismissed && dismissed !== problem) setDismissed(void 0);
	if (hovered && !reason && !problem) setHovered(false);
	const suggesting = Boolean(suggestedValue) && !props.readOnly && !props.disabled && !reason;
	const accept = () => {
		const element = inner.current;
		if (!element || !suggestedValue || element.value) return;
		Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(element, suggestedValue);
		element.dispatchEvent(new Event("input", { bubbles: true }));
	};
	const fieldSize = typeof size === "number" ? "sm" : size;
	const leading = icon ?? (props.readOnly && !reason ? "lock" : void 0);
	const pendingShown = usePendingDisplay(Boolean(pending));
	const [typed, setTyped] = React.useState(() => String(props.defaultValue ?? ""));
	const current = props.value === void 0 ? typed : String(props.value);
	const uncontrolledClear = Boolean(onClear) && props.value === void 0;
	React.useEffect(() => {
		const form = inner.current?.form;
		if (!uncontrolledClear || !form) return void 0;
		const sync = () => setTimeout(() => setTyped(inner.current?.value ?? ""));
		form.addEventListener("reset", sync);
		return () => form.removeEventListener("reset", sync);
	}, [uncontrolledClear]);
	const clearable = Boolean(onClear) && current !== "" && !props.disabled && !props.readOnly && !reason;
	const pendingTrailing = pendingShown && !leading;
	const trailed = Boolean(kbd || trailing || suggesting || pendingTrailing || clearable);
	const [pendingCapable] = React.useState(pending !== void 0);
	const boxed = Boolean(leading || kbd || trailing || suggestedValue || onClear) || pendingCapable;
	const boxRef = useDescendantFlags(fieldBoxFlags, fieldBoxWatch);
	const input = /* @__PURE__ */ jsx("input", {
		ref: inner,
		type,
		"data-slot": "input",
		"data-size": fieldSize,
		"data-clearable": onClear ? "" : void 0,
		"data-field-control": boxed ? "" : void 0,
		"data-width": boxed ? void 0 : width,
		size: typeof size === "number" ? size : void 0,
		"aria-keyshortcuts": slashShortcut ? "/" : void 0,
		className: cn(boxed ? controls_module_default.bare : [controls_module_default.field, "w-full min-w-0"], mono && controls_module_default.mono, className),
		placeholder: suggestedValue || shownPlaceholder,
		...props,
		...field,
		disabled: reason ? void 0 : props.disabled,
		readOnly: reason ? true : props.readOnly,
		"aria-disabled": reason ? true : props["aria-disabled"],
		"aria-busy": pending || props["aria-busy"] || void 0,
		"aria-invalid": invalid || Boolean(problem) || field["aria-invalid"] || void 0,
		"aria-describedby": [
			field["aria-describedby"],
			suggesting && hintId,
			reason && reasonId,
			problem && errorId
		].filter(Boolean).join(" ") || void 0,
		onChange: (event) => {
			onChange?.(event);
			if (props.value === void 0) setTyped(event.target.value);
		},
		onClick: (event) => {
			onClick?.(event);
			if (reason) event.preventDefault();
		},
		onFocus: (event) => {
			onFocus?.(event);
			setFocused(true);
			setDismissed(void 0);
		},
		onBlur: (event) => {
			onBlur?.(event);
			setFocused(false);
		},
		onKeyDown: (event) => {
			onKeyDown?.(event);
			if (event.key === "Escape" && problem) setDismissed(problem);
			if (!suggesting || event.currentTarget.value || event.defaultPrevented || event.key !== "Tab" || event.shiftKey) return;
			event.preventDefault();
			accept();
		}
	});
	const control = boxed ? /* @__PURE__ */ jsxs("span", {
		ref: boxRef,
		className: cn(controls_module_default.field, controls_module_default.fieldBox),
		"data-size": fieldSize,
		"data-field-box": "",
		"data-width": width,
		"data-trailing": trailed || void 0,
		onPointerDown: (event) => {
			if (event.target !== event.currentTarget) return;
			event.preventDefault();
			inner.current?.focus();
		},
		children: [
			leading && /* @__PURE__ */ jsx("span", {
				className: controls_module_default.leading,
				children: pendingShown ? /* @__PURE__ */ jsx(Spinner, {}) : /* @__PURE__ */ jsx(Icon, { icon: leading })
			}),
			input,
			(trailed || suggestedValue) && /* @__PURE__ */ jsxs("span", {
				className: controls_module_default.trailing,
				children: [
					pendingTrailing && /* @__PURE__ */ jsx(Spinner, {}),
					kbd && /* @__PURE__ */ jsx(Kbd, { children: kbd }),
					suggesting && /* @__PURE__ */ jsx("button", {
						type: "button",
						tabIndex: -1,
						className: controls_module_default.suggestion,
						"aria-label": `Use suggested value ${suggestedValue}`,
						onMouseDown: (event) => event.preventDefault(),
						onClick: () => {
							accept();
							inner.current?.focus();
						},
						children: /* @__PURE__ */ jsx(Kbd, { children: "Tab" })
					}),
					clearable && /* @__PURE__ */ jsx(Button, {
						variant: "bare",
						size: "icon-xs",
						icon: "x",
						iconOnly: true,
						onMouseDown: (event) => event.preventDefault(),
						onClick: () => {
							onClear?.();
							fieldEdit();
							if (props.value === void 0 && inner.current) {
								inner.current.value = "";
								setTyped("");
							}
							inner.current?.focus();
						},
						children: clearLabel
					}),
					trailing
				]
			}),
			suggesting && /* @__PURE__ */ jsx("span", {
				id: hintId,
				className: "sr-only",
				children: "When the field is empty, press Tab to use the suggested value."
			})
		]
	}) : input;
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsx(Tooltip, {
			content: reason || problem || " ",
			open: reason ? hovered : Boolean(problem) && dismissed !== problem && (focused || hovered),
			onOpenChange: (open) => {
				setHovered(open);
				if (open) setDismissed(void 0);
			},
			children: control
		}) }),
		reason && /* @__PURE__ */ jsx("span", {
			id: reasonId,
			className: "sr-only",
			children: reason
		}),
		problem && /* @__PURE__ */ jsx("span", {
			id: errorId,
			className: "sr-only",
			children: problem
		})
	] });
}
Input.displayName = "Input";
export { Input, fieldBoxFlags, fieldBoxWatch };

//# sourceMappingURL=input.js.map