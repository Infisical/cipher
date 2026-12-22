"use client";
import { useReportListQuery } from "../lib/list-query.js";
import { cn } from "../lib/utils.js";
import { Button } from "../ui/button.js";
import { ButtonGroup } from "../ui/button-group.js";
import { Calendar } from "../ui/calendar.js";
import { DatePicker } from "../ui/date-picker.js";
import { DateRangePicker, DateRangePickerContent } from "../ui/date-range-picker.js";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "../ui/dropdown-menu.js";
import { Input } from "../ui/input.js";
import { MultiSelect } from "../ui/multi-select.js";
import { Popover, PopoverAnchor, PopoverContent, PopoverFooter, PopoverTrigger } from "../ui/popover.js";
import { Select } from "../ui/select.js";
import { Icon } from "../ui/icon.js";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group.js";
import { Tooltip } from "../ui/tooltip.js";
import filter_bar_module_default from "./filter-bar.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/patterns/filter-bar.tsx
var ChipTrigger = ({ warning, ref, ...props }) => {
	const id = React.useId();
	const [open, setOpen] = React.useState(false);
	if (open && !warning) setOpen(false);
	return /* @__PURE__ */ jsx(Tooltip, {
		content: warning || props["aria-label"],
		open,
		onOpenChange: (next) => setOpen(next && Boolean(warning)),
		children: /* @__PURE__ */ jsxs(Button, {
			ref,
			...props,
			icon: warning ? "alert" : void 0,
			"aria-describedby": [props["aria-describedby"], warning && id].filter(Boolean).join(" ") || void 0,
			children: [props.children, warning && /* @__PURE__ */ jsx("span", {
				id,
				hidden: true,
				children: warning
			})]
		})
	});
};
var isoDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
var parseDate = (value) => {
	if (!value) return void 0;
	const [year, month, day] = value.split("-").map(Number);
	return new Date(year, month - 1, day);
};
var shortRange = (from, to) => {
	const withYear = from.getFullYear() !== to.getFullYear() || from.getFullYear() !== (/* @__PURE__ */ new Date()).getFullYear();
	const format = (date) => date.toLocaleDateString(void 0, {
		month: "short",
		day: "numeric",
		year: withYear ? "numeric" : void 0
	});
	return from.getTime() === to.getTime() ? format(from) : `${format(from)} to ${format(to)}`;
};
var describeFilter = (field, filter, remembered = []) => {
	if (field.type === "date") return {
		verb: filter.operator ?? "before",
		value: filter.values[0] ?? "any date"
	};
	if (field.type === "date-range") {
		const from = parseDate(filter.values[0]);
		const to = parseDate(filter.values[1]);
		if (!from || !to) return {
			verb: "is",
			value: "any date"
		};
		return {
			verb: from.getTime() === to.getTime() ? "on" : "from",
			value: shortRange(from, to)
		};
	}
	if (field.type === "text") return {
		verb: field.verb ?? "contains",
		value: filter.values[0] ?? "anything"
	};
	if (field.type === "key-value") {
		const pairs = toPairs(filter.values).map((pair) => `${pair.key}=${pair.value}`);
		let value = "anything";
		if (pairs.length === 1) [value] = pairs;
		else if (pairs.length === 2) value = `${pairs[0]} and ${pairs[1]}`;
		else if (pairs.length > 2) value = `${pairs[0]} and ${pairs.length - 1} more`;
		return {
			verb: field.verb ?? "has",
			value
		};
	}
	const labels = filter.values.map((value) => (field.options.find((option) => option.value === value) ?? remembered.find((option) => option.value === value))?.label ?? value);
	let value = "any";
	if (labels.length === 1) [value] = labels;
	else if (labels.length === 2) value = `${labels[0]} or ${labels[1]}`;
	else if (labels.length > 2) {
		const more = `or ${labels.length - 1} more`;
		return {
			verb: "is",
			value: `${labels[0]} ${more}`,
			first: labels[0],
			more
		};
	}
	return {
		verb: "is",
		value
	};
};
var toPairs = (values) => Array.from({ length: Math.floor(values.length / 2) }, (_, index) => ({
	id: index,
	key: values[index * 2],
	value: values[index * 2 + 1]
}));
var KeyValuePairs = ({ field, values, onChange, onDone }) => {
	const nextId = React.useRef(values.length);
	const fromValues = (source) => {
		const applied = toPairs(source).map((pair) => ({
			...pair,
			id: nextId.current++
		}));
		return applied.length ? applied : [{
			id: nextId.current++,
			key: "",
			value: ""
		}];
	};
	const [pairs, setPairs] = React.useState(() => fromValues(values));
	const signature = values.join("\0");
	const [synced, setSynced] = React.useState(signature);
	if (signature !== synced) {
		setSynced(signature);
		setPairs(fromValues(values));
	}
	const focusId = React.useRef(null);
	const change = (next) => {
		const emitted = next.filter((pair) => pair.key.trim() && pair.value.trim()).flatMap((pair) => [pair.key.trim(), pair.value.trim()]);
		setPairs(next);
		setSynced(emitted.join("\0"));
		onChange(emitted);
	};
	const edit = (id, patch) => change(pairs.map((pair) => pair.id === id ? {
		...pair,
		...patch
	} : pair));
	const full = field.max !== void 0 && pairs.length >= field.max;
	return /* @__PURE__ */ jsxs("div", {
		className: filter_bar_module_default.pairs,
		children: [pairs.map((pair, index) => {
			const enter = (event) => {
				if (event.key === "Enter" && !event.nativeEvent.isComposing) onDone();
			};
			return /* @__PURE__ */ jsxs("div", {
				className: filter_bar_module_default.pair,
				children: [
					/* @__PURE__ */ jsx(Input, {
						ref: (node) => {
							if (node && focusId.current === pair.id) {
								focusId.current = null;
								node.focus();
							}
						},
						"aria-label": `${field.label} key ${index + 1}`,
						placeholder: field.keyPlaceholder ?? "Key",
						value: pair.key,
						onChange: (event) => edit(pair.id, { key: event.target.value }),
						onKeyDown: enter
					}),
					/* @__PURE__ */ jsx(Input, {
						"aria-label": `${field.label} value ${index + 1}`,
						placeholder: field.valuePlaceholder ?? "Value",
						value: pair.value,
						onChange: (event) => edit(pair.id, { value: event.target.value }),
						onKeyDown: enter
					}),
					/* @__PURE__ */ jsx(Button, {
						variant: "ghost",
						icon: "x",
						iconOnly: true,
						disabledReason: pairs.length === 1 && !pair.key && !pair.value ? "Nothing to remove yet" : void 0,
						onClick: () => {
							const rest = pairs.filter((entry) => entry.id !== pair.id);
							const next = rest.length ? rest : [{
								id: nextId.current++,
								key: "",
								value: ""
							}];
							focusId.current = (next[index] ?? next[index - 1]).id;
							change(next);
						},
						children: `Remove pair ${index + 1}`
					})
				]
			}, pair.id);
		}), /* @__PURE__ */ jsx(Button, {
			variant: "ghost",
			icon: "plus",
			disabledReason: full ? `Up to ${field.max} pairs` : void 0,
			onClick: () => {
				const id = nextId.current++;
				focusId.current = id;
				setPairs([...pairs, {
					id,
					key: "",
					value: ""
				}]);
			},
			children: "Add pair"
		})]
	});
};
var withDraft = (list, draft) => {
	if (!draft) return list;
	if (list.some((filter) => filter.field === draft.filter.field)) return list.map((filter) => filter.field === draft.filter.field ? draft.filter : filter);
	const next = [...list];
	next.splice(Math.min(draft.index, next.length), 0, draft.filter);
	return next;
};
var sameFilter = (field, a, b) => {
	if (a.field !== b.field || (a.operator ?? "") !== (b.operator ?? "")) return false;
	const order = (values) => field?.type === "multi-select" ? [...values].sort() : values;
	return order(a.values).join("\0") === order(b.values).join("\0");
};
var rowFilters = (rows) => rows.flatMap((row) => row.field && row.values.length ? [{
	field: row.field,
	operator: row.operator,
	values: row.values
}] : []);
var EditorRow = ({ row, fields, taken, options, warning, onPick, onChange, onRemove, onApply }) => {
	const field = fields.find((entry) => entry.key === row.field);
	const set = (values) => onChange({ values });
	let control = /* @__PURE__ */ jsx(Input, {
		"aria-label": "Value",
		placeholder: "Choose a field first",
		disabledReason: "Choose a field first"
	});
	if (field?.type === "select" || field?.type === "multi-select") {
		const shared = {
			label: field.label,
			options: options(field),
			searchable: field.searchable,
			onSearch: field.onSearch,
			loading: field.loading
		};
		control = field.type === "select" ? /* @__PURE__ */ jsx(MultiSelect, {
			...shared,
			multiple: false,
			value: row.values[0] ?? null,
			onChange: (next) => {
				onPick(field, next ? [next] : []);
				set(next ? [next] : []);
			}
		}) : /* @__PURE__ */ jsx(MultiSelect, {
			...shared,
			value: row.values,
			onChange: (next) => {
				onPick(field, next);
				set(next);
			}
		});
	} else if (field?.type === "date") control = /* @__PURE__ */ jsxs("div", {
		className: filter_bar_module_default.editorDate,
		children: [/* @__PURE__ */ jsxs(ToggleGroup, {
			type: "single",
			"aria-label": `${field.label} comparison`,
			value: row.operator ?? "before",
			onValueChange: (next) => {
				if (next === "before" || next === "after") onChange({ operator: next });
			},
			children: [/* @__PURE__ */ jsx(ToggleGroupItem, {
				value: "before",
				children: "Before"
			}), /* @__PURE__ */ jsx(ToggleGroupItem, {
				value: "after",
				children: "After"
			})]
		}), /* @__PURE__ */ jsx(DatePicker, {
			"aria-label": field.label,
			defaultMonth: field.defaultMonth,
			value: parseDate(row.values[0]),
			onValueChange: (date) => set(date ? [isoDate(date)] : [])
		})]
	});
	else if (field?.type === "date-range") {
		const from = parseDate(row.values[0]);
		const to = parseDate(row.values[1]);
		control = /* @__PURE__ */ jsx(DateRangePicker, {
			"aria-label": field.label,
			value: from && to ? {
				from,
				to
			} : void 0,
			onValueChange: (next) => set(next?.from && next.to ? [isoDate(next.from), isoDate(next.to)] : []),
			presets: field.presets,
			numberOfMonths: field.numberOfMonths,
			defaultMonth: field.defaultMonth
		});
	} else if (field?.type === "text") control = /* @__PURE__ */ jsx(Input, {
		"aria-label": field.label,
		placeholder: field.placeholder,
		value: row.values[0] ?? "",
		onChange: (event) => set(event.target.value ? [event.target.value] : []),
		onKeyDown: (event) => {
			if (event.key === "Enter" && !event.nativeEvent.isComposing) onApply();
		}
	});
	else if (field?.type === "key-value") control = /* @__PURE__ */ jsx(KeyValuePairs, {
		field,
		values: row.values,
		onChange: set,
		onDone: onApply
	});
	return /* @__PURE__ */ jsxs("li", {
		className: filter_bar_module_default.editorRow,
		"data-editor-row": row.id,
		children: [
			/* @__PURE__ */ jsx("div", {
				className: filter_bar_module_default.editorField,
				children: /* @__PURE__ */ jsx(Select, {
					"aria-label": "Field",
					placeholder: "Field",
					options: fields.filter((entry) => entry.key === row.field || !taken.includes(entry.key)).map((entry) => ({
						value: entry.key,
						label: entry.label
					})),
					value: row.field ?? "",
					onValueChange: (next) => {
						onChange({
							field: next,
							operator: fields.find((entry) => entry.key === next)?.type === "date" ? "before" : void 0,
							values: []
						});
					}
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: filter_bar_module_default.editorValue,
				"data-slot": "filter-editor-value",
				children: control
			}),
			/* @__PURE__ */ jsx(Button, {
				variant: "ghost",
				icon: "x",
				iconOnly: true,
				onClick: onRemove,
				children: field ? `Remove ${field.label} filter` : "Remove filter"
			}),
			warning && /* @__PURE__ */ jsxs("p", {
				className: filter_bar_module_default.editorWarning,
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "alert",
					className: "cipher-lead-line"
				}), warning]
			})
		]
	});
};
var FilterBar = ({ label, fields = [], value: valueProp, onChange, search, searchValue, onSearchChange, pending = false, searchLabel = "Search", searchPlaceholder, slashShortcut = true, width, actions, view, editor = "chips", baseline, onRevert, saveAction, query, onDraftChange, warnings }) => {
	const [uncontrolled, setUncontrolled] = React.useState([]);
	const value = valueProp ?? uncontrolled;
	useReportListQuery(searchValue ?? "", value.length);
	const [draft, setDraftState] = React.useState(null);
	const draftRef = React.useRef(draft);
	const setDraft = (next) => {
		draftRef.current = next;
		setDraftState(next);
	};
	const shown = withDraft(value, draft);
	const [remembered, setRemembered] = React.useState(() => /* @__PURE__ */ new Map());
	const unseen = fields.flatMap((field) => {
		if (field.type !== "select" && field.type !== "multi-select" || !field.onSearch) return [];
		const values = shown.find((filter) => filter.field === field.key)?.values ?? [];
		const known = remembered.get(field.key) ?? [];
		const visible = field.options.filter((option) => values.includes(option.value) && !known.some((item) => item.value === option.value && item.label === option.label));
		return visible.length ? [{
			key: field.key,
			visible
		}] : [];
	});
	const remember = (entries) => setRemembered((current) => {
		const next = new Map(current);
		for (const { key, visible } of entries) next.set(key, [...(current.get(key) ?? []).filter((item) => !visible.some((option) => option.value === item.value)), ...visible]);
		return next;
	});
	if (unseen.length) remember(unseen);
	const choose = (field, values) => {
		if (field.onSearch) remember([{
			key: field.key,
			visible: field.options.filter((option) => values.includes(option.value))
		}]);
		update(field.key, { values });
	};
	const [open, setOpen] = React.useState(null);
	const [focusTarget, setFocusTarget] = React.useState(null);
	const picked = React.useRef(null);
	const addButton = React.useRef(null);
	const bandAdd = React.useRef(null);
	const opener = React.useRef(null);
	const nextRow = React.useRef(0);
	const [editing, setEditingState] = React.useState(null);
	const editingRef = React.useRef(editing);
	const setEditing = (next) => {
		editingRef.current = next;
		setEditingState(next);
		onDraftChange?.(next && rowFilters(next.rows));
	};
	const refocus = React.useRef(null);
	const editorRows = React.useRef(null);
	const editorAdd = React.useRef(null);
	React.useEffect(() => {
		const target = refocus.current;
		if (target === null) return;
		refocus.current = null;
		(target === "add" ? editorAdd.current : editorRows.current?.querySelector(`[data-editor-row="${target}"] button`))?.focus();
	}, [editing]);
	const triggers = React.useRef(/* @__PURE__ */ new Map());
	React.useEffect(() => {
		if (!focusTarget) return;
		(focusTarget === "add" ? bandAdd.current ?? addButton.current : triggers.current.get(focusTarget))?.focus();
		setFocusTarget(null);
	}, [focusTarget]);
	const latest = React.useRef(value);
	React.useLayoutEffect(() => {
		latest.current = value;
	}, [value]);
	const commit = (next) => {
		latest.current = next;
		if (valueProp === void 0) setUncontrolled(next);
		onChange?.(next);
	};
	const update = (key, patch) => {
		const current = latest.current;
		const pending = draftRef.current?.filter.field === key ? draftRef.current : null;
		const index = current.findIndex((filter) => filter.field === key);
		const base = index >= 0 ? current[index] : pending?.filter;
		if (!base) return;
		const next = {
			...base,
			...patch
		};
		const at = index >= 0 ? index : pending?.index ?? current.length;
		if (pending || !next.values.length) setDraft({
			filter: next,
			index: at
		});
		if (next.values.length) commit(index >= 0 ? current.map((filter) => filter.field === key ? next : filter) : [
			...current.slice(0, at),
			next,
			...current.slice(at)
		]);
		else if (index >= 0) commit(current.filter((filter) => filter.field !== key));
	};
	const remove = (key) => {
		const before = withDraft(latest.current, draftRef.current);
		const index = before.findIndex((filter) => filter.field === key);
		const next = before.filter((filter) => filter.field !== key);
		if (draftRef.current?.filter.field === key) setDraft(null);
		setOpen((current) => current === key ? null : current);
		if (latest.current.some((filter) => filter.field === key)) commit(latest.current.filter((filter) => filter.field !== key));
		setFocusTarget((next[index] ?? next[index - 1])?.field ?? "add");
	};
	const add = (field) => {
		picked.current = field.key;
		setDraft({
			filter: {
				field: field.key,
				operator: field.type === "date" ? "before" : void 0,
				values: []
			},
			index: latest.current.length
		});
	};
	const changeOpen = (key, next) => {
		setOpen(next ? key : null);
		if (next) return;
		if (!latest.current.find((filter) => filter.field === key)?.values.length) remove(key);
		else if (draftRef.current?.filter.field === key) setDraft(null);
	};
	const blankRow = () => ({
		id: nextRow.current++,
		field: null,
		values: []
	});
	const openEditor = (target, from, focusField, addRow) => {
		opener.current = target;
		const rows = latest.current.map((filter) => ({
			id: nextRow.current++,
			field: filter.field,
			operator: filter.operator,
			values: [...filter.values]
		}));
		if (addRow || !rows.length) rows.push(blankRow());
		const focus = addRow ? rows[rows.length - 1].id : rows.find((row) => row.field === focusField)?.id ?? null;
		setEditing({
			rows,
			focus,
			from
		});
	};
	const editRow = (id, patch) => {
		const current = editingRef.current;
		if (!current) return;
		setEditing({
			...current,
			rows: current.rows.map((row) => row.id === id ? {
				...row,
				...patch
			} : row)
		});
	};
	const apply = () => {
		if (!editing) return;
		commit(rowFilters(editing.rows));
		setEditing(null);
	};
	const choiceOptions = (field) => {
		const known = remembered.get(field.key) ?? [];
		return [...field.options, ...known.filter((item) => !field.options.some((option) => option.value === item.value))];
	};
	const fieldMenu = (trigger) => /* @__PURE__ */ jsxs(DropdownMenu, { children: [/* @__PURE__ */ jsx(DropdownMenuTrigger, {
		asChild: true,
		children: trigger
	}), /* @__PURE__ */ jsxs(DropdownMenuContent, {
		align: "start",
		onCloseAutoFocus: (event) => {
			if (!picked.current) return;
			event.preventDefault();
			setOpen(picked.current);
			picked.current = null;
		},
		children: [/* @__PURE__ */ jsx(DropdownMenuLabel, { children: "Filter by" }), fields.map((field) => {
			const applied = shown.some((filter) => filter.field === field.key);
			return /* @__PURE__ */ jsx(DropdownMenuItem, {
				description: applied ? "Already applied" : void 0,
				disabledReason: applied ? "Edit it from its chip instead" : void 0,
				onSelect: () => add(field),
				children: field.label
			}, field.key);
		})]
	})] });
	const fieldOf = (key) => fields.find((field) => field.key === key);
	const edited = baseline !== void 0 && (baseline.length !== value.length || value.some((filter) => !baseline.some((saved) => sameFilter(fieldOf(filter.field), saved, filter))));
	const batched = editor === "batched";
	const filtering = fields.length > 0 && !query;
	const allUsed = shown.length >= fields.length;
	const searchControl = search ?? (onSearchChange || searchValue !== void 0 ? /* @__PURE__ */ jsx(Input, {
		icon: "search",
		"aria-label": searchLabel,
		placeholder: searchPlaceholder ?? searchLabel,
		slashShortcut,
		pending,
		onClear: onSearchChange && (() => onSearchChange("")),
		clearLabel: "Clear search",
		value: searchValue ?? "",
		onChange: (event) => onSearchChange?.(event.target.value),
		onKeyDown: (event) => {
			if (event.key === "Escape" && searchValue) {
				event.preventDefault();
				onSearchChange?.("");
			}
		}
	}) : null);
	const chip = (filter) => {
		const field = fieldOf(filter.field);
		if (!field) return null;
		const text = describeFilter(field, filter, remembered.get(field.key));
		const media = field.type === "select" || field.type === "multi-select" ? [...field.options, ...remembered.get(field.key) ?? []].find((option) => option.value === filter.values[0])?.media : void 0;
		const changed = baseline !== void 0 && filter.values.length > 0 && !baseline.some((saved) => sameFilter(field, saved, filter));
		const content = /* @__PURE__ */ jsxs(Fragment, { children: [
			/* @__PURE__ */ jsx("span", {
				className: filter_bar_module_default.field,
				children: `${field.label} ${text.verb}`
			}),
			Boolean(media) && /* @__PURE__ */ jsx("span", {
				"data-slot": "filter-media",
				className: cn(filter_bar_module_default.media, "cipher-lead-line"),
				children: media
			}),
			/* @__PURE__ */ jsxs("span", {
				className: filter_bar_module_default.value,
				children: [/* @__PURE__ */ jsx("span", {
					className: filter_bar_module_default.label,
					children: "first" in text ? text.first : text.value
				}), "more" in text && /* @__PURE__ */ jsx("span", {
					className: filter_bar_module_default.more,
					children: text.more
				})]
			})
		] });
		const warning = warnings?.[field.key] || void 0;
		const name = `${field.label} ${text.verb} ${text.value}${changed ? ", edited" : ""}`;
		const register = (node) => {
			if (node) triggers.current.set(field.key, node);
			else triggers.current.delete(field.key);
		};
		let picker;
		if (batched) picker = /* @__PURE__ */ jsx(ChipTrigger, {
			ref: register,
			variant: "outline",
			warning,
			"aria-label": name,
			"aria-haspopup": "dialog",
			"aria-expanded": editing?.from === field.key,
			onClick: (event) => openEditor(event.currentTarget, field.key, field.key, false),
			children: content
		});
		else {
			const trigger = /* @__PURE__ */ jsx(ChipTrigger, {
				ref: register,
				variant: "outline",
				iconRight: "chev-down",
				warning,
				"aria-label": name,
				children: content
			});
			const isOpen = open === field.key;
			const openChange = (next) => changeOpen(field.key, next);
			if (field.type === "select") picker = /* @__PURE__ */ jsx(MultiSelect, {
				multiple: false,
				label: field.label,
				options: field.options,
				searchable: field.searchable,
				onSearch: field.onSearch,
				loading: field.loading,
				value: filter.values[0] ?? null,
				onChange: (next) => choose(field, next ? [next] : []),
				open: isOpen,
				onOpenChange: openChange,
				trigger
			});
			else if (field.type === "multi-select") picker = /* @__PURE__ */ jsx(MultiSelect, {
				label: field.label,
				options: field.options,
				searchable: field.searchable,
				onSearch: field.onSearch,
				loading: field.loading,
				value: filter.values,
				onChange: (next) => choose(field, next),
				open: isOpen,
				onOpenChange: openChange,
				trigger
			});
			else if (field.type === "date-range") {
				const from = parseDate(filter.values[0]);
				const to = parseDate(filter.values[1]);
				picker = /* @__PURE__ */ jsxs(Popover, {
					open: isOpen,
					onOpenChange: openChange,
					children: [/* @__PURE__ */ jsx(PopoverTrigger, {
						asChild: true,
						children: trigger
					}), /* @__PURE__ */ jsx(DateRangePickerContent, {
						"aria-label": `${field.label} filter`,
						value: from && to ? {
							from,
							to
						} : void 0,
						onValueChange: (next) => update(field.key, { values: next?.from && next.to ? [isoDate(next.from), isoDate(next.to)] : [] }),
						onClose: () => openChange(false),
						defaultMonth: field.defaultMonth,
						presets: field.presets,
						numberOfMonths: field.numberOfMonths
					})]
				});
			} else picker = /* @__PURE__ */ jsxs(Popover, {
				open: isOpen,
				onOpenChange: openChange,
				children: [/* @__PURE__ */ jsx(PopoverTrigger, {
					asChild: true,
					children: trigger
				}), /* @__PURE__ */ jsxs(PopoverContent, {
					align: "start",
					"data-width": field.type === "date" ? "content" : field.type === "key-value" ? "sm" : void 0,
					"aria-label": `${field.label} filter`,
					children: [
						field.type === "date" && /* @__PURE__ */ jsxs("div", {
							className: filter_bar_module_default.date,
							children: [/* @__PURE__ */ jsxs(ToggleGroup, {
								type: "single",
								size: "sm",
								"aria-label": `${field.label} comparison`,
								value: filter.operator ?? "before",
								onValueChange: (next) => {
									if (next === "before" || next === "after") update(field.key, { operator: next });
								},
								children: [/* @__PURE__ */ jsx(ToggleGroupItem, {
									value: "before",
									children: "Before"
								}), /* @__PURE__ */ jsx(ToggleGroupItem, {
									value: "after",
									children: "After"
								})]
							}), /* @__PURE__ */ jsx(Calendar, {
								mode: "single",
								"aria-label": field.label,
								defaultMonth: parseDate(filter.values[0]) ?? field.defaultMonth,
								selected: parseDate(filter.values[0]),
								onSelect: (date) => update(field.key, { values: date ? [isoDate(date)] : [] })
							})]
						}),
						field.type === "text" && /* @__PURE__ */ jsx(Input, {
							"aria-label": field.label,
							placeholder: field.placeholder,
							value: filter.values[0] ?? "",
							onChange: (event) => update(field.key, { values: event.target.value ? [event.target.value] : [] }),
							onKeyDown: (event) => {
								if (event.key === "Enter") openChange(false);
							}
						}),
						field.type === "key-value" && /* @__PURE__ */ jsx(KeyValuePairs, {
							field,
							values: filter.values,
							onChange: (values) => update(field.key, { values }),
							onDone: () => openChange(false)
						})
					]
				})]
			});
		}
		return /* @__PURE__ */ jsx("li", {
			className: filter_bar_module_default.chip,
			"data-changed": changed || void 0,
			"data-warning": warning ? "" : void 0,
			children: /* @__PURE__ */ jsxs(ButtonGroup, {
				label: `${field.label} filter`,
				children: [picker, /* @__PURE__ */ jsx(Button, {
					variant: "outline",
					icon: "x",
					iconOnly: true,
					onClick: () => remove(field.key),
					children: `Remove ${field.label} filter`
				})]
			})
		}, field.key);
	};
	const bandEnd = baseline !== void 0 ? edited && /* @__PURE__ */ jsxs(Fragment, { children: [onRevert && /* @__PURE__ */ jsx(Button, {
		variant: "ghost",
		onClick: onRevert,
		children: "Revert"
	}), saveAction] }) : shown.length > 0 && !query && /* @__PURE__ */ jsx(Button, {
		variant: "ghost",
		onClick: () => {
			setDraft(null);
			setOpen(null);
			commit([]);
			setFocusTarget("add");
		},
		children: "Clear filters"
	});
	const banded = Boolean(query) || shown.length > 0 || edited;
	const bar = /* @__PURE__ */ jsxs("div", {
		className: filter_bar_module_default.bar,
		"data-slot": "filter-bar",
		role: "search",
		"aria-label": label,
		children: [/* @__PURE__ */ jsxs("div", {
			className: filter_bar_module_default.top,
			children: [
				view && /* @__PURE__ */ jsx("div", {
					className: filter_bar_module_default.view,
					children: view
				}),
				searchControl && /* @__PURE__ */ jsx("div", {
					className: filter_bar_module_default.search,
					"data-width": width,
					children: searchControl
				}),
				filtering && (batched ? /* @__PURE__ */ jsx(Button, {
					ref: addButton,
					variant: "outline",
					icon: "funnel",
					iconOnly: true,
					"aria-haspopup": "dialog",
					"aria-expanded": editing?.from === "row",
					onClick: (event) => openEditor(event.currentTarget, "row", null, false),
					children: "Filters"
				}) : fieldMenu(/* @__PURE__ */ jsx(Button, {
					ref: addButton,
					variant: "outline",
					icon: "funnel",
					iconOnly: true,
					children: "Add filter"
				}))),
				actions && /* @__PURE__ */ jsx("div", {
					className: filter_bar_module_default.actions,
					children: actions
				})
			]
		}), banded && /* @__PURE__ */ jsx("div", {
			className: filter_bar_module_default.band,
			"data-slot": "filter-band",
			children: /* @__PURE__ */ jsxs("div", {
				className: filter_bar_module_default.bandInner,
				children: [query ? /* @__PURE__ */ jsx("div", {
					className: filter_bar_module_default.query,
					children: query
				}) : /* @__PURE__ */ jsxs("div", {
					className: filter_bar_module_default.bandMain,
					children: [shown.length > 0 && /* @__PURE__ */ jsx("ul", {
						className: filter_bar_module_default.chips,
						"aria-label": "Applied filters",
						children: shown.map(chip)
					}), filtering && (batched ? /* @__PURE__ */ jsx(Button, {
						ref: bandAdd,
						variant: "ghost",
						icon: "plus",
						iconOnly: true,
						disabledReason: allUsed ? "No more filters to add" : void 0,
						className: filter_bar_module_default.bandAdd,
						"aria-haspopup": "dialog",
						"aria-expanded": editing?.from === "band",
						onClick: (event) => openEditor(event.currentTarget, "band", null, true),
						children: "Add another filter"
					}) : fieldMenu(/* @__PURE__ */ jsx(Button, {
						ref: bandAdd,
						variant: "ghost",
						icon: "plus",
						iconOnly: true,
						disabledReason: allUsed ? "No more filters to add" : void 0,
						className: filter_bar_module_default.bandAdd,
						children: "Add another filter"
					})))]
				}), bandEnd && /* @__PURE__ */ jsx("div", {
					className: filter_bar_module_default.bandEnd,
					children: bandEnd
				})]
			})
		})]
	});
	if (!batched) return bar;
	const taken = editing?.rows.flatMap((row) => row.field ? [row.field] : []) ?? [];
	return /* @__PURE__ */ jsxs(Popover, {
		open: editing !== null,
		onOpenChange: (next) => !next && setEditing(null),
		children: [/* @__PURE__ */ jsx(PopoverAnchor, {
			asChild: true,
			children: bar
		}), /* @__PURE__ */ jsx(PopoverContent, {
			align: "start",
			"data-width": "md",
			"aria-label": `Edit ${label.toLowerCase()}`,
			onOpenAutoFocus: (event) => {
				event.preventDefault();
				const panel = event.currentTarget;
				const row = panel.querySelector(`[data-editor-row="${editing?.focus}"]`);
				(row?.querySelector("[data-slot=\"filter-editor-value\"] :is(button, input):not(:disabled, [aria-disabled=\"true\"])") ?? row?.querySelector("button") ?? panel.querySelector("button") ?? panel).focus();
			},
			onCloseAutoFocus: (event) => {
				event.preventDefault();
				(opener.current?.isConnected ? opener.current : addButton.current)?.focus();
			},
			children: editing && /* @__PURE__ */ jsxs("div", {
				className: filter_bar_module_default.editor,
				children: [/* @__PURE__ */ jsx("ul", {
					ref: editorRows,
					className: filter_bar_module_default.editorRows,
					"aria-label": "Filters",
					children: editing.rows.map((row) => /* @__PURE__ */ jsx(EditorRow, {
						row,
						fields,
						taken,
						options: choiceOptions,
						warning: row.field && warnings?.[row.field] || void 0,
						onPick: (field, values) => {
							if (field.onSearch) remember([{
								key: field.key,
								visible: field.options.filter((option) => values.includes(option.value))
							}]);
						},
						onChange: (patch) => editRow(row.id, patch),
						onRemove: () => {
							const index = editing.rows.indexOf(row);
							const rows = editing.rows.filter((entry) => entry.id !== row.id);
							refocus.current = (rows[index] ?? rows[index - 1])?.id ?? "add";
							setEditing({
								...editing,
								rows
							});
						},
						onApply: apply
					}, row.id))
				}), /* @__PURE__ */ jsxs(PopoverFooter, {
					className: filter_bar_module_default.editorFooter,
					children: [/* @__PURE__ */ jsx(Button, {
						ref: editorAdd,
						variant: "ghost",
						icon: "plus",
						disabledReason: taken.length >= fields.length ? "No more filters to add" : void 0,
						onClick: () => {
							const row = blankRow();
							refocus.current = row.id;
							setEditing({
								...editing,
								rows: [...editing.rows, row],
								focus: row.id
							});
						},
						children: "Add filter"
					}), /* @__PURE__ */ jsx(Button, {
						onClick: apply,
						children: "Apply"
					})]
				})]
			})
		})]
	});
};
export { FilterBar, describeFilter };

//# sourceMappingURL=filter-bar.js.map