import * as React from "react";

import { ListHighlight } from "../lib/list-highlight";
import { cn } from "../lib/utils";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { useMenuInset } from "../ui/menu-inset";
import { Popover, PopoverAnchor, PopoverContent } from "../ui/popover";
import type { FilterBarField, FilterBarFilter, FilterBarOption } from "./filter-bar";

import menu from "../ui/menu.module.css";
import picker from "../ui/picker.module.css";
import styles from "./query-input.module.css";
import { LabelTip } from "../ui/tooltip";

export type QueryError = { start: number; end: number; message: string };

const quote = (value: string) =>
  /^[^\s,="\\]+$/.test(value) ? value : `"${value.replace(/["\\]/g, "\\$&")}"`;

const unquote = (value: string) =>
  value.startsWith('"') && value.endsWith('"') && value.length > 1
    ? value.slice(1, -1).replace(/\\(["\\])/g, "$1")
    : value;

const splitOutside = (text: string, separator: string) => {
  const parts: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    if (character === "\\" && quoted && i + 1 < text.length) {
      current += character + text[++i];
      continue;
    }
    if (character === '"') quoted = !quoted;
    if (character === separator && !quoted) {
      parts.push(current);
      current = "";
    } else current += character;
  }
  parts.push(current);
  return parts;
};

const tokens = (text: string) => {
  const found: { text: string; start: number; end: number }[] = [];
  let start = -1;
  let quoted = -1;
  for (let i = 0; i <= text.length; i++) {
    const character = text[i];
    if (character === "\\" && quoted >= 0 && i + 1 < text.length) {
      i++;
      continue;
    }
    if (character === '"') quoted = quoted >= 0 ? -1 : i;
    if (character === undefined && quoted >= 0) {
      found.push({ text: text.slice(start), start, end: text.length });
      return { found, unclosed: { start: quoted, end: text.length } };
    }
    const space = character === undefined || (/\s/.test(character) && quoted < 0);
    if (space && start >= 0) {
      found.push({ text: text.slice(start, i), start, end: i });
      start = -1;
    } else if (!space && start < 0) start = i;
  }
  return { found, unclosed: null };
};

const calendarDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

const fieldNamed = (fields: readonly FilterBarField[], name: string) =>
  fields.find(
    (entry) =>
      entry.key.toLowerCase() === name || entry.label.toLowerCase().replace(/\s+/g, "") === name
  );

const namesField = (fields: readonly FilterBarField[], text: string) =>
  tokens(text).found.some(({ text: term }) => {
    const colon = term.indexOf(":");
    return colon > 0 && Boolean(fieldNamed(fields, term.slice(0, colon).toLowerCase()));
  });

const listed = (values: readonly string[]) =>
  values.length > 6
    ? `${values.slice(0, 6).join(", ")} and ${values.length - 6} more`
    : values.join(", ");

/** The query text for a filter value, in the syntax parseQuery reads. */
export const formatQuery = (fields: readonly FilterBarField[], value: readonly FilterBarFilter[]) =>
  value
    .flatMap((filter) => {
      const field = fields.find((entry) => entry.key === filter.field);
      if (!field || !filter.values.length) return [];
      let text: string;
      if (field.type === "date")
        text = `${filter.operator === "after" ? ">" : "<"}${filter.values[0]}`;
      else if (field.type === "date-range") text = filter.values.slice(0, 2).join("..");
      else if (field.type === "key-value")
        text = Array.from(
          { length: Math.floor(filter.values.length / 2) },
          (_, index) => `${quote(filter.values[index * 2])}=${quote(filter.values[index * 2 + 1])}`
        ).join(",");
      else text = filter.values.map(quote).join(",");
      return [`${field.key}:${text}`];
    })
    .join(" ");

/** Reads field:value terms separated by spaces. Lists take commas, dates take <date or >date, ranges take from..to and key-value fields take key=value. The first problem comes back with its place in the text. */
export const parseQuery = (
  fields: readonly FilterBarField[],
  text: string
): { value: FilterBarFilter[] } | { error: QueryError } => {
  const value: FilterBarFilter[] = [];
  const names = fields.map((field) => field.key);
  const { found, unclosed } = tokens(text);
  if (unclosed)
    return { error: { ...unclosed, message: "Close the quote, or escape it with a backslash." } };
  for (const token of found) {
    const fail = (message: string) => ({
      error: { start: token.start, end: token.end, message }
    });
    const colon = token.text.indexOf(":");
    if (colon <= 0) return fail(`Write each filter as field:value. Fields: ${listed(names)}.`);
    const name = token.text.slice(0, colon).toLowerCase();
    const raw = token.text.slice(colon + 1);
    const failValue = (message: string) => ({
      error: { start: token.start + colon + 1, end: token.end, message }
    });
    const field = fieldNamed(fields, name);
    if (!field)
      return fail(
        `There's no field called ${token.text.slice(0, colon)}. Fields: ${listed(names)}.`
      );
    if (value.some((filter) => filter.field === field.key))
      return fail(`${field.key} appears twice. Put its values in one term, separated by commas.`);
    if (!raw) return fail(`${field.key} needs a value.`);
    const rawParts = splitOutside(raw, ",");
    const parts = rawParts.map(unquote);
    const failPart = (index: number, message: string) => {
      const start =
        token.start +
        colon +
        1 +
        rawParts.slice(0, index).reduce((sum, part) => sum + part.length + 1, 0);
      return { error: { start, end: start + rawParts[index].length, message } };
    };
    if (field.type === "select" || field.type === "multi-select") {
      if (field.type === "select" && parts.length > 1)
        return failValue(`${field.key} takes one value.`);
      const values: string[] = [];
      for (const [index, part] of parts.entries()) {
        const option = field.options.find(
          (entry) =>
            entry.value.toLowerCase() === part.toLowerCase() ||
            entry.label.toLowerCase() === part.toLowerCase()
        );
        if (!option && !field.onSearch)
          return failPart(
            index,
            `${field.key} can't be ${part}. Valid values: ${listed(field.options.map((entry) => entry.value))}.`
          );
        values.push(option?.value ?? part);
      }
      value.push({ field: field.key, values });
    } else if (field.type === "date") {
      const match = /^([<>])(\d{4}-\d{2}-\d{2})$/.exec(raw);
      if (!match)
        return failValue(`Write ${field.key} as <2026-01-31 for before or >2026-01-31 for after.`);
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
      value.push({ field: field.key, values: [from, to] });
    } else if (field.type === "key-value") {
      const values: string[] = [];
      for (const [index, part] of rawParts.entries()) {
        const [key, ...rest] = splitOutside(part, "=");
        const pair = [unquote(key), unquote(rest.join("="))];
        if (!rest.length || !pair[0] || !pair[1])
          return failPart(index, `Write ${field.key} as key=value, with commas between pairs.`);
        values.push(...pair);
      }
      if (field.max !== undefined && values.length / 2 > field.max)
        return failValue(`${field.key} takes at most ${field.max} pairs.`);
      value.push({ field: field.key, values });
    } else value.push({ field: field.key, values: [unquote(raw)] });
  }
  return { value };
};

type Suggestion = {
  id: string;
  label: string;
  meta?: string;
  media?: React.ReactNode;
  mono?: boolean;
  text: string;
  caret: number;
  dismiss?: boolean;
};

const squash = (label: string) => label.toLowerCase().replace(/\s+/g, "");

const suggest = (fields: readonly FilterBarField[], text: string, caret: number) => {
  const { found } = tokens(text);
  const token = found.find((entry) => entry.start <= caret && caret <= entry.end) ?? {
    text: "",
    start: caret,
    end: caret
  };
  const head = text.slice(token.start, caret);
  const colon = head.indexOf(":");
  const replace = (start: number, end: number, insert: string, after = "") => ({
    text: text.slice(0, start) + insert + after + text.slice(end),
    caret: start + insert.length + after.length
  });
  if (colon < 0) {
    const used = found
      .filter((entry) => entry !== token && entry.text.includes(":"))
      .map((entry) =>
        fieldNamed(fields, entry.text.slice(0, entry.text.indexOf(":")).toLowerCase())
      );
    const typed = head.toLowerCase();
    const tokenColon = token.text.indexOf(":");
    const end = tokenColon < 0 ? token.end : token.start + tokenColon + 1;
    return {
      label: "Fields",
      field: undefined,
      query: head,
      items: fields
        .filter(
          (field) =>
            !used.includes(field) &&
            (field.key.toLowerCase().startsWith(typed) || squash(field.label).startsWith(typed))
        )
        .map((field): Suggestion => ({
          id: field.key,
          label: field.key,
          meta: squash(field.label) === field.key.toLowerCase() ? undefined : field.label,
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
  while (index < pieces.length - 1 && pieceStart + pieces[index].length < caret)
    pieceStart += pieces[index++].length + 1;
  const pieceEnd = pieceStart + pieces[index].length;
  const written = text.slice(pieceStart, caret);
  const query = /^"(?:[^"\\]|\\.)*"$/.test(written)
    ? unquote(written)
    : written.replace(/^"/, "").replace(/\\(["\\])/g, "$1");
  const typed = query.toLowerCase();
  const names = (option: FilterBarOption) => [
    option.value.toLowerCase(),
    option.label.toLowerCase()
  ];
  const taken = pieces
    .filter((_, other) => other !== index)
    .map((piece) => unquote(piece).toLowerCase())
    .map((piece) => field.options.find((option) => names(option).includes(piece))?.value ?? piece);
  const atEnd = !/\s/.test(text[pieceEnd] ?? "");
  const options = field.options.filter(
    (option) =>
      !taken.includes(option.value) &&
      !names(option).includes(typed) &&
      (field.onSearch ||
        option.label.toLowerCase().includes(typed) ||
        option.value.toLowerCase().includes(typed))
  );
  return {
    field,
    query,
    label: field.label,
    items: options.map((option): Suggestion => ({
      id: option.value,
      label: option.label,
      media: option.media,
      ...(field.type === "select" && pieceEnd === text.length
        ? replace(pieceStart, pieceEnd, quote(option.value), atEnd ? " " : "")
        : { ...replace(pieceStart, pieceEnd, quote(option.value)), dismiss: true })
    }))
  };
};

export type QueryInputProps = {
  /** The accessible name of the query field. */
  label: string;
  /** Suggested while typing: field keys at the start of a term, then after key: the options of select and multi-select fields. A field with onSearch gets each partial value (and "" when the suggestions move to another field) and lists its options as they arrive, unfiltered, with Searching… while loading is set and nothing has arrived. */
  fields: readonly FilterBarField[];
  value: readonly FilterBarFilter[];
  /** Called once per Enter or Apply with the parsed filters, never while typing. */
  onChange: (value: FilterBarFilter[]) => void;
  placeholder?: string;
  /** A message per field key for a filter that applies but needs attention, such as the warnings passed to FilterBar. Its terms get a warn underline and the messages show below the field. */
  warnings?: Readonly<Partial<Record<string, string>>>;
  /** Called on Enter or Apply with text that names no field at all, such as a question in plain words, instead of showing a parse error. The text stays in the field until value changes, so remount the field (with a key) to clear it once the text is handled. */
  onText?: (text: string) => void;
  /** While onText's text is being handled: the Apply button shows a spinner. */
  pending?: boolean;
  ref?: React.Ref<HTMLTextAreaElement>;
};

export function QueryInput({
  label,
  fields,
  value,
  onChange,
  placeholder,
  warnings,
  onText,
  pending,
  ref
}: QueryInputProps) {
  const applied = formatQuery(fields, value);
  const [text, setText] = React.useState(applied);
  const [synced, setSynced] = React.useState(applied);
  const [error, setError] = React.useState<QueryError | null>(null);
  const [caret, setCaret] = React.useState<number | null>(null);
  const [dismissed, setDismissed] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  if (applied !== synced) {
    setSynced(applied);
    setText(applied);
    setError(null);
  }
  const errorId = React.useId();
  const warningId = React.useId();
  const warned = error
    ? []
    : tokens(text).found.flatMap((token) => {
        const colon = token.text.indexOf(":");
        const key =
          colon > 0 ? fieldNamed(fields, token.text.slice(0, colon).toLowerCase())?.key : undefined;
        const message = key && warnings?.[key];
        return message ? [{ ...token, key, message }] : [];
      });
  const warningMessages = [...new Set(warned.map((token) => token.message))];
  let mirror: React.ReactNode = text || <span className={styles.placeholder}>{placeholder}</span>;
  if (error)
    mirror = (
      <>
        {text.slice(0, error.start)}
        <span className={styles.bad}>{text.slice(error.start, error.end)}</span>
        {text.slice(error.end)}
      </>
    );
  else if (warned.length)
    mirror = warned.map((token, index) => (
      <React.Fragment key={token.start}>
        {text.slice(index ? warned[index - 1].end : 0, token.start)}
        <span className={styles.warn}>{token.text}</span>
        {index === warned.length - 1 && text.slice(token.end)}
      </React.Fragment>
    ));
  const listId = React.useId();
  const optionId = (index: number) => `${listId}-${index}`;
  const textarea = React.useRef<HTMLTextAreaElement | null>(null);
  const attach = React.useCallback(
    (node: HTMLTextAreaElement | null) => {
      textarea.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    },
    [ref]
  );
  const anchor = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const listInset = useMenuInset(list);
  const pendingCaret = React.useRef<number | null>(null);
  const dirty = text.trim() !== applied;
  const suggestions = caret === null ? null : suggest(fields, text, caret);
  const items = suggestions?.items ?? [];
  const choice = suggestions?.field;
  const searching = Boolean(choice?.loading && !items.length);
  const open = Boolean(suggestions) && !dismissed && (items.length > 0 || searching);
  const current = open && active < items.length ? active : -1;
  const search =
    choice?.onSearch && suggestions ? { key: choice.key, query: suggestions.query } : null;

  const reported = React.useRef<{ key: string; query: string } | null>(null);
  const report = React.useEffectEvent((next: { key: string; query: string } | null) => {
    const last = reported.current;
    const onSearch = (key: string) => {
      const field = fields.find((entry) => entry.key === key);
      return field && "onSearch" in field ? field.onSearch : undefined;
    };
    if (last && last.key !== next?.key && last.query) onSearch(last.key)?.("");
    if (next && (last?.key === next.key ? last.query !== next.query : next.query))
      onSearch(next.key)?.(next.query);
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
    if (current >= 0)
      document.getElementById(optionId(current))?.scrollIntoView({ block: "nearest" });
  });

  const readCaret = (element: HTMLTextAreaElement) => {
    const next = element.selectionStart === element.selectionEnd ? element.selectionStart : null;
    if (next === caret) return;
    setCaret(next);
    setActive(-1);
  };
  const choose = (suggestion: Suggestion) => {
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

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (!next) setDismissed(true);
      }}
    >
      <div className={styles.root} data-slot="query-input">
        <PopoverAnchor asChild>
          <div ref={anchor} className={styles.box} data-invalid={error ? "" : undefined}>
            <div className={styles.mirror} aria-hidden>
              {mirror}
              {"\u200b"}
            </div>
            <textarea
              ref={attach}
              className={styles.text}
              rows={1}
              role="combobox"
              aria-label={label}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : warningMessages.length ? warningId : undefined}
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={open ? listId : undefined}
              aria-activedescendant={current >= 0 ? optionId(current) : undefined}
              placeholder={placeholder}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              value={text}
              onChange={(event) => {
                setText(event.target.value.replace(/\r?\n/g, " "));
                setError(null);
                setDismissed(false);
                setActive(-1);
                readCaret(event.target);
              }}
              onSelect={(event) => readCaret(event.currentTarget)}
              onFocus={(event) => readCaret(event.currentTarget)}
              onBlur={() => {
                setCaret(null);
                setDismissed(false);
                setActive(-1);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                const count = items.length;
                if (open && count && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
                  event.preventDefault();
                  setActive(
                    event.key === "ArrowDown"
                      ? (current + 1) % count
                      : current <= 0
                        ? count - 1
                        : current - 1
                  );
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
              }}
            />
            {dirty && (
              <Button
                variant="ghost"
                size="xs"
                className={styles.apply}
                loading={pending}
                onClick={submit}
              >
                Apply
              </Button>
            )}
          </div>
        </PopoverAnchor>
        {error && (
          <p id={errorId} className={styles.error}>
            {error.message}
          </p>
        )}
        {warningMessages.length > 0 && (
          <ul id={warningId} className={styles.warnings}>
            {warningMessages.map((message) => (
              <li key={message}>
                <Icon name="alert" className="cipher-lead-line" />
                {message}
              </li>
            ))}
          </ul>
        )}
      </div>
      <PopoverContent
        align="start"
        surface="menu"
        className={picker.pathList}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (anchor.current?.contains(event.target as Node)) event.preventDefault();
        }}
      >
        <div
          ref={listInset}
          id={listId}
          role="listbox"
          aria-label={suggestions?.label}
          data-scroll-fade="y"
          className={cn(menu.list, menu.inset)}
        >
          {items.map((item, index) => (
            <div
              key={item.id}
              id={optionId(index)}
              role="option"
              tabIndex={-1}
              aria-selected={index === current}
              data-active={index === current || undefined}
              className={cn(menu.row, picker.option)}
              onPointerMove={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(item)}
            >
              {Boolean(item.media) && (
                <span data-slot="option-media" className={picker.optionMedia}>
                  {item.media}
                </span>
              )}
              <span className={cn(picker.optionLabel, item.mono && picker.optionGlob)}>
                {item.label}
              </span>
              {item.meta && <span className={picker.optionMeta}>{item.meta}</span>}
            </div>
          ))}
          {searching && (
            <p role="status" className={menu.empty}>
              Searching…
            </p>
          )}
          <ListHighlight tip={LabelTip} />
        </div>
      </PopoverContent>
    </Popover>
  );
}
