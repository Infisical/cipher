"use client";

import * as React from "react";
import type { SQLDialect } from "@codemirror/lang-sql";
import type { Compartment, EditorState, Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

import { useFieldControlAttributes } from "../lib/field-context";
import { cn } from "../lib/utils";

import controlStyles from "./controls.module.css";
import styles from "./code-editor.module.css";

export type CodeEditorDialect =
  "postgres" | "cockroachdb" | "mysql" | "mssql" | "snowflake" | "clickhouse";

export type CodeEditorLanguage =
  "sql" | "markdown" | "yaml" | "json" | "shell" | "python" | "javascript" | "typescript" | "text";

export type CodeEditorSelection = {
  from: number;
  to: number;
  /** Empty when the selection is a cursor. */
  text: string;
};

export type CodeEditorHandle = {
  focus: () => void;
  /** The main selection, or the cursor position when from equals to. */
  getSelection: () => CodeEditorSelection;
  /** One undoable edit that selects what it inserted; false when read-only or past maxLength. */
  replaceRange: (from: number, to: number, text: string) => boolean;
  /** Where a position is drawn, relative to the viewport, or null while it isn't on screen. */
  coordsAt: (position: number) => { top: number; bottom: number; left: number } | null;
};

export type CodeEditorProps = Omit<
  React.ComponentPropsWithoutRef<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  value: string;
  onChange?: (value: string) => void;
  /** text, like any language CodeEditor doesn't recognise, applies no highlighting. */
  language?: CodeEditorLanguage;
  /** With language sql, the engine whose keywords, types, quoting and comments are highlighted. */
  dialect?: CodeEditorDialect;
  lineNumbers?: boolean;
  /** Mod+Enter. Receives the selected text, or the whole query when nothing is selected. */
  onRun?: (query: string) => void;
  /** The selected text after every selection change, empty when nothing is selected. */
  onSelectionChange?: (selected: string) => void;
  /** Extra bindings in CodeMirror key syntax (Mod-i), ahead of the editor's own; Mod-Enter stays onRun's. */
  shortcuts?: Record<string, () => void>;
  placeholder?: string;
  readOnly?: boolean;
  invalid?: boolean;
  /** Edits that would make the query longer than this many characters are refused. */
  maxLength?: number;
  /** Shows how value differs from this text as an inline diff, until it's undefined again. */
  diffAgainst?: string;
  /** Lines shown before the editor grows. Set a height with className to scroll instead. */
  rows?: number;
  ref?: React.Ref<CodeEditorHandle>;
};

type Loaded = Awaited<ReturnType<typeof loadEditor>>;

const lineFeeds = (text: string) => text.replace(/\r\n?/g, "\n");

let editorModules: Promise<Loaded> | undefined;

const languageLoaders: Record<
  Exclude<CodeEditorLanguage, "sql" | "text">,
  () => Promise<Extension>
> = {
  markdown: () => import("@codemirror/lang-markdown").then((module) => module.markdown()),
  yaml: () => import("@codemirror/lang-yaml").then((module) => module.yaml()),
  json: () => import("@codemirror/lang-json").then((module) => module.json()),
  shell: () =>
    Promise.all([
      import("@codemirror/language"),
      import("@codemirror/legacy-modes/mode/shell")
    ]).then(([language, mode]) => language.StreamLanguage.define(mode.shell)),
  python: () => import("@codemirror/lang-python").then((module) => module.python()),
  javascript: () => import("@codemirror/lang-javascript").then((module) => module.javascript()),
  typescript: () =>
    import("@codemirror/lang-javascript").then((module) => module.javascript({ typescript: true }))
};
const languageSupport = new Map<CodeEditorLanguage, Promise<Extension>>();

