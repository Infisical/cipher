import * as React from "react";
import { useReportListQuery } from "../lib/list-query";
import { cn } from "../lib/utils";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";
import { Calendar } from "../ui/calendar";
import { DatePicker } from "../ui/date-picker";
import {
  DateRangePicker,
  DateRangePickerContent,
  type DateRangePickerProps
} from "../ui/date-range-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from "../ui/dropdown-menu";
import { Input } from "../ui/input";
import { MultiSelect } from "../ui/multi-select";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverFooter,
  PopoverTrigger
} from "../ui/popover";
import { Select } from "../ui/select";
import { Icon } from "../ui/icon";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";
import { Tooltip } from "../ui/tooltip";

import styles from "./filter-bar.module.css";

export type FilterBarOption = {
  value: string;
  label: string;
  group?: string;
  /** A logo or image before the label, sized like an icon, in the option row and in the applied chip. It never shrinks; the value truncates first. */
  media?: React.ReactNode;
};
type FilterBarChoiceField = {
  key: string;
  label: string;
  options: readonly FilterBarOption[];
  searchable?: boolean;
  /** Searches on the server: called with each query (and with "" when the picker closes), while options holds the results as they arrive. Options are not filtered locally. Applied values keep the labels of options seen earlier, so include them in options on first render. */
  onSearch?: (query: string) => void;
  /** While onSearch is in flight: a spinner in the search field, and Searching… in place of the empty text. */
  loading?: boolean;
};
export type FilterBarField =
  | (FilterBarChoiceField & { type: "select" })
  | (FilterBarChoiceField & { type: "multi-select" })
  | { key: string; label: string; type: "date"; defaultMonth?: Date }
  | ({
      key: string;
      label: string;
      type: "date-range";
      defaultMonth?: Date;
    } & Pick<DateRangePickerProps, "presets" | "numberOfMonths">)
  | {
      key: string;
      label: string;
      type: "text";
      placeholder?: string;
      /** How the chip reads the value, such as "is" for an exact match. Defaults to "contains". */
      verb?: string;
    }
  | {
      key: string;
      label: string;
      type: "key-value";
      keyPlaceholder?: string;
      valuePlaceholder?: string;
      /** The most pairs a person can add. */
      max?: number;
      /** How the chip reads the pairs. Defaults to "has". */
      verb?: string;
    };
export type FilterBarFilter = {
  field: string;
  operator?: "before" | "after";
  /** ISO dates for date fields: one for date, [from, to] for date-range. Key-value fields alternate key and value: [key, value, key, value]. */
  values: string[];
};
export type FilterBarProps = {
  label: string;
  /** Leave out for a bar that is only a search box. */
  fields?: readonly FilterBarField[];
  /** Applied filters. Only filters with values arrive here: one just added stays in the bar until its picker closes, and leaves without a change if none was picked. */
  value?: readonly FilterBarFilter[];
  onChange?: (value: FilterBarFilter[]) => void;
  /** Your own search control. Leave out and pass searchValue and onSearchChange for the built-in one. Pass searchValue with it too, so a ListQueryScope knows the list is searched. */
  search?: React.ReactNode;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  /** A request for the applied search is in flight. The built-in search shows progress in place of its search icon once it has lasted a moment; a search control of your own takes its own pending. */
  pending?: boolean;
  /** The built-in search's accessible name, and its placeholder unless searchPlaceholder is set. */
  searchLabel?: string;
  searchPlaceholder?: string;
  /** "/" focuses the built-in search from anywhere on the page. Turn it off on a second FilterBar so only the main search answers "/". */
  slashShortcut?: boolean;
  /** The search stops at size-search-max; fill stretches it across the row up to the filters and actions. */
  width?: "fill";
  actions?: React.ReactNode;
  /** A saved-view picker or view tabs, first in the page row. */
  view?: React.ReactNode;
  /** chips: each chip opens its own picker and every pick applies at once. batched: chips are read only, and one editor changes every filter and applies them together with Apply. Clicking a chip opens the editor on its row. Defaults to chips. */
  editor?: "chips" | "batched";
  /** The filters of the view on screen. Chips that differ from it get the changed outline, and while value differs from it the band shows Revert and saveAction, even with no filters left. */
  baseline?: readonly FilterBarFilter[];
  /** Puts value back to baseline. Shown as Revert while value differs from baseline. */
  onRevert?: () => void;
  /** Shown at the end of the band while value differs from baseline, such as a Save view button. */
  saveAction?: React.ReactNode;
  /** Takes the chips' place in the band, such as a QueryInput, and keeps the band shown. The add filter controls hide while it is set. */
  query?: React.ReactNode;
  /** For editor batched: called with the editor's filters each time a row changes, before Apply, and with null when the editor closes. Rows without a field or values are left out. Use it to build fields from the draft, such as the options of one field that depend on another field's pick. */
  onDraftChange?: (draft: FilterBarFilter[] | null) => void;
  /** A message per field key for a filter that applies but needs attention, such as one the server ignores until another filter is set. Its chip takes the warn tone with a warning glyph and shows the message in a tooltip and as its description, and its row in the batched editor shows the message. Pass the same warnings to a QueryInput in query. */
  warnings?: Readonly<Partial<Record<string, string>>>;
};

