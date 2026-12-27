"use client";
import { useFieldControlAttributes } from "../lib/field-context.js";
import { cn } from "../lib/utils.js";
import controls_module_default from "./controls.module.js";
import code_editor_module_default from "./code-editor.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/ui/code-editor.tsx
var lineFeeds = (text) => text.replace(/\r\n?/g, "\n");
var editorModules;
var languageLoaders = {
	markdown: () => import("@codemirror/lang-markdown").then((module) => module.markdown()),
	yaml: () => import("@codemirror/lang-yaml").then((module) => module.yaml()),
	json: () => import("@codemirror/lang-json").then((module) => module.json()),
	shell: () => Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/shell")]).then(([language, mode]) => language.StreamLanguage.define(mode.shell)),
	python: () => import("@codemirror/lang-python").then((module) => module.python()),
	javascript: () => import("@codemirror/lang-javascript").then((module) => module.javascript()),
	typescript: () => import("@codemirror/lang-javascript").then((module) => module.javascript({ typescript: true }))
};
var languageSupport = /* @__PURE__ */ new Map();
var mergeModule;
async function loadEditor() {
	const [view, state, commands, language, sql, highlight] = await Promise.all([
		import("@codemirror/view"),
		import("@codemirror/state"),
		import("@codemirror/commands"),
		import("@codemirror/language"),
		import("@codemirror/lang-sql"),
		import("@lezer/highlight")
	]);
	const { tags } = highlight;
	const postgres = sql.PostgreSQL.spec;
	return {
		view,
		state,
		commands,
		language,
		sql,
		dialects: {
			postgres: sql.PostgreSQL,
			cockroachdb: sql.SQLDialect.define({
				...postgres,
				keywords: postgres.keywords + " upsert interleave family experimental strict changefeed backup restore survive regions region zone configure scatter split unsplit relocate"
			}),
			mysql: sql.MySQL,
			mssql: sql.MSSQL,
			snowflake: sql.SQLDialect.define({
				...postgres,
				keywords: postgres.keywords + " qualify ilike rlike regexp warehouse stage pipe stream task clone undrop flatten sample tablesample put get list remove merge unpivot pivot",
				types: postgres.types + " variant object array geography number string"
			}),
			clickhouse: sql.SQLDialect.define({
				keywords: postgres.keywords + " final prewhere sample global any asof semi anti array settings format engine ttl optimize materialized codec attach detach system",
				types: "int8 int16 int32 int64 int128 int256 uint8 uint16 uint32 uint64 uint128 uint256 float32 float64 decimal decimal32 decimal64 decimal128 bool boolean string fixedstring uuid date date32 datetime datetime64 enum enum8 enum16 array tuple map nullable lowcardinality nested ipv4 ipv6 json",
				identifierQuotes: "`\"",
				backslashEscapes: true,
				hashComments: true
			})
		},
		highlightStyle: language.HighlightStyle.define([
			{
				tag: tags.comment,
				class: code_editor_module_default.comment
			},
			{
				tag: [tags.string, tags.special(tags.string)],
				class: code_editor_module_default.string
			},
			{
				tag: [
					tags.keyword,
					tags.operatorKeyword,
					tags.bool,
					tags.null
				],
				class: code_editor_module_default.keyword
			},
			{
				tag: [
					tags.number,
					tags.typeName,
					tags.standard(tags.name)
				],
				class: code_editor_module_default.literal
			},
			{
				tag: [
					tags.heading,
					tags.strong,
					tags.propertyName
				],
				class: code_editor_module_default.keyword
			},
			{
				tag: tags.emphasis,
				class: code_editor_module_default.emphasis
			},
			{
				tag: [tags.link, tags.url],
				class: code_editor_module_default.string
			},
			{
				tag: [tags.meta, tags.processingInstruction],
				class: code_editor_module_default.meta
			},
			{
				tag: tags.invalid,
				class: code_editor_module_default.invalid
			}
		]),
		theme: view.EditorView.theme({
			"&": {
				height: "100%",
				backgroundColor: "transparent",
				color: "var(--cipher-ink)"
			},
			"&.cm-focused": { outline: "none" },
			".cm-scroller": {
				fontFamily: "inherit",
				lineHeight: "inherit"
			},
			".cm-content": {
				padding: "0",
				caretColor: "var(--cipher-mark)"
			},
			".cm-line": { padding: "0" },
			".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--cipher-mark)" },
			"&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: "var(--cipher-selected-surface)" },
			".cm-placeholder": { color: "var(--cipher-placeholder)" },
			".cm-gutters": {
				backgroundColor: "transparent",
				border: "none",
				color: "var(--cipher-muted)",
				fontFamily: "inherit"
			},
			".cm-lineNumbers .cm-gutterElement": {
				minWidth: "2ch",
				padding: "0 var(--cipher-space-control-inline-sm) 0 0"
			},
			"&.cm-focused .cm-matchingBracket": {
				backgroundColor: "var(--cipher-selected-surface)",
				outline: "var(--cipher-size-control-border) solid var(--cipher-line)"
			},
			"&.cm-focused .cm-nonmatchingBracket": { backgroundColor: "transparent" },
			"&.cm-merge-b .cm-changedLine": { backgroundColor: "var(--cipher-ok-wash)" },
			"&.cm-merge-b .cm-changedText": {
				background: "color-mix(in oklab, var(--cipher-ok) 24%, transparent)",
				color: "var(--cipher-ink)"
			},
			".cm-deletedChunk": {
				backgroundColor: "var(--cipher-bad-wash)",
				paddingLeft: "0",
				color: "var(--cipher-muted)"
			},
			".cm-deletedChunk .cm-deletedText, &.cm-merge-b .cm-deletedText": {
				background: "color-mix(in oklab, var(--cipher-bad) 24%, transparent)",
				color: "var(--cipher-ink)"
			},
			".cm-deletedLine del, .cm-insertedLine": { textDecoration: "none" }
		}),
		external: state.Annotation.define()
	};
}
var matchesShortcut = (event, binding) => {
	const parts = binding.split("-");
	const key = parts.pop() ?? "";
	const mods = new Set(parts.map((part) => part.toLowerCase()));
	const wantsMeta = mods.has("meta") || mods.has("cmd");
	const wantsCtrl = mods.has("ctrl") || mods.has("control");
	const mod = event.metaKey || event.ctrlKey;
	return event.key.toLowerCase() === key.toLowerCase() && (mods.has("mod") ? mod : event.metaKey === wantsMeta && event.ctrlKey === wantsCtrl) && event.shiftKey === mods.has("shift") && event.altKey === mods.has("alt");
};
function CodeEditor({ value, onChange, language = "sql", dialect = "postgres", lineNumbers = false, onRun, onSelectionChange, shortcuts, placeholder, readOnly = false, invalid, maxLength, diffAgainst, rows = 6, className, style, ref, id, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, "aria-describedby": ariaDescribedby, "aria-invalid": ariaInvalidProp, ...props }) {
	const field = useFieldControlAttributes({
		id,
		"aria-labelledby": ariaLabelledby,
		"aria-describedby": ariaDescribedby,
		"aria-invalid": ariaInvalidProp
	});
	const hostRef = React.useRef(null);
	const fallbackRef = React.useRef(null);
	const viewRef = React.useRef(null);
	const modulesRef = React.useRef(null);
	const compartmentRef = React.useRef(null);
	const latestProps = {
		value,
		onChange,
		onRun,
		onSelectionChange,
		shortcuts,
		readOnly,
		maxLength
	};
	const latest = React.useRef(latestProps);
	latest.current = latestProps;
	const shortcutKeys = Object.keys(shortcuts ?? {}).filter((key) => key !== "Mod-Enter").join("\n");
	const [load, setLoad] = React.useState("loading");
	const [loadedLanguage, setLoadedLanguage] = React.useState();
	const [merge, setMerge] = React.useState();
	const [, rerender] = React.useReducer((count) => count + 1, 0);
	const handoff = React.useRef(null);
	const fallbackSelection = React.useRef("");
	const ariaInvalid = field["aria-invalid"];
	const invalidValue = invalid ? "true" : ariaInvalid === void 0 || ariaInvalid === false || ariaInvalid === "false" ? void 0 : String(ariaInvalid);
	const isInvalid = invalidValue !== void 0;
	React.useImperativeHandle(ref, () => ({
		focus: () => viewRef.current ? viewRef.current.focus() : fallbackRef.current?.focus(),
		getSelection: () => {
			const editor = viewRef.current;
			if (editor) {
				const { from, to } = editor.state.selection.main;
				return {
					from,
					to,
					text: editor.state.sliceDoc(from, to)
				};
			}
			const fallback = fallbackRef.current;
			const current = fallback?.value ?? latest.current.value;
			const from = fallback?.selectionStart ?? current.length;
			const to = fallback?.selectionEnd ?? current.length;
			return {
				from,
				to,
				text: current.slice(from, to)
			};
		},
		replaceRange: (from, to, text) => {
			if (latest.current.readOnly) return false;
			const editor = viewRef.current;
			if (editor) {
				const length = editor.state.doc.length;
				const start = Math.max(0, Math.min(from, to, length));
				const end = Math.min(Math.max(from, to), length);
				const before = editor.state.doc;
				const insert = editor.state.toText(text);
				editor.dispatch({
					changes: {
						from: start,
						to: end,
						insert
					},
					selection: {
						anchor: start,
						head: start + insert.length
					},
					scrollIntoView: true,
					userEvent: "input.replace"
				});
				return editor.state.doc !== before || start === end && text === "";
			}
			const current = fallbackRef.current?.value ?? latest.current.value;
			const start = Math.max(0, Math.min(from, to, current.length));
			const end = Math.min(Math.max(from, to), current.length);
			const inserted = text.split("\r\n").join("\n");
			const next = current.slice(0, start) + inserted + current.slice(end);
			const limit = latest.current.maxLength;
			if (limit !== void 0 && next.length > limit && next.length > current.length) return false;
			latest.current.onChange?.(next);
			requestAnimationFrame(() => fallbackRef.current?.setSelectionRange(start, start + inserted.length));
			return true;
		},
		coordsAt: (position) => {
			const editor = viewRef.current;
			if (!editor) return null;
			const coords = editor.coordsAtPos(Math.min(Math.max(position, 0), editor.state.doc.length));
			return coords ? {
				top: coords.top,
				bottom: coords.bottom,
				left: coords.left
			} : null;
		}
	}), []);
	const configure = React.useCallback((modules) => {
		const { view, state, sql, dialects, external } = modules;
		const attributes = { "aria-multiline": "true" };
		if (field.id) attributes.id = field.id;
		if (ariaLabel) attributes["aria-label"] = ariaLabel;
		if (field["aria-labelledby"]) attributes["aria-labelledby"] = field["aria-labelledby"];
		if (field["aria-describedby"]) attributes["aria-describedby"] = field["aria-describedby"];
		if (invalidValue) attributes["aria-invalid"] = invalidValue;
		if (readOnly) attributes["aria-readonly"] = "true";
		const extraKeys = shortcutKeys ? shortcutKeys.split("\n") : [];
		return [
			extraKeys.length ? state.Prec.highest(view.keymap.of(extraKeys.map((key) => ({
				key,
				run: () => {
					const handler = latest.current.shortcuts?.[key];
					if (!handler) return false;
					handler();
					return true;
				}
			})))) : [],
			language === "sql" ? sql.sql({ dialect: dialects[dialect] }) : loadedLanguage?.language === language ? loadedLanguage.extension : [],
			lineNumbers ? view.lineNumbers() : [],
			diffAgainst !== void 0 && merge ? merge.unifiedMergeView({
				original: diffAgainst,
				mergeControls: false,
				gutter: false,
				syntaxHighlightDeletions: language === "sql"
			}) : [],
			state.EditorState.readOnly.of(readOnly),
			view.EditorView.contentAttributes.of(attributes),
			placeholder ? view.placeholder(placeholder) : [],
			maxLength === void 0 ? [] : state.EditorState.transactionFilter.of((transaction) => transaction.docChanged && !transaction.annotation(external) && transaction.newDoc.length > maxLength && transaction.newDoc.length > transaction.startState.doc.length ? [] : transaction)
		];
	}, [
		shortcutKeys,
		language,
		loadedLanguage,
		dialect,
		lineNumbers,
		diffAgainst,
		merge,
		readOnly,
		placeholder,
		maxLength,
		ariaLabel,
		invalidValue,
		field.id,
		field["aria-labelledby"],
		field["aria-describedby"]
	]);
	const configureRef = React.useRef(configure);
	configureRef.current = configure;
	React.useEffect(() => {
		let disposed = false;
		editorModules ??= loadEditor().catch((error) => {
			editorModules = void 0;
			throw error;
		});
		editorModules.then((modules) => {
			const host = hostRef.current;
			if (disposed || !host) return;
			const { view, state, commands, language, highlightStyle, theme, external } = modules;
			const compartment = new state.Compartment();
			const selected = (editorState) => {
				const range = editorState.selection.main;
				return range.empty ? "" : editorState.sliceDoc(range.from, range.to);
			};
			const fallback = fallbackRef.current;
			handoff.current = fallback ? {
				anchor: fallback.selectionStart,
				head: fallback.selectionEnd,
				focus: document.activeElement === fallback
			} : null;
			const editor = new view.EditorView({
				parent: host,
				state: state.EditorState.create({
					doc: latest.current.value,
					extensions: [
						state.Prec.highest(view.keymap.of([{
							key: "Mod-Enter",
							run: (target) => {
								const run = latest.current.onRun;
								if (!run) return false;
								run(selected(target.state) || target.state.doc.toString());
								return true;
							}
						}])),
						commands.history(),
						view.keymap.of([...commands.defaultKeymap, ...commands.historyKeymap]),
						view.drawSelection(),
						language.bracketMatching(),
						language.syntaxHighlighting(highlightStyle),
						view.EditorView.lineWrapping,
						theme,
						compartment.of(configureRef.current(modules)),
						view.EditorView.updateListener.of((update) => {
							const fromValue = update.transactions.some((transaction) => transaction.annotation(external));
							if (update.docChanged && !fromValue) {
								const next = update.state.doc.toString();
								if (next !== lineFeeds(latest.current.value)) {
									latest.current.onChange?.(next);
									rerender();
								}
							}
							if (update.selectionSet || update.docChanged) {
								const before = selected(update.startState);
								const after = selected(update.state);
								if (before !== after) latest.current.onSelectionChange?.(after);
							}
						})
					]
				})
			});
			viewRef.current = editor;
			modulesRef.current = modules;
			compartmentRef.current = compartment;
			setLoad("ready");
		}, (error) => {
			if (disposed) return;
			console.error("CodeEditor needs the optional peer dependencies @codemirror/view, @codemirror/state, @codemirror/commands, @codemirror/language, @codemirror/lang-sql and @lezer/highlight.", error);
			setLoad("failed");
		});
		return () => {
			disposed = true;
			viewRef.current?.destroy();
			viewRef.current = null;
		};
	}, []);
	React.useEffect(() => {
		if (language === "sql" || language === "text" || !Object.hasOwn(languageLoaders, language)) return void 0;
		let current = true;
		let support = languageSupport.get(language);
		if (!support) {
			support = languageLoaders[language]();
			languageSupport.set(language, support);
			support.catch(() => languageSupport.delete(language));
		}
		support.then((extension) => {
			if (current) setLoadedLanguage({
				language,
				extension
			});
		}, (error) => {
			if (current) console.error(`CodeEditor could not load the ${language} language.`, error);
		});
		return () => {
			current = false;
		};
	}, [language]);
	const wantsDiff = diffAgainst !== void 0;
	React.useEffect(() => {
		if (!wantsDiff || merge) return void 0;
		let current = true;
		mergeModule ??= import("@codemirror/merge").catch((error) => {
			mergeModule = void 0;
			throw error;
		});
		mergeModule.then((module) => {
			if (current) setMerge(module);
		}, (error) => {
			if (current) console.error("CodeEditor could not load @codemirror/merge.", error);
		});
		return () => {
			current = false;
		};
	}, [wantsDiff, merge]);
	React.useEffect(() => {
		const editor = viewRef.current;
		const modules = modulesRef.current;
		const compartment = compartmentRef.current;
		if (load !== "ready" || !editor || !modules || !compartment) return;
		editor.dispatch({ effects: compartment.reconfigure(configure(modules)) });
	}, [load, configure]);
	React.useLayoutEffect(() => {
		const editor = viewRef.current;
		const selection = handoff.current;
		if (load !== "ready" || !editor || !selection) return;
		handoff.current = null;
		const length = editor.state.doc.length;
		editor.dispatch({ selection: {
			anchor: Math.min(selection.anchor, length),
			head: Math.min(selection.head, length)
		} });
		if (selection.focus) editor.focus();
	}, [load]);
	React.useEffect(() => {
		const editor = viewRef.current;
		const modules = modulesRef.current;
		if (load !== "ready" || !editor || !modules) return;
		const current = editor.state.doc.toString();
		if (current === lineFeeds(value)) return;
		editor.dispatch({
			changes: {
				from: 0,
				to: current.length,
				insert: value
			},
			annotations: modules.external.of(true)
		});
	});
	React.useEffect(() => {
		const controlId = field.id;
		if (load !== "ready" || !controlId) return void 0;
		const focusFromLabel = (event) => {
			if ((event.target instanceof Element ? event.target.closest("label") : null)?.htmlFor === controlId) viewRef.current?.focus();
		};
		document.addEventListener("click", focusFromLabel);
		return () => document.removeEventListener("click", focusFromLabel);
	}, [load, field.id]);
	return /* @__PURE__ */ jsxs("div", {
		"data-slot": "code-editor",
		"data-invalid": isInvalid || void 0,
		"data-readonly": readOnly || void 0,
		"data-diff": wantsDiff || void 0,
		style: {
			...style,
			"--cipher-code-editor-rows": rows
		},
		className: cn(controls_module_default.field, code_editor_module_default.editor, className),
		...props,
		children: [load === "ready" ? null : /* @__PURE__ */ jsx("textarea", {
			ref: fallbackRef,
			className: code_editor_module_default.fallback,
			value,
			onChange: (event) => onChange?.(event.target.value),
			onKeyDown: (event) => {
				if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && onRun) {
					event.preventDefault();
					const target = event.currentTarget;
					onRun(target.value.slice(target.selectionStart, target.selectionEnd) || target.value);
					return;
				}
				const shortcut = Object.entries(shortcuts ?? {}).find(([key]) => key !== "Mod-Enter" && matchesShortcut(event, key));
				if (!shortcut) return;
				event.preventDefault();
				shortcut[1]();
			},
			onSelect: (event) => {
				const target = event.currentTarget;
				const selected = target.value.slice(target.selectionStart, target.selectionEnd);
				if (selected === fallbackSelection.current) return;
				fallbackSelection.current = selected;
				onSelectionChange?.(selected);
			},
			placeholder,
			readOnly,
			maxLength,
			spellCheck: false,
			"aria-label": ariaLabel,
			...field,
			"aria-invalid": invalidValue
		}), /* @__PURE__ */ jsx("div", {
			ref: hostRef,
			className: code_editor_module_default.host,
			hidden: load !== "ready"
		})]
	});
}
CodeEditor.displayName = "CodeEditor";
export { CodeEditor };

//# sourceMappingURL=code-editor.js.map