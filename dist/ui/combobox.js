"use client";
import { useDiscardChangesGuard } from "../hooks/use-discard-changes-guard.js";
import { useDescendantFlags } from "../lib/descendant-flags.js";
import { useFieldControlAttributes, useFieldEdit } from "../lib/field-context.js";
import { ListHighlight } from "../lib/list-highlight.js";
import { useOptionCreation } from "../lib/use-option-creation.js";
import { cn, titleIfClamped } from "../lib/utils.js";
import { DiscardChangesAlertDialog } from "./alert-dialog.js";
import { Button } from "./button.js";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "./command.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./dialog.js";
import { Icon } from "./icon.js";
import { fieldBoxFlags, fieldBoxWatch } from "./input.js";
import { MultiSelect, MultiSelectFooterAction } from "./multi-select.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { Spinner } from "./spinner.js";
import { Highlight } from "./text.js";
import { LabelTip, Tooltip, useReason } from "./tooltip.js";
import controls_module_default from "./controls.module.js";
import menu_module_default from "./menu.module.js";
import picker_module_default from "./picker.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/ui/combobox.tsx
/** cmdk drops onPointerMove and onClick on a disabled item, so a reason tooltip's handlers listen in the capture phase. */
function ReasonCommandItem({ onPointerMove, onClick, ...props }) {
	return /* @__PURE__ */ jsx(CommandItem, {
		...props,
		onPointerMoveCapture: onPointerMove,
		onClickCapture: onClick
	});
}
function Combobox({ ref, ...props }) {
	const { options, placeholder = "Select an option", label, emptyText = "No options found", footer, noMatchText = "No options found", searchPlaceholder = "Search options", disabled, invalid, mono, onCreate, width, align = "start", className } = props;
	const { onSearch } = props;
	const loading = Boolean(props.loading);
	const creationConfig = props.multiple ? void 0 : props.creation;
	const dialogCreation = creationConfig?.mode === "dialog" ? creationConfig : void 0;
	const rowCreation = creationConfig?.mode === "inline" ? void 0 : creationConfig;
	const inlineCreate = creationConfig?.mode === "inline" ? creationConfig.onCreate : onCreate;
	const creationBlocked = creationConfig?.disabledReason || void 0;
	const field = useFieldControlAttributes(props);
	const triggerIcon = props.multiple ? void 0 : props.icon;
	const reason = !props.multiple && !disabled && props.disabledReason || void 0;
	const reasonTooltip = useReason(reason);
	const blocked = Boolean(disabled || reason);
	const fieldEdit = useFieldEdit();
	const [internal, setInternal] = React.useState(props.defaultValue ?? (props.multiple ? [] : ""));
	const current = props.value === void 0 ? internal : props.value;
	const selected = Array.isArray(current) ? current : current ? [current] : [];
	const apply = (next) => {
		fieldEdit();
		if (props.multiple) {
			if (props.value === void 0) setInternal(next);
			props.onChange?.(next);
			props.onValueChange?.(next);
		} else {
			const value = next[0] ?? "";
			if (props.value === void 0) setInternal(value);
			props.onChange?.(value);
			props.onValueChange?.(value);
		}
	};
	const [open, setOpen] = React.useState(props.defaultOpen ?? false);
	const closeOnFocusOutside = props.closeOnFocusOutside ?? !props.defaultOpen;
	const fieldRef = React.useRef(null);
	const fieldBoxRef = useDescendantFlags(fieldBoxFlags, fieldBoxWatch, fieldRef);
	const refocus = React.useRef(void 0);
	React.useLayoutEffect(() => {
		if (refocus.current === void 0) return;
		const target = refocus.current;
		refocus.current = void 0;
		(Array.from(fieldRef.current?.querySelectorAll("[data-slot=combobox-chip-remove]") ?? []).find((button) => button.dataset.value === target) ?? fieldRef.current?.querySelector("[data-slot=multi-select]"))?.focus();
	});
	const [seen, setSeen] = React.useState([]);
	const visibleSelected = options.filter((option) => selected.includes(option.value));
	if (props.multiple && onSearch && visibleSelected.some((option) => !seen.includes(option))) setSeen((known) => [...known.filter((item) => !visibleSelected.some((option) => option.value === item.value)), ...visibleSelected]);
	const findSelected = (value) => options.find((option) => option.value === value) ?? (onSearch ? seen.find((option) => option.value === value) : void 0);
	const lockReason = (value) => {
		const option = findSelected(value);
		return option?.disabledReason || (option?.disabled ? "This one can't be removed" : void 0);
	};
	const isLocked = (value) => Boolean(disabled || lockReason(value));
	const remove = (value) => {
		if (isLocked(value)) return;
		const index = selected.indexOf(value);
		refocus.current = selected.slice(index + 1).find((item) => !isLocked(item)) ?? selected.slice(0, index).reverse().find((item) => !isLocked(item)) ?? null;
		apply(selected.filter((item) => item !== value));
	};
	const contentId = React.useId();
	const [query, setQuery] = React.useState("");
	const creation = useOptionCreation(inlineCreate, () => changeOpen(false));
	const { creating, error } = creation;
	const changeQuery = (next) => {
		creation.cancel();
		setQuery(next);
		onSearch?.(next);
	};
	const changeOpen = (next) => {
		creation.cancel();
		setOpen(next);
		if (next || !query) return;
		setQuery("");
		onSearch?.("");
	};
	const [picked, setPicked] = React.useState();
	const closingRef = React.useRef(void 0);
	const commitQuery = () => {
		const text = query.trim();
		if (props.multiple || !props.commitQueryOnClose || blocked || !text) return;
		const matches = options.filter((item) => item.label.toLowerCase() === text.toLowerCase());
		const match = matches.find((item) => !item.disabled && !item.disabledReason);
		if (matches.length && !match) return;
		const option = match ?? {
			value: text,
			label: text
		};
		if (option.value === selected[0]) {
			if (!triggerLabel) setPicked(option);
			return;
		}
		setPicked(option);
		apply([option.value]);
	};
	const selectedOption = options.find((option) => option.value === selected[0]) ?? (picked?.value === selected[0] ? picked : void 0);
	const valueText = React.useRef(null);
	const selectedLabel = selectedOption?.label;
	const triggerLabel = selectedLabel ?? (selected[0] && !props.multiple ? props.selectedLabel : void 0);
	React.useLayoutEffect(() => {
		if (valueText.current) titleIfClamped(valueText.current);
	}, [selectedLabel]);
	const filtered = onSearch ? options : options.filter((option) => [
		option.label,
		option.description,
		option.meta,
		option.group,
		...option.keywords ?? []
	].join(" ").toLowerCase().includes(query.toLowerCase()));
	const groups = [...new Set(filtered.map((option) => option.group ?? ""))];
	const canCreate = inlineCreate && query.trim() && !options.some((option) => option.label.toLowerCase() === query.trim().toLowerCase());
	const emptyCreate = !loading && !options.length && (!onSearch || !query.trim()) ? dialogCreation : void 0;
	const emptyCreateRef = React.useRef(null);
	const emptyMessage = options.length || onSearch && query.trim() ? noMatchText : emptyText;
	const triggerRef = React.useRef(null);
	const formId = React.useId();
	const sessionRef = React.useRef(0);
	const [session, setSession] = React.useState();
	const [formDirty, setFormDirty] = React.useState(false);
	const [formPending, setFormPending] = React.useState(false);
	const [formSubmitLabel, setFormSubmitLabel] = React.useState();
	const closeDialog = () => {
		sessionRef.current += 1;
		setSession((current) => current && {
			...current,
			open: false
		});
		setFormDirty(false);
		setFormPending(false);
	};
	const guard = useDiscardChangesGuard({
		isDirty: formDirty,
		onDiscard: closeDialog
	});
	const openDialog = () => {
		sessionRef.current += 1;
		setSession({
			id: sessionRef.current,
			open: true
		});
		setFormDirty(false);
		setFormPending(false);
		setFormSubmitLabel(void 0);
		changeOpen(false);
	};
	const blockedRef = React.useRef(blocked);
	React.useLayoutEffect(() => {
		blockedRef.current = blocked;
		if (!blocked) return;
		changeOpen(false);
		guard.setIsDiscardDialogOpen(false);
		closeDialog();
	}, [blocked]);
	const complete = (id, option) => {
		if (id !== sessionRef.current || blockedRef.current) return;
		setPicked(option);
		apply([option.value]);
		closeDialog();
	};
	const latestApply = React.useRef(apply);
	React.useLayoutEffect(() => {
		latestApply.current = apply;
	});
	const canClear = Boolean(props.clearable) && !reason && selected.some((value) => !isLocked(value));
	if (props.multiple) return /* @__PURE__ */ jsxs("div", {
		ref: fieldBoxRef,
		"data-width": width,
		className: cn(controls_module_default.field, picker_module_default.multiCombobox, picker_module_default.comboboxField),
		"data-size": "sm",
		"data-field-box": "",
		"data-clear": canClear || void 0,
		children: [
			selected.map((value) => {
				const chipOption = findSelected(value);
				const storedLabel = chipOption?.label ?? (props.selectedLabels && Object.hasOwn(props.selectedLabels, value) ? props.selectedLabels[value] : void 0);
				const chipLabel = storedLabel ?? (loading ? "Loading…" : "Unavailable");
				return /* @__PURE__ */ jsxs("span", {
					className: picker_module_default.chip,
					"data-locked": isLocked(value) || void 0,
					children: [
						Boolean(chipOption?.media) && !chipOption?.icon && /* @__PURE__ */ jsx("span", {
							"data-slot": "option-media",
							className: picker_module_default.optionMedia,
							children: chipOption?.media
						}),
						/* @__PURE__ */ jsx("span", {
							title: chipLabel,
							"data-placeholder": storedLabel ? void 0 : "",
							children: chipLabel
						}),
						/* @__PURE__ */ jsx(Button, {
							type: "button",
							variant: "ghost",
							size: "icon-xs",
							"aria-label": `Remove ${chipLabel}`,
							"data-slot": "combobox-chip-remove",
							"data-value": value,
							disabled,
							disabledReason: disabled ? void 0 : lockReason(value),
							onClick: () => remove(value),
							onKeyDown: (event) => {
								if (event.key !== "Backspace" && event.key !== "Delete") return;
								event.preventDefault();
								remove(value);
							},
							children: /* @__PURE__ */ jsx(Icon, {
								name: "x",
								size: 12
							})
						})
					]
				}, value);
			}),
			/* @__PURE__ */ jsx(MultiSelect, {
				ref,
				id: props.id,
				"aria-describedby": props["aria-describedby"],
				options,
				value: selected,
				onChange: apply,
				label,
				placeholder,
				disabled,
				invalid,
				searchable: true,
				searchPlaceholder,
				emptyText,
				footer,
				noMatchText,
				quickActions: false,
				anchorRef: fieldRef,
				open,
				onOpenChange: setOpen,
				closeOnFocusOutside,
				align,
				renderValue: selected.length ? () => null : void 0,
				onSearch,
				onCreate,
				createAction: props.creation,
				createLabel: props.createLabel,
				loading,
				className,
				onEmptyBackspace: () => {
					const last = selected[selected.length - 1];
					if (last && !isLocked(last)) apply(selected.slice(0, -1));
				}
			}),
			canClear && /* @__PURE__ */ jsx(Button, {
				type: "button",
				variant: "ghost",
				size: "icon-xs",
				"aria-label": props.clearLabel ?? "Clear all selections",
				"data-slot": "combobox-clear",
				onPointerDown: (event) => event.preventDefault(),
				onClick: () => {
					refocus.current = open ? void 0 : null;
					apply(selected.filter(isLocked));
				},
				children: /* @__PURE__ */ jsx(Icon, { name: "x" })
			})
		]
	});
	const trigger = /* @__PURE__ */ jsx(PopoverTrigger, {
		asChild: true,
		children: /* @__PURE__ */ jsxs("button", {
			ref: (node) => {
				triggerRef.current = node;
				if (typeof ref === "function") return ref(node);
				if (ref) ref.current = node;
			},
			...field,
			type: "button",
			role: "combobox",
			"data-size": "sm",
			"data-width": width,
			"data-placeholder": selected.length ? void 0 : "",
			"aria-label": label,
			"aria-expanded": open,
			"aria-controls": open ? contentId : void 0,
			"aria-invalid": invalid || field["aria-invalid"] || void 0,
			"aria-disabled": reason ? true : void 0,
			"aria-describedby": reasonTooltip.describedBy(field["aria-describedby"]),
			disabled,
			onKeyDown: (event) => {
				if (reason || event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
				event.preventDefault();
				changeOpen(true);
			},
			className: cn(controls_module_default.field, controls_module_default.trigger, mono && picker_module_default.mono, className),
			children: [
				(selectedOption?.icon || triggerIcon && !selectedOption?.media) && /* @__PURE__ */ jsx("span", {
					className: controls_module_default.leading,
					"data-slot": "combobox-icon",
					children: /* @__PURE__ */ jsx(Icon, { icon: selectedOption?.icon ?? triggerIcon })
				}),
				Boolean(selectedOption?.media) && !selectedOption?.icon && /* @__PURE__ */ jsx("span", {
					className: cn(controls_module_default.leading, picker_module_default.optionMedia),
					"data-slot": "option-media",
					children: selectedOption?.media
				}),
				selectedOption?.badge === void 0 ? /* @__PURE__ */ jsx("span", {
					"data-slot": "combobox-value",
					"data-placeholder": selected[0] && !triggerLabel ? "" : void 0,
					onPointerEnter: (event) => titleIfClamped(event.currentTarget),
					children: triggerLabel ?? (selected[0] ? loading ? "Loading…" : "Unavailable" : placeholder)
				}) : /* @__PURE__ */ jsxs("span", {
					className: controls_module_default.triggerValue,
					children: [/* @__PURE__ */ jsx("span", {
						ref: valueText,
						"data-slot": "option-text",
						onPointerEnter: (event) => titleIfClamped(event.currentTarget),
						children: selectedOption.label
					}), selectedOption.badge]
				}),
				/* @__PURE__ */ jsx(Icon, {
					name: "chev-down",
					className: controls_module_default.chevron,
					"data-chevron": ""
				}),
				reasonTooltip.description
			]
		})
	});
	const control = props.clearable ? /* @__PURE__ */ jsxs("div", {
		"data-slot": "combobox-control",
		"data-width": width,
		"data-clear": canClear || void 0,
		className: picker_module_default.comboboxControl,
		children: [reasonTooltip.wrap(trigger), canClear && /* @__PURE__ */ jsx(Button, {
			type: "button",
			variant: "ghost",
			size: "icon-xs",
			"aria-label": props.clearLabel ?? "Clear selection",
			"data-slot": "combobox-clear",
			onPointerDown: (event) => event.preventDefault(),
			onClick: () => {
				apply([]);
				if (!open) triggerRef.current?.focus();
			},
			children: /* @__PURE__ */ jsx(Icon, { name: "x" })
		})]
	}) : reasonTooltip.wrap(trigger);
	return /* @__PURE__ */ jsxs(Popover, {
		open,
		onOpenChange: (next) => {
			if (next && blocked) return;
			if (!next && !closingRef.current) commitQuery();
			changeOpen(next);
		},
		children: [
			control,
			/* @__PURE__ */ jsxs(PopoverContent, {
				id: contentId,
				align,
				surface: "menu",
				className: picker_module_default.panelColumn,
				onEscapeKeyDown: () => {
					closingRef.current = "escape";
					queueMicrotask(() => {
						if (closingRef.current === "escape") closingRef.current = void 0;
					});
				},
				onCloseAutoFocus: (event) => {
					if (closingRef.current === "tab") event.preventDefault();
					closingRef.current = void 0;
				},
				onFocusOutside: (event) => {
					if (!closeOnFocusOutside) event.preventDefault();
				},
				onInteractOutside: (event) => {
					const clear = event.target instanceof Element && event.target.closest("[data-slot=\"combobox-clear\"]");
					if (clear && (!clear.isConnected || triggerRef.current?.parentElement?.contains(clear))) event.preventDefault();
				},
				children: [
					/* @__PURE__ */ jsxs(Command, {
						shouldFilter: false,
						children: [/* @__PURE__ */ jsx(CommandInput, {
							value: query,
							onValueChange: changeQuery,
							placeholder: searchPlaceholder,
							"aria-label": `Search ${label}`,
							onKeyDown: (event) => {
								if (event.nativeEvent.isComposing || event.keyCode === 229) {
									event.stopPropagation();
									return;
								}
								if (event.key === "Tab" && !props.multiple && props.commitQueryOnClose) {
									closingRef.current = "tab";
									commitQuery();
									changeOpen(false);
									triggerRef.current?.focus();
									return;
								}
								if (!emptyCreate || event.key !== "ArrowDown") return;
								event.preventDefault();
								emptyCreateRef.current?.focus();
							},
							trailing: loading ? /* @__PURE__ */ jsx(Spinner, {}) : void 0
						}), !emptyCreate && /* @__PURE__ */ jsxs(CommandList, {
							"aria-busy": loading || void 0,
							children: [
								!onSearch && !rowCreation && /* @__PURE__ */ jsx(CommandEmpty, { children: emptyMessage }),
								(onSearch || rowCreation) && !filtered.length && (loading || !canCreate) && /* @__PURE__ */ jsx("p", {
									role: "status",
									"data-slot": "combobox-status",
									className: menu_module_default.empty,
									children: loading ? "Searching…" : emptyMessage
								}),
								groups.map((group) => /* @__PURE__ */ jsx(CommandGroup, {
									heading: group || void 0,
									children: filtered.filter((option) => (option.group ?? "") === group).map((option) => {
										const reason = !option.disabled && option.disabledReason || void 0;
										const reasonId = `${contentId}-reason-${options.indexOf(option)}`;
										const item = /* @__PURE__ */ jsxs(ReasonCommandItem, {
											value: option.value,
											disabled: option.disabled || Boolean(reason) || blocked,
											"aria-describedby": reason && reasonId,
											"data-disabled-reason": reason ? "" : void 0,
											className: reason && picker_module_default.reasonOption,
											"data-checked": selected.includes(option.value),
											onSelect: () => {
												setPicked(option);
												apply([option.value]);
												changeOpen(false);
											},
											children: [
												option.icon ? /* @__PURE__ */ jsx(Icon, { icon: option.icon }) : option.media && /* @__PURE__ */ jsx("span", {
													"data-menu-icon": "",
													children: option.media
												}),
												option.description ? /* @__PURE__ */ jsxs("span", {
													className: menu_module_default.text,
													children: [/* @__PURE__ */ jsx("span", {
														className: menu_module_default.title,
														children: /* @__PURE__ */ jsx(Highlight, {
															text: option.label,
															query
														})
													}), /* @__PURE__ */ jsx("span", {
														className: menu_module_default.description,
														onPointerEnter: (event) => titleIfClamped(event.currentTarget),
														children: /* @__PURE__ */ jsx(Highlight, {
															text: option.description,
															query
														})
													})]
												}) : /* @__PURE__ */ jsx("span", {
													className: menu_module_default.title,
													children: /* @__PURE__ */ jsx(Highlight, {
														text: option.label,
														query
													})
												}),
												option.badge,
												option.meta && /* @__PURE__ */ jsx("span", {
													className: menu_module_default.meta,
													children: option.meta
												}),
												reason && /* @__PURE__ */ jsx("span", {
													id: reasonId,
													hidden: true,
													children: reason
												})
											]
										}, option.value);
										return reason ? /* @__PURE__ */ jsx(Tooltip, {
											content: reason,
											openOnTap: true,
											children: item
										}, option.value) : item;
									})
								}, group)),
								canCreate && /* @__PURE__ */ jsx(CommandGroup, { children: /* @__PURE__ */ jsxs(CommandItem, {
									disabled: creating || loading || disabled || Boolean(creationBlocked),
									value: `create:${query}`,
									"data-slot": "combobox-create-option",
									"data-highlight-default": "",
									"data-wrap": "",
									className: picker_module_default.createOption,
									onSelect: () => {
										creation.create(query.trim());
									},
									children: [
										/* @__PURE__ */ jsx(Icon, {
											name: "plus",
											lead: true
										}),
										/* @__PURE__ */ jsx("span", {
											className: picker_module_default.optionLabel,
											children: creating ? "Creating…" : props.createLabel?.(query.trim()) ?? `Create "${query.trim()}"`
										}),
										creationBlocked && /* @__PURE__ */ jsx("span", {
											className: menu_module_default.meta,
											children: creationBlocked
										})
									]
								}) }),
								rowCreation && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(CommandSeparator, { alwaysRender: true }), /* @__PURE__ */ jsx(CommandGroup, { children: /* @__PURE__ */ jsxs(CommandItem, {
									value: "combobox-create-dialog",
									"data-slot": "combobox-create",
									disabled: disabled || Boolean(creationBlocked),
									onSelect: () => {
										if (rowCreation.mode === "dialog") {
											openDialog();
											return;
										}
										changeOpen(false);
										rowCreation.onSelect({
											query: query.trim(),
											complete: (option) => {
												if (blockedRef.current) return;
												setPicked(option);
												latestApply.current([option.value]);
											}
										});
									},
									children: [
										/* @__PURE__ */ jsx(Icon, { name: "plus" }),
										/* @__PURE__ */ jsx("span", {
											className: menu_module_default.title,
											children: rowCreation.label
										}),
										creationBlocked && /* @__PURE__ */ jsx("span", {
											className: menu_module_default.meta,
											children: creationBlocked
										})
									]
								}) })] })
							]
						})]
					}),
					emptyCreate && /* @__PURE__ */ jsxs("div", {
						"data-slot": "combobox-create-empty",
						className: cn(menu_module_default.empty, picker_module_default.createEmpty),
						children: [
							/* @__PURE__ */ jsx("p", {
								role: "status",
								children: emptyText
							}),
							/* @__PURE__ */ jsx(Button, {
								ref: emptyCreateRef,
								variant: "outline",
								icon: "plus",
								disabled,
								disabledReason: disabled ? void 0 : creationBlocked,
								onClick: openDialog,
								children: emptyCreate.label
							}),
							creationBlocked && /* @__PURE__ */ jsx("p", { children: creationBlocked })
						]
					}),
					footer && /* @__PURE__ */ jsxs("div", {
						className: cn(menu_module_default.inset, menu_module_default.actionFooter),
						"data-slot": "combobox-footer",
						children: [typeof footer === "string" ? /* @__PURE__ */ jsx("p", {
							className: menu_module_default.footerText,
							children: footer
						}) : footer, /* @__PURE__ */ jsx(ListHighlight, { tip: LabelTip })]
					}),
					error && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: picker_module_default.error,
						children: error
					})
				]
			}),
			dialogCreation && session && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Dialog, {
				open: session.open,
				onOpenChange: (next) => {
					if (!next) guard.requestDiscard();
				},
				children: /* @__PURE__ */ jsxs(DialogContent, {
					pending: formPending,
					onSubmit: (event) => event.stopPropagation(),
					onCloseAutoFocus: (event) => {
						event.preventDefault();
						triggerRef.current?.focus();
					},
					children: [
						/* @__PURE__ */ jsxs(DialogHeader, { children: [/* @__PURE__ */ jsx(DialogTitle, { children: dialogCreation.title }), dialogCreation.description && /* @__PURE__ */ jsx(DialogDescription, { children: dialogCreation.description })] }),
						/* @__PURE__ */ jsx(React.Fragment, { children: dialogCreation.renderForm({
							query: "",
							formId,
							complete: (option) => complete(session.id, option),
							dismiss: guard.requestDiscard,
							onDirtyChange: setFormDirty,
							onPendingChange: setFormPending,
							onSubmitLabelChange: setFormSubmitLabel
						}) }, session.id),
						/* @__PURE__ */ jsxs(DialogFooter, { children: [/* @__PURE__ */ jsx(Button, {
							variant: "outline",
							disabledReason: formPending ? "Wait for the create to finish" : void 0,
							onClick: guard.requestDiscard,
							children: "Cancel"
						}), /* @__PURE__ */ jsx(Button, {
							type: "submit",
							form: formId,
							loading: formPending,
							children: formSubmitLabel ?? dialogCreation.submitLabel ?? "Create"
						})] })
					]
				})
			}), /* @__PURE__ */ jsx(DiscardChangesAlertDialog, {
				...guard.discardDialogProps,
				title: dialogCreation.discardTitle,
				description: dialogCreation.discardDescription
			})] })
		]
	});
}
Combobox.displayName = "Combobox";
var ComboboxInput = CommandInput;
var ComboboxContent = PopoverContent;
var ComboboxTrigger = PopoverTrigger;
var ComboboxList = CommandList;
var ComboboxItem = CommandItem;
var ComboboxEmpty = CommandEmpty;
var ComboboxGroup = CommandGroup;
var ComboboxSeparator = CommandSeparator;
function ComboboxLabel({ ref, ...props }) {
	return /* @__PURE__ */ jsx("span", {
		ref,
		"data-slot": "combobox-label",
		...props
	});
}
ComboboxLabel.displayName = "ComboboxLabel";
var ComboboxValue = ComboboxLabel;
var ComboboxCollection = React.Fragment;
var ComboboxFooterAction = MultiSelectFooterAction;
function ComboboxChips({ ref, ...props }) {
	return /* @__PURE__ */ jsx("div", {
		ref,
		"data-slot": "combobox-chips",
		className: picker_module_default.chips,
		...props
	});
}
ComboboxChips.displayName = "ComboboxChips";
function ComboboxChip({ ref, ...props }) {
	return /* @__PURE__ */ jsx("span", {
		ref,
		"data-slot": "combobox-chip",
		className: picker_module_default.chip,
		...props
	});
}
ComboboxChip.displayName = "ComboboxChip";
var ComboboxChipsInput = CommandInput;
var useComboboxAnchor = () => React.useRef(null);
export { Combobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxCollection, ComboboxContent, ComboboxEmpty, ComboboxFooterAction, ComboboxGroup, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList, ComboboxSeparator, ComboboxTrigger, ComboboxValue, useComboboxAnchor };

//# sourceMappingURL=combobox.js.map