const ChipTrigger = ({
  warning,
  ref,
  ...props
}: React.ComponentProps<typeof Button> & { warning?: string }) => {
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  if (open && !warning) setOpen(false);
  return (
    <Tooltip
      content={warning || props["aria-label"]}
      open={open}
      onOpenChange={(next) => setOpen(next && Boolean(warning))}
    >
      <Button
        ref={ref}
        {...props}
        icon={warning ? "alert" : undefined}
        aria-describedby={
          [props["aria-describedby"], warning && id].filter(Boolean).join(" ") || undefined
        }
      >
        {props.children}
        {warning && (
          <span id={id} hidden>
            {warning}
          </span>
        )}
      </Button>
    </Tooltip>
  );
};

const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const parseDate = (value: string | undefined) => {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const shortRange = (from: Date, to: Date) => {
  const withYear =
    from.getFullYear() !== to.getFullYear() || from.getFullYear() !== new Date().getFullYear();
  const format = (date: Date) =>
    date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: withYear ? "numeric" : undefined
    });
  return from.getTime() === to.getTime() ? format(from) : `${format(from)} to ${format(to)}`;
};

export const describeFilter = (
  field: FilterBarField,
  filter: FilterBarFilter,
  remembered: readonly FilterBarOption[] = []
) => {
  if (field.type === "date")
    return {
      verb: filter.operator ?? "before",
      value: filter.values[0] ?? "any date"
    };
  if (field.type === "date-range") {
    const from = parseDate(filter.values[0]);
    const to = parseDate(filter.values[1]);
    if (!from || !to) return { verb: "is", value: "any date" };
    return {
      verb: from.getTime() === to.getTime() ? "on" : "from",
      value: shortRange(from, to)
    };
  }
  if (field.type === "text")
    return {
      verb: field.verb ?? "contains",
      value: filter.values[0] ?? "anything"
    };
  if (field.type === "key-value") {
    const pairs = toPairs(filter.values).map((pair) => `${pair.key}=${pair.value}`);
    let value = "anything";
    if (pairs.length === 1) [value] = pairs;
    else if (pairs.length === 2) value = `${pairs[0]} and ${pairs[1]}`;
    else if (pairs.length > 2) value = `${pairs[0]} and ${pairs.length - 1} more`;
    return { verb: field.verb ?? "has", value };
  }
  const labels = filter.values.map(
    (value) =>
      (
        field.options.find((option) => option.value === value) ??
        remembered.find((option) => option.value === value)
      )?.label ?? value
  );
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
  return { verb: "is", value };
};

type Pair = { id: number; key: string; value: string };
const toPairs = (values: readonly string[]) =>
  Array.from({ length: Math.floor(values.length / 2) }, (_, index) => ({
    id: index,
    key: values[index * 2],
    value: values[index * 2 + 1]
  }));

