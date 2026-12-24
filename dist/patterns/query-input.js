"use client";
import { ListHighlight } from "../lib/list-highlight.js";
import { cn } from "../lib/utils.js";
import { Button } from "../ui/button.js";
import { Icon } from "../ui/icon.js";
import { useMenuInset } from "../ui/menu-inset.js";
import { Popover, PopoverAnchor, PopoverContent } from "../ui/popover.js";
import menu_module_default from "../ui/menu.module.js";
import picker_module_default from "../ui/picker.module.js";
import query_input_module_default from "./query-input.module.js";
import { LabelTip } from "../ui/tooltip.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/patterns/query-input.tsx
var quote = (value) => /^[^\s,="\\]+$/.test(value) ? value : `"${value.replace(/["\\]/g, "\\$&")}"`;
var unquote = (value) => value.startsWith("\"") && value.endsWith("\"") && value.length > 1 ? value.slice(1, -1).replace(/\\(["\\])/g, "$1") : value;
var splitOutside = (text, separator) => {
	const parts = [];
	let current = "";
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const character = text[i];
		if (character === "\\" && quoted && i + 1 < text.length) {
			current += character + text[++i];
			continue;
		}
		if (character === "\"") quoted = !quoted;
		if (character === separator && !quoted) {
			parts.push(current);
			current = "";
		} else current += character;
	}
	parts.push(current);
	return parts;
};
var tokens = (text) => {
	const found = [];
	let start = -1;
	let quoted = -1;
	for (let i = 0; i <= text.length; i++) {
		const character = text[i];
		if (character === "\\" && quoted >= 0 && i + 1 < text.length) {
			i++;
			continue;
		}
		if (character === "\"") quoted = quoted >= 0 ? -1 : i;
		if (character === void 0 && quoted >= 0) {
			found.push({
				text: text.slice(start),
				start,
				end: text.length
			});
			return {
				found,
				unclosed: {
					start: quoted,
					end: text.length
				}
			};
		}
		const space = character === void 0 || /\s/.test(character) && quoted < 0;
		if (space && start >= 0) {
			found.push({
				text: text.slice(start, i),
				start,
				end: i
			});
			start = -1;
		} else if (!space && start < 0) start = i;
	}
	return {
		found,
		unclosed: null
	};
};
var calendarDate = (value) => {
	const [year, month, day] = value.split("-").map(Number);
	const date = new Date(year, month - 1, day);
	return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};
var fieldNamed = (fields, name) => fields.find((entry) => entry.key.toLowerCase() === name || entry.label.toLowerCase().replace(/\s+/g, "") === name);
var namesField = (fields, text) => tokens(text).found.some(({ text: term }) => {
	const colon = term.indexOf(":");
	return colon > 0 && Boolean(fieldNamed(fields, term.slice(0, colon).toLowerCase()));
});
var listed = (values) => values.length > 6 ? `${values.slice(0, 6).join(", ")} and ${values.length - 6} more` : values.join(", ");
/** The query text for a filter value, in the syntax parseQuery reads. */
var formatQuery = (fields, value) => value.flatMap((filter) => {
	const field = fields.find((entry) => entry.key === filter.field);
	if (!field || !filter.values.length) return [];
	let text;
	if (field.type === "date") text = `${filter.operator === "after" ? ">" : "<"}${filter.values[0]}`;
	else if (field.type === "date-range") text = filter.values.slice(0, 2).join("..");
	else if (field.type === "key-value") text = Array.from({ length: Math.floor(filter.values.length / 2) }, (_, index) => `${quote(filter.values[index * 2])}=${quote(filter.values[index * 2 + 1])}`).join(",");
	else text = filter.values.map(quote).join(",");
	return [`${field.key}:${text}`];
}).join(" ");
/** Reads field:value terms separated by spaces. Lists take commas, dates take <date or >date, ranges take from..to and key-value fields take key=value. The first problem comes back with its place in the text. */
var parseQuery = (fields, text) => {
	const value = [];
	const names = fields.map((field) => field.key);
	const { found, unclosed } = tokens(text);
	if (unclosed) return { error: {
		...unclosed,
		message: "Close the quote, or escape it with a backslash."
	} };
	for (const token of found) {
		const fail = (message) => ({ error: {
			start: token.start,
			end: token.end,
			message
		} });
		const colon = token.text.indexOf(":");
		if (colon <= 0) return fail(`Write each filter as field:value. Fields: ${listed(names)}.`);
		const name = token.text.slice(0, colon).toLowerCase();
		const raw = token.text.slice(colon + 1);
		const failValue = (message) => ({ error: {
			start: token.start + colon + 1,
			end: token.end,
			message
		} });
		const field = fieldNamed(fields, name);
		if (!field) return fail(`There's no field called ${token.text.slice(0, colon)}. Fields: ${listed(names)}.`);
		if (value.some((filter) => filter.field === field.key)) return fail(`${field.key} appears twice. Put its values in one term, separated by commas.`);
		if (!raw) return fail(`${field.key} needs a value.`);
		const rawParts = splitOutside(raw, ",");
		const parts = rawParts.map(unquote);
		const failPart = (index, message) => {
			const start = token.start + colon + 1 + rawParts.slice(0, index).reduce((sum, part) => sum + part.length + 1, 0);
			return { error: {
				start,
				end: start + rawParts[index].length,
				message
			} };
		};
		if (field.type === "select" || field.type === "multi-select") {
			if (field.type === "select" && parts.length > 1) return failValue(`${field.key} takes one value.`);
			const values = [];
			for (const [index, part] of parts.entries()) {
				const option = field.options.find((entry) => entry.value.toLowerCase() === part.toLowerCase() || entry.label.toLowerCase() === part.toLowerCase());
				if (!option && !field.onSearch) return failPart(index, `${field.key} can't be ${part}. Valid values: ${listed(field.options.map((entry) => entry.value))}.`);
				values.push(option?.value ?? part);
			}
			value.push({
				field: field.key,
				values
			});
		} else if (field.type === "date") {
			const match = /^([<>])(\d{4}-\d{2}-\d{2})$/.exec(raw);
			if (!match) return failValue(`Write ${field.key} as <2026-01-31 for before or >2026-01-31 for after.`);
			if (!calendarDate(match[2])) return failValue(`${match[2]} isn't a date.`);
			value.push({
				field: field.key,
				operator: match[1] === ">" ? "after" : "before",
				values: [match[2]]
			});
		} else if (field.type === "date-range") {
			const match = /^(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})$/.exec(raw);
			if (!match) return failValue(`Write ${field.key} as 2026-01-01..2026-01-31.`);
			const invalid = [match[1], match[2]].find((date) => !calendarDate(date));
			if (invalid) return failValue(`${invalid} isn't a date.`);
			const [from, to] = [match[1], match[2]].sort();
			value.push({
				field: field.key,
				values: [from, to]
			});
		} else if (field.type === "key-value") {
			const values = [];
			for (const [index, part] of rawParts.entries()) {
				const [key, ...rest] = splitOutside(part, "=");
				const pair = [unquote(key), unquote(rest.join("="))];
				if (!rest.length || !pair[0] || !pair[1]) return failPart(index, `Write ${field.key} as key=value, with commas between pairs.`);
				values.push(...pair);
			}
			if (field.max !== void 0 && values.length / 2 > field.max) return failValue(`${field.key} takes at most ${field.max} pairs.`);
			value.push({
				field: field.key,
				values
			});
		} else value.push({
			field: field.key,
			values: [unquote(raw)]
		});
	}
	return { value };
};
var squash = (label) => label.toLowerCase().replace(/\s+/g, "");
var suggest = (fields, text, caret) => {
	const { found } = tokens(text);
	const token = found.find((entry) => entry.start <= caret && caret <= entry.end) ?? {
		text: "",
		start: caret,
		end: caret
	};
	const head = text.slice(token.start, caret);
	const colon = head.indexOf(":");
	const replace = (start, end, insert, after = "") => ({
		text: text.slice(0, start) + insert + after + text.slice(end),
		caret: start + insert.length + after.length
	});
	if (colon < 0) {
		const used = found.filter((entry) => entry !== token && entry.text.includes(":")).map((entry) => fieldNamed(fields, entry.text.slice(0, entry.text.indexOf(":")).toLowerCase()));
		const typed = head.toLowerCase();
		const tokenColon = token.text.indexOf(":");
		const end = tokenColon < 0 ? token.end : token.start + tokenColon + 1;
		return {
			label: "Fields",
			field: void 0,
			query: head,
			items: fields.filter((field) => !used.includes(field) && (field.key.toLowerCase().startsWith(typed) || squash(field.label).startsWith(typed))).map((field) => ({
				id: field.key,
				label: field.key,
				meta: squash(field.label) === field.key.toLowerCase() ? void 0 : field.label,
				mono: true,
				...replace(token.start, end, `${field.key}:`)
			}))
		};
	}
	const field = fieldNamed(fields, head.slice(0, colon).toLowerCase());
	if (field?.type !== "select" && field?.type !== "multi-select") return null;
	const valueStart = token.start + colon + 1;
	const raw = text.slice(valueStart, token.end);
	const pieces = field.type === "multi-select" ? splitOutside(raw, ",") : [raw];
	let pieceStart = valueStart;
	let index = 0;
	while (index < pieces.length - 1 && pieceStart + pieces[index].length < caret) pieceStart += pieces[index++].length + 1;
	const pieceEnd = pieceStart + pieces[index].length;
	const written = text.slice(pieceStart, caret);
	const query = /^"(?:[^"\\]|\\.)*"$/.test(written) ? unquote(written) : written.replace(/^"/, "").replace(/\\(["\\])/g, "$1");
	const typed = query.toLowerCase();
	const names = (option) => [option.value.toLowerCase(), option.label.toLowerCase()];
	const taken = pieces.filter((_, other) => other !== index).map((piece) => unquote(piece).toLowerCase()).map((piece) => field.options.find((option) => names(option).includes(piece))?.value ?? piece);
	const atEnd = !/\s/.test(text[pieceEnd] ?? "");
	const options = field.options.filter((option) => !taken.includes(option.value) && !names(option).includes(typed) && (field.onSearch || option.label.toLowerCase().includes(typed) || option.value.toLowerCase().includes(typed)));
	return {
		field,
		query,
		label: field.label,
		items: options.map((option) => ({
			id: option.value,
			label: option.label,
			media: option.media,
			...field.type === "select" && pieceEnd === text.length ? replace(pieceStart, pieceEnd, quote(option.value), atEnd ? " " : "") : {
				...replace(pieceStart, pieceEnd, quote(option.value)),
				dismiss: true
			}
		}))
	};
};
function QueryInput({ label, fields, value, onChange, placeholder, warnings, onText, pending, ref }) {
	const applied = formatQuery(fields, value);
	const [text, setText] = React.useState(applied);
	const [synced, setSynced] = React.useState(applied);
	const [error, setError] = React.useState(null);
	const [caret, setCaret] = React.useState(null);
	const [dismissed, setDismissed] = React.useState(false);
	const [active, setActive] = React.useState(-1);
	if (applied !== synced) {
		setSynced(applied);
		setText(applied);
		setError(null);
	}
	const errorId = React.useId();
	const warningId = React.useId();
	const warned = error ? [] : tokens(text).found.flatMap((token) => {
		const colon = token.text.indexOf(":");
		const key = colon > 0 ? fieldNamed(fields, token.text.slice(0, colon).toLowerCase())?.key : void 0;
		const message = key && warnings?.[key];
		return message ? [{
			...token,
			key,
			message
		}] : [];
	});
	const warningMessages = [...new Set(warned.map((token) => token.message))];
	let mirror = text || /* @__PURE__ */ jsx("span", {
		className: query_input_module_default.placeholder,
		children: placeholder
	});
	if (error) mirror = /* @__PURE__ */ jsxs(Fragment, { children: [
		text.slice(0, error.start),
		/* @__PURE__ */ jsx("span", {
			className: query_input_module_default.bad,
			children: text.slice(error.start, error.end)
		}),
		text.slice(error.end)
	] });
	else if (warned.length) mirror = warned.map((token, index) => /* @__PURE__ */ jsxs(React.Fragment, { children: [
		text.slice(index ? warned[index - 1].end : 0, token.start),
		/* @__PURE__ */ jsx("span", {
			className: query_input_module_default.warn,
			children: token.text
		}),
		index === warned.length - 1 && text.slice(token.end)
	] }, token.start));
	const listId = React.useId();
	const optionId = (index) => `${listId}-${index}`;
	const textarea = React.useRef(null);
	const attach = React.useCallback((node) => {
		textarea.current = node;
		if (typeof ref === "function") return ref(node);
		if (ref) ref.current = node;
	}, [ref]);
	const anchor = React.useRef(null);
	const list = React.useRef(null);
	const listInset = useMenuInset(list);
	const pendingCaret = React.useRef(null);
	const dirty = text.trim() !== applied;
	const suggestions = caret === null ? null : suggest(fields, text, caret);
	const items = suggestions?.items ?? [];
	const choice = suggestions?.field;
	const searching = Boolean(choice?.loading && !items.length);
	const open = Boolean(suggestions) && !dismissed && (items.length > 0 || searching);
	const current = open && active < items.length ? active : -1;
	const search = choice?.onSearch && suggestions ? {
		key: choice.key,
		query: suggestions.query
	} : null;
	const reported = React.useRef(null);
	const report = React.useEffectEvent((next) => {
		const last = reported.current;
		const onSearch = (key) => {
			const field = fields.find((entry) => entry.key === key);
			return field && "onSearch" in field ? field.onSearch : void 0;
		};
		if (last && last.key !== next?.key && last.query) onSearch(last.key)?.("");
		if (next && (last?.key === next.key ? last.query !== next.query : next.query)) onSearch(next.key)?.(next.query);
		reported.current = next;
	});
	React.useEffect(() => {
		report(search);
	}, [search?.key, search?.query]);
	React.useLayoutEffect(() => {
		if (pendingCaret.current === null || !textarea.current) return;
		textarea.current.setSelectionRange(pendingCaret.current, pendingCaret.current);
		pendingCaret.current = null;
	});
	React.useEffect(() => {
		if (current >= 0) document.getElementById(optionId(current))?.scrollIntoView({ block: "nearest" });
	});
	const readCaret = (element) => {
		const next = element.selectionStart === element.selectionEnd ? element.selectionStart : null;
		if (next === caret) return;
		setCaret(next);
		setActive(-1);
	};
	const choose = (suggestion) => {
		setText(suggestion.text);
		setError(null);
		setCaret(suggestion.caret);
		setActive(-1);
		setDismissed(Boolean(suggestion.dismiss));
		pendingCaret.current = suggestion.caret;
	};
	const submit = () => {
		if (pending) return;
		const result = parseQuery(fields, text);
		if ("error" in result && onText && !namesField(fields, text)) {
			setError(null);
			setDismissed(true);
			onText(text.trim());
			return;
		}
		if ("error" in result) {
			setError(result.error);
			return;
		}
		setError(null);
		const next = formatQuery(fields, result.value);
		setText(next);
		setDismissed(true);
		if (next !== applied) onChange(result.value);
	};
	return /* @__PURE__ */ jsxs(Popover, {
		open,
		onOpenChange: (next) => {
			if (!next) setDismissed(true);
		},
		children: [/* @__PURE__ */ jsxs("div", {
			className: query_input_module_default.root,
			"data-slot": "query-input",
			children: [
				/* @__PURE__ */ jsx(PopoverAnchor, {
					asChild: true,
					children: /* @__PURE__ */ jsxs("div", {
						ref: anchor,
						className: query_input_module_default.box,
						"data-invalid": error ? "" : void 0,
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: query_input_module_default.mirror,
								"aria-hidden": true,
								children: [mirror, "​"]
							}),
							/* @__PURE__ */ jsx("textarea", {
								ref: attach,
								className: query_input_module_default.text,
								rows: 1,
								role: "combobox",
								"aria-label": label,
								"aria-invalid": error ? true : void 0,
								"aria-describedby": error ? errorId : warningMessages.length ? warningId : void 0,
								"aria-autocomplete": "list",
								"aria-expanded": open,
								"aria-controls": open ? listId : void 0,
								"aria-activedescendant": current >= 0 ? optionId(current) : void 0,
								placeholder,
								spellCheck: false,
								autoCapitalize: "off",
								autoComplete: "off",
								value: text,
								onChange: (event) => {
									setText(event.target.value.replace(/\r?\n/g, " "));
									setError(null);
									setDismissed(false);
									setActive(-1);
									readCaret(event.target);
								},
								onSelect: (event) => readCaret(event.currentTarget),
								onFocus: (event) => readCaret(event.currentTarget),
								onBlur: () => {
									setCaret(null);
									setDismissed(false);
									setActive(-1);
								},
								onKeyDown: (event) => {
									if (event.nativeEvent.isComposing) return;
									const count = items.length;
									if (open && count && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
										event.preventDefault();
										setActive(event.key === "ArrowDown" ? (current + 1) % count : current <= 0 ? count - 1 : current - 1);
									} else if (!open && dismissed && event.key === "ArrowDown" && count) {
										event.preventDefault();
										setDismissed(false);
									} else if ((event.key === "Enter" || event.key === "Tab") && current >= 0) {
										event.preventDefault();
										choose(items[current]);
									} else if (event.key === "Enter") {
										event.preventDefault();
										submit();
									} else if (event.key === "Escape" && open) {
										event.preventDefault();
										setDismissed(true);
									} else if (event.key === "Escape" && dirty) {
										event.preventDefault();
										setText(applied);
										setError(null);
									}
								}
							}),
							dirty && /* @__PURE__ */ jsx(Button, {
								variant: "ghost",
								size: "xs",
								className: query_input_module_default.apply,
								loading: pending,
								onClick: submit,
								children: "Apply"
							})
						]
					})
				}),
				error && /* @__PURE__ */ jsx("p", {
					id: errorId,
					className: query_input_module_default.error,
					children: error.message
				}),
				warningMessages.length > 0 && /* @__PURE__ */ jsx("ul", {
					id: warningId,
					className: query_input_module_default.warnings,
					children: warningMessages.map((message) => /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
						name: "alert",
						className: "cipher-lead-line"
					}), message] }, message))
				})
			]
		}), /* @__PURE__ */ jsx(PopoverContent, {
			align: "start",
			surface: "menu",
			className: picker_module_default.pathList,
			onOpenAutoFocus: (event) => event.preventDefault(),
			onCloseAutoFocus: (event) => event.preventDefault(),
			onEscapeKeyDown: (event) => event.preventDefault(),
			onInteractOutside: (event) => {
				if (anchor.current?.contains(event.target)) event.preventDefault();
			},
			children: /* @__PURE__ */ jsxs("div", {
				ref: listInset,
				id: listId,
				role: "listbox",
				"aria-label": suggestions?.label,
				"data-scroll-fade": "y",
				className: cn(menu_module_default.list, menu_module_default.inset),
				children: [
					items.map((item, index) => /* @__PURE__ */ jsxs("div", {
						id: optionId(index),
						role: "option",
						tabIndex: -1,
						"aria-selected": index === current,
						"data-active": index === current || void 0,
						className: cn(menu_module_default.row, picker_module_default.option),
						onPointerMove: () => setActive(index),
						onMouseDown: (event) => event.preventDefault(),
						onClick: () => choose(item),
						children: [
							Boolean(item.media) && /* @__PURE__ */ jsx("span", {
								"data-slot": "option-media",
								className: picker_module_default.optionMedia,
								children: item.media
							}),
							/* @__PURE__ */ jsx("span", {
								className: cn(picker_module_default.optionLabel, item.mono && picker_module_default.optionGlob),
								children: item.label
							}),
							item.meta && /* @__PURE__ */ jsx("span", {
								className: picker_module_default.optionMeta,
								children: item.meta
							})
						]
					}, item.id)),
					searching && /* @__PURE__ */ jsx("p", {
						role: "status",
						className: menu_module_default.empty,
						children: "Searching…"
					}),
					/* @__PURE__ */ jsx(ListHighlight, { tip: LabelTip })
				]
			})
		})]
	});
}
export { QueryInput, formatQuery, parseQuery };

//# sourceMappingURL=query-input.js.map