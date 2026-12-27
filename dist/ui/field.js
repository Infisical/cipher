"use client";
import { Button } from "./button.js";
import { Label } from "./label.js";
import { Separator } from "./separator.js";
import { Tooltip } from "./tooltip.js";
import { useDescendantFlags } from "../lib/descendant-flags.js";
import { FieldControlContext, FieldEditProvider, FieldErrorsContext } from "../lib/field-context.js";
import { skipAutoFocus } from "../lib/initial-focus.js";
import { cn } from "../lib/utils.js";
import { Icon } from "./icon.js";
import helpers_module_default from "./helpers.module.js";
import * as React from "react";
import { useMemo } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { cva } from "class-variance-authority";
// src/ui/field.tsx
var setFlags = { "data-has-choice-group": ":scope > :is([data-slot=\"checkbox-group\"], [data-slot=\"radio-group\"])" };
var childrenOnly = { subtree: false };
var fieldFlags = {
	"data-has-content": ":scope > [data-slot=\"field-content\"]",
	"data-has-disabled": ":disabled"
};
var fieldWatch = { attributes: ["disabled"] };
var labelFlags = {
	"data-has-checked": "[data-state=\"checked\"]",
	"data-has-field": ":scope > [data-slot=\"field\"]",
	"data-has-disabled": ":disabled, [data-disabled]",
	"data-has-focus-visible": ":focus-visible"
};
var labelWatch = {
	attributes: [
		"data-state",
		"disabled",
		"data-disabled"
	],
	focus: true
};
function FieldSet({ className, legend, legendVariant = "legend", description, help, actions, children, "aria-describedby": describedBy, ref, ...props }) {
	const setRef = useDescendantFlags(setFlags, childrenOnly, ref);
	const id = React.useId();
	const hasDescription = description != null && description !== false && description !== "";
	return /* @__PURE__ */ jsxs("fieldset", {
		ref: setRef,
		"data-slot": "field-set",
		className: cn("flex min-w-0 flex-col gap-4 data-[has-choice-group]:gap-3", className),
		"aria-labelledby": legend ? `${id}-legend` : void 0,
		"aria-describedby": [describedBy, hasDescription ? `${id}-description` : void 0].filter(Boolean).join(" ") || void 0,
		...props,
		children: [
			legend && /* @__PURE__ */ jsxs(FieldLegend, {
				variant: legendVariant,
				className: helpers_module_default.legendRow,
				children: [
					/* @__PURE__ */ jsx("span", {
						id: `${id}-legend`,
						children: legend
					}),
					typeof help === "string" ? /* @__PURE__ */ jsx(FieldHelp, { children: help }) : help,
					actions && /* @__PURE__ */ jsx("span", {
						className: helpers_module_default.legendActions,
						children: actions
					})
				]
			}),
			legend && hasDescription && /* @__PURE__ */ jsx(FieldDescription, {
				id: `${id}-description`,
				children: description
			}),
			children
		]
	});
}
FieldSet.displayName = "FieldSet";
function FieldLegend({ className, variant = "legend", ref, ...props }) {
	return /* @__PURE__ */ jsx("legend", {
		ref,
		"data-slot": "field-legend",
		"data-variant": variant,
		className: cn(helpers_module_default.fieldLegend, className),
		...props
	});
}
FieldLegend.displayName = "FieldLegend";
function FieldGroup({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("div", {
		ref,
		"data-slot": "field-group",
		className: cn(helpers_module_default.fieldGroup, "group/field-group @container/field-group flex w-full flex-col data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4", className),
		...props
	});
}
FieldGroup.displayName = "FieldGroup";
var fieldVariants = cva("group/field flex w-full", {
	variants: { orientation: {
		vertical: "flex-col *:w-full [&>.sr-only]:w-auto",
		horizontal: "flex-row items-center data-[has-content]:items-start *:data-[slot=field-label]:flex-auto data-[has-content]:[--cipher-lead-line:var(--cipher-type-field-label-line-height)] data-[has-content]:[&>:is([role=checkbox],[role=radio])]:cipher-lead-line",
		responsive: "flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:data-[has-content]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:data-[has-content]:[--cipher-lead-line:var(--cipher-type-field-label-line-height)] @md/field-group:data-[has-content]:[&>:is([role=checkbox],[role=radio])]:cipher-lead-line"
	} },
	defaultVariants: { orientation: "vertical" }
});
function Field({ className, orientation = "vertical", label, description, error, optional = false, help, group = false, wide = false, actions, name, children, id, ref, onInputCapture, onChangeCapture, ...props }) {
	const form = React.useContext(FieldErrorsContext);
	const formError = name ? form?.errors[name] : void 0;
	error ??= formError;
	const clearFormError = () => {
		if (name && formError) React.startTransition(() => form?.clear(name));
	};
	const generated = React.useId();
	const child = React.isValidElement(children) ? children : null;
	const controlId = child?.props.id ?? id ?? generated;
	const noteId = `${controlId}-note`;
	const fieldRef = useDescendantFlags(fieldFlags, fieldWatch, ref);
	const labelId = `${controlId}-label`;
	const hasNote = Boolean(error) || description != null && description !== false && description !== "";
	const attributes = {
		id: group ? void 0 : controlId,
		"aria-describedby": hasNote ? noteId : void 0,
		"aria-invalid": Boolean(error) || void 0,
		"aria-labelledby": group ? void 0 : labelId
	};
	const unlabeled = hasNote ? {
		"aria-describedby": noteId,
		"aria-invalid": attributes["aria-invalid"]
	} : {};
	const controlAttributes = label ? attributes : unlabeled;
	const control = child && typeof child.type === "string" ? React.cloneElement(child, label ? attributes : {
		"aria-describedby": [child.props["aria-describedby"], hasNote ? noteId : void 0].filter(Boolean).join(" ") || void 0,
		"aria-invalid": child.props["aria-invalid"] ?? attributes["aria-invalid"]
	}) : children;
	const note = hasNote && /* @__PURE__ */ jsxs("p", {
		id: noteId,
		role: error ? "alert" : void 0,
		className: error ? helpers_module_default.fieldError : helpers_module_default.fieldDescription,
		children: [error && /* @__PURE__ */ jsx(Icon, {
			name: "alert",
			size: 14,
			lead: true
		}), error ? /* @__PURE__ */ jsx("span", { children: error }) : description]
	});
	const actionSlot = actions && /* @__PURE__ */ jsx(FieldControlContext, {
		value: {},
		children: /* @__PURE__ */ jsx("span", {
			className: helpers_module_default.legendActions,
			children: actions
		})
	});
	return /* @__PURE__ */ jsx(FieldControlContext, {
		value: controlAttributes,
		children: /* @__PURE__ */ jsx(FieldEditProvider, {
			value: clearFormError,
			children: /* @__PURE__ */ jsx("div", {
				ref: fieldRef,
				role: label ? void 0 : "group",
				"data-slot": "field",
				"data-orientation": orientation,
				"data-width": wide ? "wide" : void 0,
				"data-invalid": Boolean(error) || void 0,
				"data-note-row": !label && hasNote || void 0,
				className: cn(fieldVariants({ orientation }), helpers_module_default.field, className),
				onInputCapture: (event) => {
					onInputCapture?.(event);
					clearFormError();
				},
				onChangeCapture: (event) => {
					onChangeCapture?.(event);
					clearFormError();
				},
				...props,
				children: label ? group ? /* @__PURE__ */ jsxs("fieldset", {
					className: helpers_module_default.fieldset,
					"aria-labelledby": labelId,
					children: [
						/* @__PURE__ */ jsxs("legend", {
							className: helpers_module_default.legendRow,
							children: [
								/* @__PURE__ */ jsxs("span", {
									id: labelId,
									children: [label, optional && " (optional)"]
								}),
								typeof help === "string" ? /* @__PURE__ */ jsx(FieldHelp, { children: help }) : help,
								actionSlot
							]
						}),
						/* @__PURE__ */ jsx("div", {
							className: helpers_module_default.fieldControl,
							children: control
						}),
						note
					]
				}) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
					className: helpers_module_default.fieldLabels,
					children: /* @__PURE__ */ jsxs("div", {
						className: helpers_module_default.fieldLabelRow,
						children: [
							/* @__PURE__ */ jsxs(FieldLabel, {
								id: labelId,
								htmlFor: controlId,
								children: [label, optional && " (optional)"]
							}),
							typeof help === "string" ? /* @__PURE__ */ jsx(FieldHelp, { children: help }) : help,
							actionSlot
						]
					})
				}), /* @__PURE__ */ jsxs("div", {
					className: helpers_module_default.fieldControl,
					children: [control, note]
				})] }) : /* @__PURE__ */ jsxs(Fragment, { children: [control, note] })
			})
		})
	});
}
Field.displayName = "Field";
var noneCleared = [];
/** Shows each error on the Field with that name, until the field is next edited. */
function FieldErrors({ errors, children }) {
	const [cleared, setCleared] = React.useState({
		from: errors,
		names: noneCleared
	});
	const names = cleared.from === errors ? cleared.names : noneCleared;
	const value = React.useMemo(() => ({
		errors: Object.fromEntries(Object.entries(errors).filter(([name]) => !names.includes(name))),
		clear: (name) => setCleared({
			from: errors,
			names: [...names, name]
		})
	}), [errors, names]);
	return /* @__PURE__ */ jsx(FieldErrorsContext, {
		value,
		children
	});
}
function FieldContent({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("div", {
		ref,
		"data-slot": "field-content",
		className: cn("group/field-content flex flex-1 flex-col gap-1", className),
		...props
	});
}
FieldContent.displayName = "FieldContent";
function FieldLabel({ className, ref, ...props }) {
	const labelRef = useDescendantFlags(labelFlags, labelWatch, ref);
	return /* @__PURE__ */ jsx(Label, {
		ref: labelRef,
		"data-slot": "field-label",
		className: cn("group/field-label peer/field-label flex w-fit gap-2 border-[color:var(--cipher-line-soft)] group-data-[disabled=true]/field:opacity-50 data-[has-checked]:border-[color:var(--cipher-choice-selected-border)] data-[has-checked]:bg-[color:var(--cipher-choice-selected-surface)] data-[has-field]:rounded-lg data-[has-field]:border data-[has-field]:not-data-[has-disabled]:hover:bg-[color:var(--cipher-hover)] data-[has-field]:data-[has-focus-visible]:border-ring data-[has-field]:data-[has-focus-visible]:ring-2 data-[has-field]:data-[has-focus-visible]:ring-[color:var(--cipher-focus-ring)] *:data-[slot=field]:p-2.5", "data-[has-field]:w-full data-[has-field]:flex-col", className),
		...props
	});
}
FieldLabel.displayName = "FieldLabel";
function FieldHelp({ label = "More information", children }) {
	return /* @__PURE__ */ jsx(Tooltip, {
		content: children,
		children: /* @__PURE__ */ jsx(Button, {
			type: "button",
			variant: "ghost",
			size: "icon-xs",
			"aria-label": label,
			"data-slot": "field-help",
			...skipAutoFocus,
			className: helpers_module_default.fieldHelp,
			children: /* @__PURE__ */ jsx(Icon, { name: "info" })
		})
	});
}
FieldHelp.displayName = "FieldHelp";
function FieldTitle({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("div", {
		ref,
		"data-slot": "field-label",
		className: cn(helpers_module_default.fieldTitle, "flex w-fit items-center gap-2 group-data-[disabled=true]/field:opacity-50", className),
		...props
	});
}
FieldTitle.displayName = "FieldTitle";
function FieldDescription({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("p", {
		ref,
		"data-slot": "field-description",
		className: cn(helpers_module_default.fieldDescription, "text-muted-foreground text-left group-data-[orientation=horizontal]/field:text-balance [[data-variant=legend]+&]:-mt-1.5", "last:mt-0 nth-last-2:-mt-1", className),
		...props
	});
}
FieldDescription.displayName = "FieldDescription";
function FieldSeparator({ children, className, ref, ...props }) {
	return /* @__PURE__ */ jsxs("div", {
		ref,
		"data-slot": "field-separator",
		"data-content": !!children,
		className: cn("relative -my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2", className),
		...props,
		children: [/* @__PURE__ */ jsx(Separator, { className: "absolute inset-0 top-1/2" }), children && /* @__PURE__ */ jsx("span", {
			className: "text-muted-foreground relative mx-auto block w-fit bg-background px-2",
			"data-slot": "field-separator-content",
			children
		})]
	});
}
FieldSeparator.displayName = "FieldSeparator";
function FieldError({ className, children, errors, ref, ...props }) {
	const content = useMemo(() => {
		if (children) return children;
		const messages = [...new Set((errors ?? []).map((error) => error?.message).filter(Boolean))];
		if (messages.length < 2) return messages[0] ?? null;
		return /* @__PURE__ */ jsx("span", {
			className: helpers_module_default.fieldErrorLines,
			children: messages.map((message) => /* @__PURE__ */ jsx("span", { children: message }, message))
		});
	}, [children, errors]);
	if (!content) return null;
	return /* @__PURE__ */ jsxs("div", {
		ref,
		role: "alert",
		"data-slot": "field-error",
		className: cn(helpers_module_default.fieldError, className),
		...props,
		children: [/* @__PURE__ */ jsx(Icon, {
			name: "alert",
			size: 14,
			lead: true
		}), /* @__PURE__ */ jsx("span", { children: content })]
	});
}
FieldError.displayName = "FieldError";
export { Field, FieldContent, FieldDescription, FieldError, FieldErrors, FieldGroup, FieldHelp, FieldLabel, FieldLegend, FieldSeparator, FieldSet, FieldTitle };

//# sourceMappingURL=field.js.map