const KeyValuePairs = ({
  field,
  values,
  onChange,
  onDone
}: {
  field: Extract<FilterBarField, { type: "key-value" }>;
  values: readonly string[];
  onChange: (values: string[]) => void;
  onDone: () => void;
}) => {
  const nextId = React.useRef(values.length);
  const fromValues = (source: readonly string[]) => {
    const applied = toPairs(source).map((pair) => ({
      ...pair,
      id: nextId.current++
    }));
    return applied.length ? applied : [{ id: nextId.current++, key: "", value: "" }];
  };
  const [pairs, setPairs] = React.useState<Pair[]>(() => fromValues(values));
  const signature = values.join("\u0000");
  const [synced, setSynced] = React.useState(signature);
  if (signature !== synced) {
    setSynced(signature);
    setPairs(fromValues(values));
  }
  const focusId = React.useRef<number | null>(null);
  const change = (next: Pair[]) => {
    const emitted = next
      .filter((pair) => pair.key.trim() && pair.value.trim())
      .flatMap((pair) => [pair.key.trim(), pair.value.trim()]);
    setPairs(next);
    setSynced(emitted.join("\u0000"));
    onChange(emitted);
  };
  const edit = (id: number, patch: Partial<Pair>) =>
    change(pairs.map((pair) => (pair.id === id ? { ...pair, ...patch } : pair)));
  const full = field.max !== undefined && pairs.length >= field.max;

  return (
    <div className={styles.pairs}>
      {pairs.map((pair, index) => {
        const enter = (event: React.KeyboardEvent) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) onDone();
        };
        return (
          <div key={pair.id} className={styles.pair}>
            <Input
              ref={(node) => {
                if (node && focusId.current === pair.id) {
                  focusId.current = null;
                  node.focus();
                }
              }}
              aria-label={`${field.label} key ${index + 1}`}
              placeholder={field.keyPlaceholder ?? "Key"}
              value={pair.key}
              onChange={(event) => edit(pair.id, { key: event.target.value })}
              onKeyDown={enter}
            />
            <Input
              aria-label={`${field.label} value ${index + 1}`}
              placeholder={field.valuePlaceholder ?? "Value"}
              value={pair.value}
              onChange={(event) => edit(pair.id, { value: event.target.value })}
              onKeyDown={enter}
            />
            <Button
              variant="ghost"
              icon="x"
              iconOnly
              disabledReason={
                pairs.length === 1 && !pair.key && !pair.value ? "Nothing to remove yet" : undefined
              }
              onClick={() => {
                const rest = pairs.filter((entry) => entry.id !== pair.id);
                const next = rest.length ? rest : [{ id: nextId.current++, key: "", value: "" }];
                focusId.current = (next[index] ?? next[index - 1]).id;
                change(next);
              }}
            >{`Remove pair ${index + 1}`}</Button>
          </div>
        );
      })}
      <Button
        variant="ghost"
        icon="plus"
        disabledReason={full ? `Up to ${field.max} pairs` : undefined}
        onClick={() => {
          const id = nextId.current++;
          focusId.current = id;
          setPairs([...pairs, { id, key: "", value: "" }]);
        }}
      >
        Add pair
      </Button>
    </div>
  );
};

type Draft = { filter: FilterBarFilter; index: number };
const withDraft = (list: readonly FilterBarFilter[], draft: Draft | null) => {
  if (!draft) return list;
  if (list.some((filter) => filter.field === draft.filter.field))
    return list.map((filter) => (filter.field === draft.filter.field ? draft.filter : filter));
  const next = [...list];
  next.splice(Math.min(draft.index, next.length), 0, draft.filter);
  return next;
};

const sameFilter = (field: FilterBarField | undefined, a: FilterBarFilter, b: FilterBarFilter) => {
  if (a.field !== b.field || (a.operator ?? "") !== (b.operator ?? "")) return false;
  const order = (values: readonly string[]) =>
    field?.type === "multi-select" ? [...values].sort() : values;
  return order(a.values).join("\u0000") === order(b.values).join("\u0000");
};

type Row = {
  id: number;
  field: string | null;
  operator?: "before" | "after";
  values: string[];
};
type Editing = { rows: Row[]; focus: number | null; from: string };
const rowFilters = (rows: readonly Row[]): FilterBarFilter[] =>
  rows.flatMap((row) =>
    row.field && row.values.length
      ? [{ field: row.field, operator: row.operator, values: row.values }]
      : []
  );