type MergeModule = typeof import("@codemirror/merge");
let mergeModule: Promise<MergeModule> | undefined;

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
  const dialects: Record<CodeEditorDialect, SQLDialect> = {
    postgres: sql.PostgreSQL,
    cockroachdb: sql.SQLDialect.define({
      ...postgres,
      keywords:
        postgres.keywords +
        " upsert interleave family experimental strict changefeed backup restore survive regions region zone configure scatter split unsplit relocate"
    }),
    mysql: sql.MySQL,
    mssql: sql.MSSQL,
    snowflake: sql.SQLDialect.define({
      ...postgres,
      keywords:
        postgres.keywords +
        " qualify ilike rlike regexp warehouse stage pipe stream task clone undrop flatten sample tablesample put get list remove merge unpivot pivot",
      types: postgres.types + " variant object array geography number string"
    }),
    clickhouse: sql.SQLDialect.define({
      keywords:
        postgres.keywords +
        " final prewhere sample global any asof semi anti array settings format engine ttl optimize materialized codec attach detach system",
      types:
        "int8 int16 int32 int64 int128 int256 uint8 uint16 uint32 uint64 uint128 uint256 float32 float64 decimal decimal32 decimal64 decimal128 bool boolean string fixedstring uuid date date32 datetime datetime64 enum enum8 enum16 array tuple map nullable lowcardinality nested ipv4 ipv6 json",
      identifierQuotes: '\u0060"',
      backslashEscapes: true,
      hashComments: true
    })
  };
  const highlightStyle = language.HighlightStyle.define([
    { tag: tags.comment, class: styles.comment },
    { tag: [tags.string, tags.special(tags.string)], class: styles.string },
    { tag: [tags.keyword, tags.operatorKeyword, tags.bool, tags.null], class: styles.keyword },
    { tag: [tags.number, tags.typeName, tags.standard(tags.name)], class: styles.literal },
    { tag: [tags.heading, tags.strong, tags.propertyName], class: styles.keyword },
    { tag: tags.emphasis, class: styles.emphasis },
    { tag: [tags.link, tags.url], class: styles.string },
    { tag: [tags.meta, tags.processingInstruction], class: styles.meta },
    { tag: tags.invalid, class: styles.invalid }
  ]);
  const theme = view.EditorView.theme({
    "&": { height: "100%", backgroundColor: "transparent", color: "var(--cipher-ink)" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: "inherit", lineHeight: "inherit" },
    ".cm-content": { padding: "0", caretColor: "var(--cipher-mark)" },
    ".cm-line": { padding: "0" },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--cipher-mark)" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      { backgroundColor: "var(--cipher-selected-surface)" },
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
  });
  const external = state.Annotation.define<boolean>();
  return { view, state, commands, language, sql, dialects, highlightStyle, theme, external };
}

const matchesShortcut = (event: React.KeyboardEvent, binding: string) => {
  const parts = binding.split("-");
  const key = parts.pop() ?? "";
  const mods = new Set(parts.map((part) => part.toLowerCase()));
  const wantsMeta = mods.has("meta") || mods.has("cmd");
  const wantsCtrl = mods.has("ctrl") || mods.has("control");
  const mod = event.metaKey || event.ctrlKey;
  return (
    event.key.toLowerCase() === key.toLowerCase() &&
    (mods.has("mod") ? mod : event.metaKey === wantsMeta && event.ctrlKey === wantsCtrl) &&
    event.shiftKey === mods.has("shift") &&
    event.altKey === mods.has("alt")
  );
};

