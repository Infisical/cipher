import * as React from "react";

import { useDiscardChangesGuard } from "../hooks/use-discard-changes-guard";
import { useDescendantFlags } from "../lib/descendant-flags";
import { useFieldControlAttributes, useFieldEdit } from "../lib/field-context";
import { ListHighlight } from "../lib/list-highlight";
import { type OptionCreateHandler, useOptionCreation } from "../lib/use-option-creation";
import { cn, titleIfClamped } from "../lib/utils";
import { DiscardChangesAlertDialog } from "./alert-dialog";
import { Button } from "./button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from "./command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "./dialog";
import { Icon, type IconSource } from "./icon";
import { type FieldWidth, fieldBoxFlags, fieldBoxWatch } from "./input";
import { MultiSelect, MultiSelectFooterAction } from "./multi-select";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Spinner } from "./spinner";
import { Highlight } from "./text";
import { LabelTip, Tooltip, useReason } from "./tooltip";

import controlStyles from "./controls.module.css";
import menu from "./menu.module.css";
import styles from "./picker.module.css";

export type ComboboxOption = {
  value: string;
  label: string;
  /** A glyph at the row's start, also shown in the trigger while this option is selected. Single selection only. */
  icon?: IconSource;
  /** A logo or image at the row's start, sized like an icon, also shown in the trigger or chip while this option is selected. It never shrinks; the label truncates first. Ignored when icon is set. */
  media?: React.ReactNode;
  /** A muted line under the label. Search matches it as well as the label. */
  description?: string;
  meta?: string;
  /** A Badge after the label, in the row and, for single selection, in the trigger while this option is selected. */
  badge?: React.ReactNode;
  /** Options that share a group sit under its heading, in the order each group first appears. Search matches the heading too. */
  group?: string;
  /** Extra words search matches but never shows, such as a product's other names or an ID. */
  keywords?: readonly string[];
  disabled?: boolean;
  /** Disables the option and says why: the reason shows in a tooltip on hover, keyboard focus and tap, and is the option's accessible description. With multiple the option stays reachable with the arrow keys; single selection skips it, as it does any disabled option. Options sharing a reason read best under one group named for it. */
  disabledReason?: string;
};
export type ComboboxCreationFormProps = {
  /** Always empty: the dialog opens blank rather than copying the search text into a field. */
  query: string;
  /** Give the form element this id; the dialog's submit button targets it. */
  formId: string;
  /** Select the created option and close the dialog. Ignored once the dialog was dismissed. */
  complete: (option: ComboboxOption) => void;
  /** Close the dialog, asking first when the form reported unsaved changes. */
  dismiss: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onPendingChange: (pending: boolean) => void;
  /** Relabel the submit button while this form is open; undefined goes back to submitLabel. */
  onSubmitLabelChange: (label: string | undefined) => void;
};
export type ComboboxCreation =
  | {
      mode: "inline";
      onCreate: OptionCreateHandler;
      /** Keeps the Create row visible but disabled, with this reason beside it. */
      disabledReason?: string;
    }
  | {
      mode: "dialog";
      /** The row label, for example Create connection. */
      label: string;
      title: string;
      description?: string;
      submitLabel?: string;
      renderForm: (props: ComboboxCreationFormProps) => React.ReactNode;
      /** Keeps the Create row visible but disabled, with this reason beside it. */
      disabledReason?: string;
      discardTitle?: string;
      discardDescription?: string;
    }
  | {
      /** Shows the Create row and hands over to your own flow, such as a MultiStep dialog. */
      mode: "action";
      label: string;
      /** query is the trimmed search text; complete selects the created option. */
      onSelect: (props: { query: string; complete: (option: ComboboxOption) => void }) => void;
      disabledReason?: string;
    };
/** cmdk drops onPointerMove and onClick on a disabled item, so a reason tooltip's handlers listen in the capture phase. */
function ReasonCommandItem({
  onPointerMove,
  onClick,
  ...props
}: React.ComponentProps<typeof CommandItem>) {
  return <CommandItem {...props} onPointerMoveCapture={onPointerMove} onClickCapture={onClick} />;
}