const EditorRow = ({
  row,
  fields,
  taken,
  options,
  warning,
  onPick,
  onChange,
  onRemove,
  onApply
}: {
  row: Row;
  fields: readonly FilterBarField[];
  taken: readonly string[];
  options: (field: FilterBarChoiceField) => readonly FilterBarOption[];
  warning?: string;
  onPick: (field: FilterBarChoiceField, values: string[]) => void;
  onChange: (patch: Partial<Row>) => void;
  onRemove: () => void;
  onApply: () => void;
}) => {
  const field = fields.find((entry) => entry.key === row.field);
  const set = (values: string[]) => onChange({ values });
  let control: React.ReactNode = (
    <Input
      aria-label="Value"
      placeholder="Choose a field first"
      disabledReason="Choose a field first"
    />
  );
  if (field?.type === "select" || field?.type === "multi-select") {
    const shared = {
      label: field.label,
      options: options(field),
      searchable: field.searchable,
      onSearch: field.onSearch,
      loading: field.loading
    };
    control =
      field.type === "select" ? (
        <MultiSelect
          {...shared}
          multiple={false}
          value={row.values[0] ?? null}
          onChange={(next) => {
            onPick(field, next ? [next] : []);
            set(next ? [next] : []);
          }}
        />
      ) : (
        <MultiSelect
          {...shared}
          value={row.values}
          onChange={(next) => {
            onPick(field, next);
            set(next);
          }}
        />
      );
  } else if (field?.type === "date")
    control = (
      <div className={styles.editorDate}>
        <ToggleGroup
          type="single"
          aria-label={`${field.label} comparison`}
          value={row.operator ?? "before"}
          onValueChange={(next) => {
            if (next === "before" || next === "after") onChange({ operator: next });
          }}
        >
          <ToggleGroupItem value="before">Before</ToggleGroupItem>
          <ToggleGroupItem value="after">After</ToggleGroupItem>
        </ToggleGroup>
        <DatePicker
          aria-label={field.label}
          defaultMonth={field.defaultMonth}
          value={parseDate(row.values[0])}
          onValueChange={(date) => set(date ? [isoDate(date)] : [])}
        />
      </div>
    );
  else if (field?.type === "date-range") {
    const from = parseDate(row.values[0]);
    const to = parseDate(row.values[1]);
    control = (
      <DateRangePicker
        aria-label={field.label}
        value={from && to ? { from, to } : undefined}
        onValueChange={(next) =>
          set(next?.from && next.to ? [isoDate(next.from), isoDate(next.to)] : [])
        }
        presets={field.presets}
        numberOfMonths={field.numberOfMonths}
        defaultMonth={field.defaultMonth}
      />
    );
  } else if (field?.type === "text")
    control = (
      <Input
        aria-label={field.label}
        placeholder={field.placeholder}
        value={row.values[0] ?? ""}
        onChange={(event) => set(event.target.value ? [event.target.value] : [])}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) onApply();
        }}
      />
    );
  else if (field?.type === "key-value")
    control = <KeyValuePairs field={field} values={row.values} onChange={set} onDone={onApply} />;

  return (
    <li className={styles.editorRow} data-editor-row={row.id}>
      <div className={styles.editorField}>
        <Select
          aria-label="Field"
          placeholder="Field"
          options={fields
            .filter((entry) => entry.key === row.field || !taken.includes(entry.key))
            .map((entry) => ({ value: entry.key, label: entry.label }))}
          value={row.field ?? ""}
          onValueChange={(next) => {
            const picked = fields.find((entry) => entry.key === next);
            onChange({
              field: next,
              operator: picked?.type === "date" ? "before" : undefined,
              values: []
            });
          }}
        />
      </div>
      <div className={styles.editorValue} data-slot="filter-editor-value">
        {control}
      </div>
      <Button variant="ghost" icon="x" iconOnly onClick={onRemove}>
        {field ? `Remove ${field.label} filter` : "Remove filter"}
      </Button>
      {warning && (
        <p className={styles.editorWarning}>
          <Icon name="alert" className="cipher-lead-line" />
          {warning}
        </p>
      )}
    </li>
  );
};