export function CodeEditor({
  value,
  onChange,
  language = "sql",
  dialect = "postgres",
  lineNumbers = false,
  onRun,
  onSelectionChange,
  shortcuts,
  placeholder,
  readOnly = false,
  invalid,
  maxLength,
  diffAgainst,
  rows = 6,
  className,
  style,
  ref,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalidProp,
  ...props
}: CodeEditorProps) {
  const field = useFieldControlAttributes({
    id,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    "aria-invalid": ariaInvalidProp
  });
  const hostRef = React.useRef<HTMLDivElement>(null);
  const fallbackRef = React.useRef<HTMLTextAreaElement>(null);
  const viewRef = React.useRef<EditorView | null>(null);
  const modulesRef = React.useRef<Loaded | null>(null);
  const compartmentRef = React.useRef<Compartment | null>(null);
  const latestProps = { value, onChange, onRun, onSelectionChange, shortcuts, readOnly, maxLength };
  const latest = React.useRef(latestProps);
  latest.current = latestProps;
  const shortcutKeys = Object.keys(shortcuts ?? {})
    .filter((key) => key !== "Mod-Enter")
    .join("\n");
  const [load, setLoad] = React.useState<"loading" | "ready" | "failed">("loading");
  const [loadedLanguage, setLoadedLanguage] = React.useState<{
    language: CodeEditorLanguage;
    extension: Extension;
  }>();
  const [merge, setMerge] = React.useState<MergeModule>();
  const [, rerender] = React.useReducer((count: number) => count + 1, 0);
  const handoff = React.useRef<{ anchor: number; head: number; focus: boolean } | null>(null);
  const fallbackSelection = React.useRef("");
  const ariaInvalid = field["aria-invalid"];
  const invalidValue = invalid
    ? "true"
    : ariaInvalid === undefined || ariaInvalid === false || ariaInvalid === "false"
      ? undefined
      : (String(ariaInvalid) as "true" | "grammar" | "spelling");
  const isInvalid = invalidValue !== undefined;

  React.useImperativeHandle(
    ref,
    () => ({
      focus: () => (viewRef.current ? viewRef.current.focus() : fallbackRef.current?.focus()),
      getSelection: () => {
        const editor = viewRef.current;
        if (editor) {
          const { from, to } = editor.state.selection.main;
          return { from, to, text: editor.state.sliceDoc(from, to) };
        }
        const fallback = fallbackRef.current;
        const current = fallback?.value ?? latest.current.value;
        const from = fallback?.selectionStart ?? current.length;
        const to = fallback?.selectionEnd ?? current.length;
        return { from, to, text: current.slice(from, to) };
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
            changes: { from: start, to: end, insert },
            selection: { anchor: start, head: start + insert.length },
            scrollIntoView: true,
            userEvent: "input.replace"
          });
          return editor.state.doc !== before || (start === end && text === "");
        }
        // A textarea reports positions in its own LF-only value, not in the raw prop
        const fallback = fallbackRef.current;
        const current = fallback?.value ?? latest.current.value;
        const start = Math.max(0, Math.min(from, to, current.length));
        const end = Math.min(Math.max(from, to), current.length);
        const inserted = text.split("\r\n").join("\n");
        const next = current.slice(0, start) + inserted + current.slice(end);
        const limit = latest.current.maxLength;
        if (limit !== undefined && next.length > limit && next.length > current.length)
          return false;
        latest.current.onChange?.(next);
        requestAnimationFrame(() => fallbackRef.current?.setSelectionRange(start, start + inserted.length));
        return true;
      },
      coordsAt: (position) => {
        const editor = viewRef.current;
        if (!editor) return null;
        const coords = editor.coordsAtPos(Math.min(Math.max(position, 0), editor.state.doc.length));
        return coords ? { top: coords.top, bottom: coords.bottom, left: coords.left } : null;
      }
    }),
    []
  );

  const configure = React.useCallback(
    (modules: Loaded) => {
      const { view, state, sql, dialects, external } = modules;
      const attributes: Record<string, string> = { "aria-multiline": "true" };
      if (field.id) attributes.id = field.id;
      if (ariaLabel) attributes["aria-label"] = ariaLabel;
      if (field["aria-labelledby"]) attributes["aria-labelledby"] = field["aria-labelledby"];
      if (field["aria-describedby"]) attributes["aria-describedby"] = field["aria-describedby"];
      if (invalidValue) attributes["aria-invalid"] = invalidValue;
      if (readOnly) attributes["aria-readonly"] = "true";
      const extraKeys = shortcutKeys ? shortcutKeys.split("\n") : [];
      return [
        extraKeys.length
          ? state.Prec.highest(
              view.keymap.of(
                extraKeys.map((key) => ({
                  key,
                  run: () => {
                    const handler = latest.current.shortcuts?.[key];
                    if (!handler) return false;
                    handler();
                    return true;
                  }
                }))
              )
            )
          : [],
        language === "sql"
          ? sql.sql({ dialect: dialects[dialect] })
          : loadedLanguage?.language === language
            ? loadedLanguage.extension
            : [],
        lineNumbers ? view.lineNumbers() : [],
        diffAgainst !== undefined && merge
          ? merge.unifiedMergeView({
              original: diffAgainst,
              mergeControls: false,
              gutter: false,
              syntaxHighlightDeletions: language === "sql"
            })
          : [],
        state.EditorState.readOnly.of(readOnly),
        view.EditorView.contentAttributes.of(attributes),
        placeholder ? view.placeholder(placeholder) : [],
        maxLength === undefined
          ? []
          : state.EditorState.transactionFilter.of((transaction) =>
              transaction.docChanged &&
              !transaction.annotation(external) &&
              transaction.newDoc.length > maxLength &&
              transaction.newDoc.length > transaction.startState.doc.length
                ? []
                : transaction
            )
      ];
    },
    [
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
    ]
  );
  const configureRef = React.useRef(configure);
  configureRef.current = configure;

  React.useEffect(() => {
    let disposed = false;
    editorModules ??= loadEditor().catch((error: unknown) => {
      editorModules = undefined;
      throw error;
    });
    editorModules.then(
      (modules) => {
        const host = hostRef.current;
        if (disposed || !host) return;
        const { view, state, commands, language, highlightStyle, theme, external } = modules;
        const compartment = new state.Compartment();
        const selected = (editorState: EditorState) => {
          const range = editorState.selection.main;
          return range.empty ? "" : editorState.sliceDoc(range.from, range.to);
        };
        const fallback = fallbackRef.current;
        handoff.current = fallback
          ? {
              anchor: fallback.selectionStart,
              head: fallback.selectionEnd,
              focus: document.activeElement === fallback
            }
          : null;
        const editor = new view.EditorView({
          parent: host,
          state: state.EditorState.create({
            doc: latest.current.value,
            extensions: [
              state.Prec.highest(
                view.keymap.of([
                  {
                    key: "Mod-Enter",
                    run: (target) => {
                      const run = latest.current.onRun;
                      if (!run) return false;
                      run(selected(target.state) || target.state.doc.toString());
                      return true;
                    }
                  }
                ])
              ),
              commands.history(),
              view.keymap.of([...commands.defaultKeymap, ...commands.historyKeymap]),
              view.drawSelection(),
              language.bracketMatching(),
              language.syntaxHighlighting(highlightStyle),
              view.EditorView.lineWrapping,
              theme,
              compartment.of(configureRef.current(modules)),
              view.EditorView.updateListener.of((update) => {
                const fromValue = update.transactions.some((transaction) =>
                  transaction.annotation(external)
                );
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
      },
      (error: unknown) => {
        if (disposed) return;
        console.error(
          "CodeEditor needs the optional peer dependencies @codemirror/view, @codemirror/state, @codemirror/commands, @codemirror/language, @codemirror/lang-sql and @lezer/highlight.",
          error
        );
        setLoad("failed");
      }
    );
    return () => {
      disposed = true;
      viewRef.current?.destroy();
      viewRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    if (language === "sql" || language === "text" || !Object.hasOwn(languageLoaders, language))
      return undefined;
    let current = true;
    let support = languageSupport.get(language);
    if (!support) {
      support = languageLoaders[language]();
      languageSupport.set(language, support);
      support.catch(() => languageSupport.delete(language));
    }
    support.then(
      (extension) => {
        if (current) setLoadedLanguage({ language, extension });
      },
      (error: unknown) => {
        if (current) console.error(`CodeEditor could not load the ${language} language.`, error);
      }
    );
    return () => {
      current = false;
    };
  }, [language]);

  const wantsDiff = diffAgainst !== undefined;
  React.useEffect(() => {
    if (!wantsDiff || merge) return undefined;
    let current = true;
    mergeModule ??= import("@codemirror/merge").catch((error: unknown) => {
      mergeModule = undefined;
      throw error;
    });
    mergeModule.then(
      (module) => {
        if (current) setMerge(module);
      },
      (error: unknown) => {
        if (current) console.error("CodeEditor could not load @codemirror/merge.", error);
      }
    );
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
    editor.dispatch({
      selection: {
        anchor: Math.min(selection.anchor, length),
        head: Math.min(selection.head, length)
      }
    });
    if (selection.focus) editor.focus();
  }, [load]);

  React.useEffect(() => {
    const editor = viewRef.current;
    const modules = modulesRef.current;
    if (load !== "ready" || !editor || !modules) return;
    const current = editor.state.doc.toString();
    if (current === lineFeeds(value)) return;
    editor.dispatch({
      changes: { from: 0, to: current.length, insert: value },
      annotations: modules.external.of(true)
    });
  });

  React.useEffect(() => {
    const controlId = field.id;
    if (load !== "ready" || !controlId) return undefined;
    const focusFromLabel = (event: MouseEvent) => {
      const label = event.target instanceof Element ? event.target.closest("label") : null;
      if (label?.htmlFor === controlId) viewRef.current?.focus();
    };
    document.addEventListener("click", focusFromLabel);
    return () => document.removeEventListener("click", focusFromLabel);
  }, [load, field.id]);

  return (
    <div
      data-slot="code-editor"
      data-invalid={isInvalid || undefined}
      data-readonly={readOnly || undefined}
      data-diff={wantsDiff || undefined}
      style={{ ...style, "--cipher-code-editor-rows": rows } as React.CSSProperties}
      className={cn(controlStyles.field, styles.editor, className)}
      {...props}
    >
      {load === "ready" ? null : (
        <textarea
          ref={fallbackRef}
          className={styles.fallback}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          onKeyDown={(event) => {
            const isRunKey =
              event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
            if (isRunKey && onRun) {
              event.preventDefault();
              const target = event.currentTarget;
              onRun(target.value.slice(target.selectionStart, target.selectionEnd) || target.value);
              return;
            }
            const shortcut = Object.entries(shortcuts ?? {}).find(
              ([key]) => key !== "Mod-Enter" && matchesShortcut(event, key)
            );
            if (!shortcut) return;
            event.preventDefault();
            shortcut[1]();
          }}
          onSelect={(event) => {
            const target = event.currentTarget;
            const selected = target.value.slice(target.selectionStart, target.selectionEnd);
            if (selected === fallbackSelection.current) return;
            fallbackSelection.current = selected;
            onSelectionChange?.(selected);
          }}
          placeholder={placeholder}
          readOnly={readOnly}
          maxLength={maxLength}
          spellCheck={false}
          aria-label={ariaLabel}
          {...field}
          aria-invalid={invalidValue}
        />
      )}
      <div ref={hostRef} className={styles.host} hidden={load !== "ready"} />
    </div>
  );
}
CodeEditor.displayName = "CodeEditor";