type SharedComboboxProps = {
  options: readonly ComboboxOption[];
  placeholder?: string;
  label: string;
  id?: string;
  "aria-describedby"?: string;
  /** Shown when there are no options at all. Defaults to "No options found". */
  emptyText?: string;
  /** Pinned under the list, such as a note that results are capped or a link to manage the options. A string renders as a muted caption. It stays out of arrow-key navigation, so its controls are reached with Tab. */
  footer?: React.ReactNode;
  /** Shown when options exist but the search matches none. With onSearch, any query that returns nothing. Defaults to "No options found". */
  noMatchText?: string;
  /** The search field's placeholder. Defaults to "Search options". */
  searchPlaceholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  mono?: boolean;
  defaultOpen?: boolean;
  closeOnFocusOutside?: boolean;
  onCreate?: OptionCreateHandler;
  /** The inline Create row's text for the trimmed search, for example (query) => `Create category "${query}"`. */
  createLabel?: (query: string) => string;
  /** While options are loading: a spinner in the search field, and Searching… in place of the empty text. Selected chips stay visible and removable. */
  loading?: boolean;
  /** Shows a clear X in place of the chevron while the value holds something the person can remove. Locked (disabled) options stay selected. */
  clearable?: boolean;
  /** The clear X's accessible name, for example Remove usage cap. Defaults to Clear selection, or Clear all selections with multiple. */
  clearLabel?: string;
  /** A fixed token width that doesn't shrink. Unset fills the row. */
  width?: FieldWidth;
  align?: "start" | "center" | "end";
  className?: string;
};
export type ComboboxProps = SharedComboboxProps &
  (
    | {
        multiple?: false;
        value?: string;
        defaultValue?: string;
        onChange?: (value: string) => void;
        onValueChange?: (value: string) => void;
        onSearch?: (query: string) => void;
        creation?: ComboboxCreation;
        /** The stored label for a value that isn't in options, such as a saved choice whose option hasn't loaded or is no longer listed. Without it, the trigger shows Loading… while loading and Unavailable after, never the raw value. */
        selectedLabel?: string;
        /** A glyph at the trigger's start, such as the kind of value it picks. The selected option's own icon or media takes its place. */
        icon?: IconSource;
        /** Blocks choosing and says why: the trigger looks disabled but stays focusable, shows the reason in a tooltip on hover and focus, and exposes it as the accessible description. */
        disabledReason?: string;
        /** For fields that take a typed value as well as the options: closing the menu without a choice, by clicking away or Tab, commits the trimmed search text as the value, or the option whose label it matches (nothing when that option is disabled). Escape discards it. */
        commitQueryOnClose?: boolean;
      }
    | {
        multiple: true;
        value?: string[];
        defaultValue?: string[];
        onChange?: (value: string[]) => void;
        onValueChange?: (value: string[]) => void;
        /** Searches on the server: called with each query (and with "" when the menu closes), while options holds the results as they arrive. Chips keep the labels of options seen earlier, so include the initially selected options in options on first render. */
        onSearch?: (query: string) => void;
        /** Only the action mode: a Create row pinned under the list, visible before anything is typed. */
        creation?: Extract<ComboboxCreation, { mode: "action" }>;
        /** Stored labels by value, for selected values that aren't in options. A chip without one shows Loading… while loading and Unavailable after, never the raw value. */
        selectedLabels?: Readonly<Record<string, string>>;
      }
  );