export const FilterBar = ({
  label,
  fields = [],
  value: valueProp,
  onChange,
  search,
  searchValue,
  onSearchChange,
  pending = false,
  searchLabel = "Search",
  searchPlaceholder,
  slashShortcut = true,
  width,
  actions,
  view,
  editor = "chips",
  baseline,
  onRevert,
  saveAction,
  query,
  onDraftChange,
  warnings
}: FilterBarProps) => {
  const [uncontrolled, setUncontrolled] = React.useState<readonly FilterBarFilter[]>([]);
  const value = valueProp ?? uncontrolled;
  useReportListQuery(searchValue ?? "", value.length);
  const [draft, setDraftState] = React.useState<Draft | null>(null);
  const draftRef = React.useRef(draft);
  const setDraft = (next: Draft | null) => {
    draftRef.current = next;
    setDraftState(next);
  };
  const shown = withDraft(value, draft);
  const [remembered, setRemembered] = React.useState<
    ReadonlyMap<string, readonly FilterBarOption[]>
  >(() => new Map());
  const unseen = fields.flatMap((field) => {
    if ((field.type !== "select" && field.type !== "multi-select") || !field.onSearch) return [];
    const values = shown.find((filter) => filter.field === field.key)?.values ?? [];
    const known = remembered.get(field.key) ?? [];
    const visible = field.options.filter(
      (option) =>
        values.includes(option.value) &&
        !known.some((item) => item.value === option.value && item.label === option.label)
    );
    return visible.length ? [{ key: field.key, visible }] : [];
  });
  const remember = (entries: readonly { key: string; visible: readonly FilterBarOption[] }[]) =>
    setRemembered((current) => {
      const next = new Map(current);
      for (const { key, visible } of entries)
        next.set(key, [
          ...(current.get(key) ?? []).filter(
            (item) => !visible.some((option) => option.value === item.value)
          ),
          ...visible
        ]);
      return next;
    });
  if (unseen.length) remember(unseen);
  const choose = (field: FilterBarChoiceField, values: string[]) => {
    if (field.onSearch)
      remember([
        {
          key: field.key,
          visible: field.options.filter((option) => values.includes(option.value))
        }
      ]);
    update(field.key, { values });
  };
  const [open, setOpen] = React.useState<string | null>(null);
  const [focusTarget, setFocusTarget] = React.useState<string | null>(null);
  const picked = React.useRef<string | null>(null);
  const addButton = React.useRef<HTMLButtonElement>(null);
  const bandAdd = React.useRef<HTMLButtonElement>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const nextRow = React.useRef(0);
  const [editing, setEditingState] = React.useState<Editing | null>(null);
  const editingRef = React.useRef(editing);
  const setEditing = (next: Editing | null) => {
    editingRef.current = next;
    setEditingState(next);
    onDraftChange?.(next && rowFilters(next.rows));
  };
  const refocus = React.useRef<number | "add" | null>(null);
  const editorRows = React.useRef<HTMLUListElement>(null);
  const editorAdd = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    const target = refocus.current;
    if (target === null) return;
    refocus.current = null;
    (target === "add"
      ? editorAdd.current
      : editorRows.current?.querySelector<HTMLElement>(`[data-editor-row="${target}"] button`)
    )?.focus();
  }, [editing]);
  const triggers = React.useRef(new Map<string, HTMLButtonElement>());

  React.useEffect(() => {
    if (!focusTarget) return;
    (focusTarget === "add"
      ? (bandAdd.current ?? addButton.current)
      : triggers.current.get(focusTarget)
    )?.focus();
    setFocusTarget(null);
  }, [focusTarget]);

  const latest = React.useRef(value);
  React.useLayoutEffect(() => {
    latest.current = value;
  }, [value]);
  const commit = (next: FilterBarFilter[]) => {
    latest.current = next;
    if (valueProp === undefined) setUncontrolled(next);
    onChange?.(next);
  };
  const update = (key: string, patch: Partial<FilterBarFilter>) => {
    const current = latest.current;
    const pending = draftRef.current?.filter.field === key ? draftRef.current : null;
    const index = current.findIndex((filter) => filter.field === key);
    const base = index >= 0 ? current[index] : pending?.filter;
    if (!base) return;
    const next = { ...base, ...patch };
    const at = index >= 0 ? index : (pending?.index ?? current.length);
    if (pending || !next.values.length) setDraft({ filter: next, index: at });
    if (next.values.length)
      commit(
        index >= 0
          ? current.map((filter) => (filter.field === key ? next : filter))
          : [...current.slice(0, at), next, ...current.slice(at)]
      );
    else if (index >= 0) commit(current.filter((filter) => filter.field !== key));
  };
  const remove = (key: string) => {
    const before = withDraft(latest.current, draftRef.current);
    const index = before.findIndex((filter) => filter.field === key);
    const next = before.filter((filter) => filter.field !== key);
    if (draftRef.current?.filter.field === key) setDraft(null);
    setOpen((current) => (current === key ? null : current));
    if (latest.current.some((filter) => filter.field === key))
      commit(latest.current.filter((filter) => filter.field !== key));
    setFocusTarget((next[index] ?? next[index - 1])?.field ?? "add");
  };
  const add = (field: FilterBarField) => {
    picked.current = field.key;
    setDraft({
      filter: {
        field: field.key,
        operator: field.type === "date" ? "before" : undefined,
        values: []
      },
      index: latest.current.length
    });
  };
  const changeOpen = (key: string, next: boolean) => {
    setOpen(next ? key : null);
    if (next) return;
    const applied = latest.current.find((filter) => filter.field === key)?.values.length;
    if (!applied) remove(key);
    else if (draftRef.current?.filter.field === key) setDraft(null);
  };
  const blankRow = (): Row => ({
    id: nextRow.current++,
    field: null,
    values: []
  });
  const openEditor = (
    target: HTMLElement,
    from: string,
    focusField: string | null,
    addRow: boolean
  ) => {
    opener.current = target;
    const rows: Row[] = latest.current.map((filter) => ({
      id: nextRow.current++,
      field: filter.field,
      operator: filter.operator,
      values: [...filter.values]
    }));
    if (addRow || !rows.length) rows.push(blankRow());
    const focus = addRow
      ? rows[rows.length - 1].id
      : (rows.find((row) => row.field === focusField)?.id ?? null);
    setEditing({ rows, focus, from });
  };
  const editRow = (id: number, patch: Partial<Row>) => {
    const current = editingRef.current;
    if (!current) return;
    setEditing({
      ...current,
      rows: current.rows.map((row) => (row.id === id ? { ...row, ...patch } : row))
    });
  };
  const apply = () => {
    if (!editing) return;
    commit(rowFilters(editing.rows));
    setEditing(null);
  };
  const choiceOptions = (field: FilterBarChoiceField) => {
    const known = remembered.get(field.key) ?? [];
    return [
      ...field.options,
      ...known.filter((item) => !field.options.some((option) => option.value === item.value))
    ];
  };
  const fieldMenu = (trigger: React.ReactNode) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        onCloseAutoFocus={(event) => {
          if (!picked.current) return;
          event.preventDefault();
          setOpen(picked.current);
          picked.current = null;
        }}
      >
        <DropdownMenuLabel>Filter by</DropdownMenuLabel>
        {fields.map((field) => {
          const applied = shown.some((filter) => filter.field === field.key);
          return (
            <DropdownMenuItem
              key={field.key}
              description={applied ? "Already applied" : undefined}
              disabledReason={applied ? "Edit it from its chip instead" : undefined}
              onSelect={() => add(field)}
            >
              {field.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const fieldOf = (key: string) => fields.find((field) => field.key === key);
  const edited =
    baseline !== undefined &&
    (baseline.length !== value.length ||
      value.some(
        (filter) => !baseline.some((saved) => sameFilter(fieldOf(filter.field), saved, filter))
      ));
  const batched = editor === "batched";
  const filtering = fields.length > 0 && !query;
  const allUsed = shown.length >= fields.length;

  const searchControl =
    search ??
    (onSearchChange || searchValue !== undefined ? (
      <Input
        icon="search"
        aria-label={searchLabel}
        placeholder={searchPlaceholder ?? searchLabel}
        slashShortcut={slashShortcut}
        pending={pending}
        onClear={onSearchChange && (() => onSearchChange(""))}
        clearLabel="Clear search"
        value={searchValue ?? ""}
        onChange={(event) => onSearchChange?.(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && searchValue) {
            event.preventDefault();
            onSearchChange?.("");
          }
        }}
      />
    ) : null);

  const chip = (filter: FilterBarFilter) => {
    const field = fieldOf(filter.field);
    if (!field) return null;
    const text = describeFilter(field, filter, remembered.get(field.key));
    const media =
      field.type === "select" || field.type === "multi-select"
        ? [...field.options, ...(remembered.get(field.key) ?? [])].find(
            (option) => option.value === filter.values[0]
          )?.media
        : undefined;
    const changed =
      baseline !== undefined &&
      filter.values.length > 0 &&
      !baseline.some((saved) => sameFilter(field, saved, filter));
    const content = (
      <>
        <span className={styles.field}>{`${field.label} ${text.verb}`}</span>
        {Boolean(media) && (
          <span data-slot="filter-media" className={cn(styles.media, "cipher-lead-line")}>
            {media}
          </span>
        )}
        <span className={styles.value}>
          <span className={styles.label}>{"first" in text ? text.first : text.value}</span>
          {"more" in text && <span className={styles.more}>{text.more}</span>}
        </span>
      </>
    );
    const warning = warnings?.[field.key] || undefined;
    const name = `${field.label} ${text.verb} ${text.value}${changed ? ", edited" : ""}`;
    const register = (node: HTMLButtonElement | null) => {
      if (node) triggers.current.set(field.key, node);
      else triggers.current.delete(field.key);
    };
    let picker: React.ReactNode;
    if (batched)
      picker = (
        <ChipTrigger
          ref={register}
          variant="outline"
          warning={warning}
          aria-label={name}
          aria-haspopup="dialog"
          aria-expanded={editing?.from === field.key}
          onClick={(event) => openEditor(event.currentTarget, field.key, field.key, false)}
        >
          {content}
        </ChipTrigger>
      );
    else {
      const trigger = (
        <ChipTrigger
          ref={register}
          variant="outline"
          iconRight="chev-down"
          warning={warning}
          aria-label={name}
        >
          {content}
        </ChipTrigger>
      );
      const isOpen = open === field.key;
      const openChange = (next: boolean) => changeOpen(field.key, next);
      if (field.type === "select")
        picker = (
          <MultiSelect
            multiple={false}
            label={field.label}
            options={field.options}
            searchable={field.searchable}
            onSearch={field.onSearch}
            loading={field.loading}
            value={filter.values[0] ?? null}
            onChange={(next) => choose(field, next ? [next] : [])}
            open={isOpen}
            onOpenChange={openChange}
            trigger={trigger}
          />
        );
      else if (field.type === "multi-select")
        picker = (
          <MultiSelect
            label={field.label}
            options={field.options}
            searchable={field.searchable}
            onSearch={field.onSearch}
            loading={field.loading}
            value={filter.values}
            onChange={(next) => choose(field, next)}
            open={isOpen}
            onOpenChange={openChange}
            trigger={trigger}
          />
        );
      else if (field.type === "date-range") {
        const from = parseDate(filter.values[0]);
        const to = parseDate(filter.values[1]);
        picker = (
          <Popover open={isOpen} onOpenChange={openChange}>
            <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            <DateRangePickerContent
              aria-label={`${field.label} filter`}
              value={from && to ? { from, to } : undefined}
              onValueChange={(next) =>
                update(field.key, {
                  values: next?.from && next.to ? [isoDate(next.from), isoDate(next.to)] : []
                })
              }
              onClose={() => openChange(false)}
              defaultMonth={field.defaultMonth}
              presets={field.presets}
              numberOfMonths={field.numberOfMonths}
            />
          </Popover>
        );
      } else
        picker = (
          <Popover open={isOpen} onOpenChange={openChange}>
            <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            <PopoverContent
              align="start"
              data-width={
                field.type === "date" ? "content" : field.type === "key-value" ? "sm" : undefined
              }
              aria-label={`${field.label} filter`}
            >
              {field.type === "date" && (
                <div className={styles.date}>
                  <ToggleGroup
                    type="single"
                    size="sm"
                    aria-label={`${field.label} comparison`}
                    value={filter.operator ?? "before"}
                    onValueChange={(next) => {
                      if (next === "before" || next === "after")
                        update(field.key, { operator: next });
                    }}
                  >
                    <ToggleGroupItem value="before">Before</ToggleGroupItem>
                    <ToggleGroupItem value="after">After</ToggleGroupItem>
                  </ToggleGroup>
                  <Calendar
                    mode="single"
                    aria-label={field.label}
                    defaultMonth={parseDate(filter.values[0]) ?? field.defaultMonth}
                    selected={parseDate(filter.values[0])}
                    onSelect={(date) => update(field.key, { values: date ? [isoDate(date)] : [] })}
                  />
                </div>
              )}
              {field.type === "text" && (
                <Input
                  aria-label={field.label}
                  placeholder={field.placeholder}
                  value={filter.values[0] ?? ""}
                  onChange={(event) =>
                    update(field.key, {
                      values: event.target.value ? [event.target.value] : []
                    })
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") openChange(false);
                  }}
                />
              )}
              {field.type === "key-value" && (
                <KeyValuePairs
                  field={field}
                  values={filter.values}
                  onChange={(values) => update(field.key, { values })}
                  onDone={() => openChange(false)}
                />
              )}
            </PopoverContent>
          </Popover>
        );
    }
    return (
      <li
        key={field.key}
        className={styles.chip}
        data-changed={changed || undefined}
        data-warning={warning ? "" : undefined}
      >
        <ButtonGroup label={`${field.label} filter`}>
          {picker}
          <Button
            variant="outline"
            icon="x"
            iconOnly
            onClick={() => remove(field.key)}
          >{`Remove ${field.label} filter`}</Button>
        </ButtonGroup>
      </li>
    );
  };

  const bandEnd =
    baseline !== undefined
      ? edited && (
          <>
            {onRevert && (
              <Button variant="ghost" onClick={onRevert}>
                Revert
              </Button>
            )}
            {saveAction}
          </>
        )
      : shown.length > 0 &&
        !query && (
          <Button
            variant="ghost"
            onClick={() => {
              setDraft(null);
              setOpen(null);
              commit([]);
              setFocusTarget("add");
            }}
          >
            Clear filters
          </Button>
        );
  const banded = Boolean(query) || shown.length > 0 || edited;

  const bar = (
    <div className={styles.bar} data-slot="filter-bar" role="search" aria-label={label}>
      <div className={styles.top}>
        {view && <div className={styles.view}>{view}</div>}
        {searchControl && (
          <div className={styles.search} data-width={width}>
            {searchControl}
          </div>
        )}
        {filtering &&
          (batched ? (
            <Button
              ref={addButton}
              variant="outline"
              icon="funnel"
              iconOnly
              aria-haspopup="dialog"
              aria-expanded={editing?.from === "row"}
              onClick={(event) => openEditor(event.currentTarget, "row", null, false)}
            >
              Filters
            </Button>
          ) : (
            fieldMenu(
              <Button ref={addButton} variant="outline" icon="funnel" iconOnly>
                Add filter
              </Button>
            )
          ))}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {banded && (
        <div className={styles.band} data-slot="filter-band">
          <div className={styles.bandInner}>
            {query ? (
              <div className={styles.query}>{query}</div>
            ) : (
              <div className={styles.bandMain}>
                {shown.length > 0 && (
                  <ul className={styles.chips} aria-label="Applied filters">
                    {shown.map(chip)}
                  </ul>
                )}
                {filtering &&
                  (batched ? (
                    <Button
                      ref={bandAdd}
                      variant="ghost"
                      icon="plus"
                      iconOnly
                      disabledReason={allUsed ? "No more filters to add" : undefined}
                      className={styles.bandAdd}
                      aria-haspopup="dialog"
                      aria-expanded={editing?.from === "band"}
                      onClick={(event) => openEditor(event.currentTarget, "band", null, true)}
                    >
                      Add another filter
                    </Button>
                  ) : (
                    fieldMenu(
                      <Button
                        ref={bandAdd}
                        variant="ghost"
                        icon="plus"
                        iconOnly
                        disabledReason={allUsed ? "No more filters to add" : undefined}
                        className={styles.bandAdd}
                      >
                        Add another filter
                      </Button>
                    )
                  ))}
              </div>
            )}
            {bandEnd && <div className={styles.bandEnd}>{bandEnd}</div>}
          </div>
        </div>
      )}
    </div>
  );
  if (!batched) return bar;

  const taken = editing?.rows.flatMap((row) => (row.field ? [row.field] : [])) ?? [];
  return (
    <Popover open={editing !== null} onOpenChange={(next) => !next && setEditing(null)}>
      <PopoverAnchor asChild>{bar}</PopoverAnchor>
      <PopoverContent
        align="start"
        data-width="md"
        aria-label={`Edit ${label.toLowerCase()}`}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const panel = event.currentTarget as HTMLElement;
          const row = panel.querySelector(`[data-editor-row="${editing?.focus}"]`);
          const target =
            row?.querySelector<HTMLElement>(
              '[data-slot="filter-editor-value"] :is(button, input):not(:disabled, [aria-disabled="true"])'
            ) ??
            row?.querySelector<HTMLElement>("button") ??
            panel.querySelector<HTMLElement>("button");
          (target ?? panel).focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const back = opener.current?.isConnected ? opener.current : addButton.current;
          back?.focus();
        }}
      >
        {editing && (
          <div className={styles.editor}>
            <ul ref={editorRows} className={styles.editorRows} aria-label="Filters">
              {editing.rows.map((row) => (
                <EditorRow
                  key={row.id}
                  row={row}
                  fields={fields}
                  taken={taken}
                  options={choiceOptions}
                  warning={(row.field && warnings?.[row.field]) || undefined}
                  onPick={(field, values) => {
                    if (field.onSearch)
                      remember([
                        {
                          key: field.key,
                          visible: field.options.filter((option) => values.includes(option.value))
                        }
                      ]);
                  }}
                  onChange={(patch) => editRow(row.id, patch)}
                  onRemove={() => {
                    const index = editing.rows.indexOf(row);
                    const rows = editing.rows.filter((entry) => entry.id !== row.id);
                    refocus.current = (rows[index] ?? rows[index - 1])?.id ?? "add";
                    setEditing({ ...editing, rows });
                  }}
                  onApply={apply}
                />
              ))}
            </ul>
            <PopoverFooter className={styles.editorFooter}>
              <Button
                ref={editorAdd}
                variant="ghost"
                icon="plus"
                disabledReason={
                  taken.length >= fields.length ? "No more filters to add" : undefined
                }
                onClick={() => {
                  const row = blankRow();
                  refocus.current = row.id;
                  setEditing({ ...editing, rows: [...editing.rows, row], focus: row.id });
                }}
              >
                Add filter
              </Button>
              <Button onClick={apply}>Apply</Button>
            </PopoverFooter>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