export function Combobox({
  ref,
  ...props
}: ComboboxProps & { ref?: React.Ref<HTMLButtonElement> }) {
  const {
    options,
    placeholder = "Select an option",
    label,
    emptyText = "No options found",
    footer,
    noMatchText = "No options found",
    searchPlaceholder = "Search options",
    disabled,
    invalid,
    mono,
    onCreate,
    width,
    align = "start",
    className
  } = props;
  const { onSearch } = props;
  const loading = Boolean(props.loading);
  const creationConfig = props.multiple ? undefined : props.creation;
  const dialogCreation = creationConfig?.mode === "dialog" ? creationConfig : undefined;
  const rowCreation = creationConfig?.mode === "inline" ? undefined : creationConfig;
  const inlineCreate = creationConfig?.mode === "inline" ? creationConfig.onCreate : onCreate;
  const creationBlocked = creationConfig?.disabledReason || undefined;
  const field = useFieldControlAttributes(props);
  const triggerIcon = props.multiple ? undefined : props.icon;
  const reason = (!props.multiple && !disabled && props.disabledReason) || undefined;
  const reasonTooltip = useReason(reason);
  const blocked = Boolean(disabled || reason);
  const fieldEdit = useFieldEdit();
  const [internal, setInternal] = React.useState<string | string[]>(
    props.defaultValue ?? (props.multiple ? [] : "")
  );
  const current = props.value === undefined ? internal : props.value;
  const selected = Array.isArray(current) ? current : current ? [current] : [];
  const apply = (next: string[]) => {
    fieldEdit();
    if (props.multiple) {
      if (props.value === undefined) setInternal(next);
      props.onChange?.(next);
      props.onValueChange?.(next);
    } else {
      const value = next[0] ?? "";
      if (props.value === undefined) setInternal(value);
      props.onChange?.(value);
      props.onValueChange?.(value);
    }
  };
  const [open, setOpen] = React.useState(props.defaultOpen ?? false);
  const closeOnFocusOutside = props.closeOnFocusOutside ?? !props.defaultOpen;
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const fieldBoxRef = useDescendantFlags(fieldBoxFlags, fieldBoxWatch, fieldRef);
  const refocus = React.useRef<string | null | undefined>(undefined);
  React.useLayoutEffect(() => {
    if (refocus.current === undefined) return;
    const target = refocus.current;
    refocus.current = undefined;
    const chip = Array.from(
      fieldRef.current?.querySelectorAll<HTMLButtonElement>("[data-slot=combobox-chip-remove]") ??
        []
    ).find((button) => button.dataset.value === target);
    (
      chip ?? fieldRef.current?.querySelector<HTMLButtonElement>("[data-slot=multi-select]")
    )?.focus();
  });
  const [seen, setSeen] = React.useState<readonly ComboboxOption[]>([]);
  const visibleSelected = options.filter((option) => selected.includes(option.value));
  if (props.multiple && onSearch && visibleSelected.some((option) => !seen.includes(option)))
    setSeen((known) => [
      ...known.filter((item) => !visibleSelected.some((option) => option.value === item.value)),
      ...visibleSelected
    ]);
  const findSelected = (value: string) =>
    options.find((option) => option.value === value) ??
    (onSearch ? seen.find((option) => option.value === value) : undefined);
  const lockReason = (value: string) => {
    const option = findSelected(value);
    return option?.disabledReason || (option?.disabled ? "This one can't be removed" : undefined);
  };
  const isLocked = (value: string) => Boolean(disabled || lockReason(value));
  const remove = (value: string) => {
    if (isLocked(value)) return;
    const index = selected.indexOf(value);
    refocus.current =
      selected.slice(index + 1).find((item) => !isLocked(item)) ??
      selected
        .slice(0, index)
        .reverse()
        .find((item) => !isLocked(item)) ??
      null;
    apply(selected.filter((item) => item !== value));
  };
  const contentId = React.useId();
  const [query, setQuery] = React.useState("");
  const creation = useOptionCreation(inlineCreate, () => changeOpen(false));
  const { creating, error } = creation;
  const changeQuery = (next: string) => {
    creation.cancel();
    setQuery(next);
    onSearch?.(next);
  };
  const changeOpen = (next: boolean) => {
    creation.cancel();
    setOpen(next);
    if (next || !query) return;
    setQuery("");
    onSearch?.("");
  };
  const [picked, setPicked] = React.useState<ComboboxOption>();
  const closingRef = React.useRef<"escape" | "tab">(undefined);
  const commitQuery = () => {
    const text = query.trim();
    if (props.multiple || !props.commitQueryOnClose || blocked || !text) return;
    const matches = options.filter((item) => item.label.toLowerCase() === text.toLowerCase());
    const match = matches.find((item) => !item.disabled && !item.disabledReason);
    if (matches.length && !match) return;
    const option = match ?? { value: text, label: text };
    if (option.value === selected[0]) {
      if (!triggerLabel) setPicked(option);
      return;
    }
    setPicked(option);
    apply([option.value]);
  };
  const selectedOption =
    options.find((option) => option.value === selected[0]) ??
    (picked?.value === selected[0] ? picked : undefined);
  const valueText = React.useRef<HTMLSpanElement>(null);
  const selectedLabel = selectedOption?.label;
  const triggerLabel =
    selectedLabel ?? (selected[0] && !props.multiple ? props.selectedLabel : undefined);
  React.useLayoutEffect(() => {
    if (valueText.current) titleIfClamped(valueText.current);
  }, [selectedLabel]);
  const filtered = onSearch
    ? options
    : options.filter((option) =>
        [option.label, option.description, option.meta, option.group, ...(option.keywords ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase())
      );
  const groups = [...new Set(filtered.map((option) => option.group ?? ""))];
  const canCreate =
    inlineCreate &&
    query.trim() &&
    !options.some((option) => option.label.toLowerCase() === query.trim().toLowerCase());
  const emptyCreate =
    !loading && !options.length && (!onSearch || !query.trim()) ? dialogCreation : undefined;
  const emptyCreateRef = React.useRef<HTMLButtonElement>(null);
  const emptyMessage = options.length || (onSearch && query.trim()) ? noMatchText : emptyText;
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const formId = React.useId();
  const sessionRef = React.useRef(0);
  const [session, setSession] = React.useState<{ id: number; open: boolean }>();
  const [formDirty, setFormDirty] = React.useState(false);
  const [formPending, setFormPending] = React.useState(false);
  const [formSubmitLabel, setFormSubmitLabel] = React.useState<string>();
  const closeDialog = () => {
    sessionRef.current += 1;
    setSession((current) => current && { ...current, open: false });
    setFormDirty(false);
    setFormPending(false);
  };
  const guard = useDiscardChangesGuard({ isDirty: formDirty, onDiscard: closeDialog });
  const openDialog = () => {
    sessionRef.current += 1;
    setSession({ id: sessionRef.current, open: true });
    setFormDirty(false);
    setFormPending(false);
    setFormSubmitLabel(undefined);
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
  const complete = (id: number, option: ComboboxOption) => {
    if (id !== sessionRef.current || blockedRef.current) return;
    setPicked(option);
    apply([option.value]);
    closeDialog();
  };
  const latestApply = React.useRef(apply);
  React.useLayoutEffect(() => {
    latestApply.current = apply;
  });
  const canClear =
    Boolean(props.clearable) && !reason && selected.some((value) => !isLocked(value));
  if (props.multiple)
    return (
      <div
        ref={fieldBoxRef}
        data-width={width}
        className={cn(controlStyles.field, styles.multiCombobox, styles.comboboxField)}
        data-size="sm"
        data-field-box=""
        data-clear={canClear || undefined}
      >
        {selected.map((value) => {
          const chipOption = findSelected(value);
          const storedLabel =
            chipOption?.label ??
            (props.selectedLabels && Object.hasOwn(props.selectedLabels, value)
              ? props.selectedLabels[value]
              : undefined);
          const chipLabel = storedLabel ?? (loading ? "Loading…" : "Unavailable");
          return (
            <span key={value} className={styles.chip} data-locked={isLocked(value) || undefined}>
              {Boolean(chipOption?.media) && !chipOption?.icon && (
                <span data-slot="option-media" className={styles.optionMedia}>
                  {chipOption?.media}
                </span>
              )}
              <span title={chipLabel} data-placeholder={storedLabel ? undefined : ""}>
                {chipLabel}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${chipLabel}`}
                data-slot="combobox-chip-remove"
                data-value={value}
                disabled={disabled}
                disabledReason={disabled ? undefined : lockReason(value)}
                onClick={() => remove(value)}
                onKeyDown={(event) => {
                  if (event.key !== "Backspace" && event.key !== "Delete") return;
                  event.preventDefault();
                  remove(value);
                }}
              >
                <Icon name="x" size={12} />
              </Button>
            </span>
          );
        })}
        <MultiSelect
          ref={ref}
          id={props.id}
          aria-describedby={props["aria-describedby"]}
          options={options}
          value={selected}
          onChange={apply}
          label={label}
          placeholder={placeholder}
          disabled={disabled}
          invalid={invalid}
          searchable
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          footer={footer}
          noMatchText={noMatchText}
          quickActions={false}
          anchorRef={fieldRef}
          open={open}
          onOpenChange={setOpen}
          closeOnFocusOutside={closeOnFocusOutside}
          align={align}
          renderValue={selected.length ? () => null : undefined}
          onSearch={onSearch}
          onCreate={onCreate}
          createAction={props.creation}
          createLabel={props.createLabel}
          loading={loading}
          className={className}
          onEmptyBackspace={() => {
            const last = selected[selected.length - 1];
            if (last && !isLocked(last)) apply(selected.slice(0, -1));
          }}
        />
        {canClear && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={props.clearLabel ?? "Clear all selections"}
            data-slot="combobox-clear"
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              refocus.current = open ? undefined : null;
              apply(selected.filter(isLocked));
            }}
          >
            <Icon name="x" />
          </Button>
        )}
      </div>
    );
  const trigger = (
    <PopoverTrigger asChild>
      <button
        ref={(node) => {
          triggerRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
          return undefined;
        }}
        {...field}
        type="button"
        role="combobox"
        data-size="sm"
        data-width={width}
        data-placeholder={selected.length ? undefined : ""}
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? contentId : undefined}
        aria-invalid={invalid || field["aria-invalid"] || undefined}
        aria-disabled={reason ? true : undefined}
        aria-describedby={reasonTooltip.describedBy(field["aria-describedby"])}
        disabled={disabled}
        onKeyDown={(event) => {
          if (reason || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
          event.preventDefault();
          changeOpen(true);
        }}
        className={cn(controlStyles.field, controlStyles.trigger, mono && styles.mono, className)}
      >
        {(selectedOption?.icon || (triggerIcon && !selectedOption?.media)) && (
          <span className={controlStyles.leading} data-slot="combobox-icon">
            <Icon icon={selectedOption?.icon ?? triggerIcon} />
          </span>
        )}
        {Boolean(selectedOption?.media) && !selectedOption?.icon && (
          <span className={cn(controlStyles.leading, styles.optionMedia)} data-slot="option-media">
            {selectedOption?.media}
          </span>
        )}
        {selectedOption?.badge === undefined ? (
          <span
            data-slot="combobox-value"
            data-placeholder={selected[0] && !triggerLabel ? "" : undefined}
            onPointerEnter={(event) => titleIfClamped(event.currentTarget)}
          >
            {triggerLabel ??
              (selected[0] ? (loading ? "Loading…" : "Unavailable") : placeholder)}
          </span>
        ) : (
          <span className={controlStyles.triggerValue}>
            <span
              ref={valueText}
              data-slot="option-text"
              onPointerEnter={(event) => titleIfClamped(event.currentTarget)}
            >
              {selectedOption.label}
            </span>
            {selectedOption.badge}
          </span>
        )}
        <Icon name="chev-down" className={controlStyles.chevron} data-chevron="" />
        {reasonTooltip.description}
      </button>
    </PopoverTrigger>
  );
  const control = props.clearable ? (
    <div
      data-slot="combobox-control"
      data-width={width}
      data-clear={canClear || undefined}
      className={styles.comboboxControl}
    >
      {reasonTooltip.wrap(trigger)}
      {canClear && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={props.clearLabel ?? "Clear selection"}
          data-slot="combobox-clear"
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => {
            apply([]);
            if (!open) triggerRef.current?.focus();
          }}
        >
          <Icon name="x" />
        </Button>
      )}
    </div>
  ) : (
    reasonTooltip.wrap(trigger)
  );
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next && blocked) return;
        if (!next && !closingRef.current) commitQuery();
        changeOpen(next);
      }}
    >
      {control}
      <PopoverContent
        id={contentId}
        align={align}
        surface="menu"
        className={styles.panelColumn}
        onEscapeKeyDown={() => {
          closingRef.current = "escape";
          queueMicrotask(() => {
            if (closingRef.current === "escape") closingRef.current = undefined;
          });
        }}
        onCloseAutoFocus={(event) => {
          if (closingRef.current === "tab") event.preventDefault();
          closingRef.current = undefined;
        }}
        onFocusOutside={(event) => {
          if (!closeOnFocusOutside) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          const clear =
            event.target instanceof Element && event.target.closest('[data-slot="combobox-clear"]');
          if (clear && (!clear.isConnected || triggerRef.current?.parentElement?.contains(clear)))
            event.preventDefault();
        }}
      >
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={changeQuery}
            placeholder={searchPlaceholder}
            aria-label={`Search ${label}`}
            onKeyDown={(event) => {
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
            }}
            trailing={loading ? <Spinner /> : undefined}
          />
          {!emptyCreate && (
            <CommandList aria-busy={loading || undefined}>
              {!onSearch && !rowCreation && <CommandEmpty>{emptyMessage}</CommandEmpty>}
              {(onSearch || rowCreation) && !filtered.length && (loading || !canCreate) && (
                <p role="status" data-slot="combobox-status" className={menu.empty}>
                  {loading ? "Searching…" : emptyMessage}
                </p>
              )}
              {groups.map((group) => (
                <CommandGroup key={group} heading={group || undefined}>
                  {filtered
                    .filter((option) => (option.group ?? "") === group)
                    .map((option) => {
                      const reason = (!option.disabled && option.disabledReason) || undefined;
                      const reasonId = `${contentId}-reason-${options.indexOf(option)}`;
                      const item = (
                        <ReasonCommandItem
                          key={option.value}
                          value={option.value}
                          disabled={option.disabled || Boolean(reason) || blocked}
                          aria-describedby={reason && reasonId}
                          data-disabled-reason={reason ? "" : undefined}
                          className={reason && styles.reasonOption}
                          data-checked={selected.includes(option.value)}
                          onSelect={() => {
                            setPicked(option);
                            apply([option.value]);
                            changeOpen(false);
                          }}
                        >
                          {option.icon ? (
                            <Icon icon={option.icon} />
                          ) : (
                            option.media && <span data-menu-icon="">{option.media}</span>
                          )}
                          {option.description ? (
                            <span className={menu.text}>
                              <span className={menu.title}>
                                <Highlight text={option.label} query={query} />
                              </span>
                              <span
                                className={menu.description}
                                onPointerEnter={(event) => titleIfClamped(event.currentTarget)}
                              >
                                <Highlight text={option.description} query={query} />
                              </span>
                            </span>
                          ) : (
                            <span className={menu.title}>
                              <Highlight text={option.label} query={query} />
                            </span>
                          )}
                          {option.badge}
                          {option.meta && <span className={menu.meta}>{option.meta}</span>}
                          {reason && (
                            <span id={reasonId} hidden>
                              {reason}
                            </span>
                          )}
                        </ReasonCommandItem>
                      );
                      return reason ? (
                        <Tooltip key={option.value} content={reason} openOnTap>
                          {item}
                        </Tooltip>
                      ) : (
                        item
                      );
                    })}
                </CommandGroup>
              ))}
              {canCreate && (
                <CommandGroup>
                  <CommandItem
                    disabled={creating || loading || disabled || Boolean(creationBlocked)}
                    value={`create:${query}`}
                    data-slot="combobox-create-option"
                    data-highlight-default=""
                    data-wrap=""
                    className={styles.createOption}
                    onSelect={() => {
                      creation.create(query.trim());
                    }}
                  >
                    <Icon name="plus" lead />
                    <span className={styles.optionLabel}>
                      {creating
                        ? "Creating…"
                        : (props.createLabel?.(query.trim()) ?? `Create "${query.trim()}"`)}
                    </span>
                    {creationBlocked && <span className={menu.meta}>{creationBlocked}</span>}
                  </CommandItem>
                </CommandGroup>
              )}
              {rowCreation && (
                <>
                  <CommandSeparator alwaysRender />
                  <CommandGroup>
                    <CommandItem
                      value="combobox-create-dialog"
                      data-slot="combobox-create"
                      disabled={disabled || Boolean(creationBlocked)}
                      onSelect={() => {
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
                      }}
                    >
                      <Icon name="plus" />
                      <span className={menu.title}>{rowCreation.label}</span>
                      {creationBlocked && <span className={menu.meta}>{creationBlocked}</span>}
                    </CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          )}
        </Command>
        {emptyCreate && (
          <div data-slot="combobox-create-empty" className={cn(menu.empty, styles.createEmpty)}>
            <p role="status">{emptyText}</p>
            <Button
              ref={emptyCreateRef}
              variant="outline"
              icon="plus"
              disabled={disabled}
              disabledReason={disabled ? undefined : creationBlocked}
              onClick={openDialog}
            >
              {emptyCreate.label}
            </Button>
            {creationBlocked && <p>{creationBlocked}</p>}
          </div>
        )}
        {footer && (
          <div className={cn(menu.inset, menu.actionFooter)} data-slot="combobox-footer">
            {typeof footer === "string" ? <p className={menu.footerText}>{footer}</p> : footer}
            <ListHighlight tip={LabelTip} />
          </div>
        )}
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </PopoverContent>
      {dialogCreation && session && (
        <>
          <Dialog
            open={session.open}
            onOpenChange={(next) => {
              if (!next) guard.requestDiscard();
            }}
          >
            <DialogContent
              pending={formPending}
              onSubmit={(event) => event.stopPropagation()}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                triggerRef.current?.focus();
              }}
            >
              <DialogHeader>
                <DialogTitle>{dialogCreation.title}</DialogTitle>
                {dialogCreation.description && (
                  <DialogDescription>{dialogCreation.description}</DialogDescription>
                )}
              </DialogHeader>
              <React.Fragment key={session.id}>
                {dialogCreation.renderForm({
                  query: "",
                  formId,
                  complete: (option) => complete(session.id, option),
                  dismiss: guard.requestDiscard,
                  onDirtyChange: setFormDirty,
                  onPendingChange: setFormPending,
                  onSubmitLabelChange: setFormSubmitLabel
                })}
              </React.Fragment>
              <DialogFooter>
                <Button
                  variant="ghost"
                  disabledReason={formPending ? "Wait for the create to finish" : undefined}
                  onClick={guard.requestDiscard}
                >
                  Cancel
                </Button>
                <Button type="submit" form={formId} loading={formPending}>
                  {formSubmitLabel ?? dialogCreation.submitLabel ?? "Create"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <DiscardChangesAlertDialog
            {...guard.discardDialogProps}
            title={dialogCreation.discardTitle}
            description={dialogCreation.discardDescription}
          />
        </>
      )}
    </Popover>
  );
}
Combobox.displayName = "Combobox";

export const ComboboxInput = CommandInput;
export const ComboboxContent = PopoverContent;
export const ComboboxTrigger = PopoverTrigger;
export const ComboboxList = CommandList;
export const ComboboxItem = CommandItem;
export const ComboboxEmpty = CommandEmpty;
export const ComboboxGroup = CommandGroup;
export const ComboboxSeparator = CommandSeparator;
export function ComboboxLabel({
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"span"> & { ref?: React.Ref<HTMLSpanElement> }) {
  return <span ref={ref} data-slot="combobox-label" {...props} />;
}
ComboboxLabel.displayName = "ComboboxLabel";
export const ComboboxValue = ComboboxLabel;
export const ComboboxCollection = React.Fragment;
export const ComboboxFooterAction = MultiSelectFooterAction;
export function ComboboxChips({
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & { ref?: React.Ref<HTMLDivElement> }) {
  return <div ref={ref} data-slot="combobox-chips" className={styles.chips} {...props} />;
}
ComboboxChips.displayName = "ComboboxChips";
export function ComboboxChip({
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"span"> & { ref?: React.Ref<HTMLSpanElement> }) {
  return <span ref={ref} data-slot="combobox-chip" className={styles.chip} {...props} />;
}
ComboboxChip.displayName = "ComboboxChip";
export const ComboboxChipsInput = CommandInput;
export const useComboboxAnchor = () => React.useRef<HTMLDivElement>(null);
