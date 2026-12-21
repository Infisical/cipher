import * as React from "react";

import { FrameScope, useInFrame } from "../lib/frame-context";
import { CipherLink, type CipherLinkTarget } from "../lib/link";
import { cn } from "../lib/utils";
import { usePendingDisplay } from "../lib/pending-display";
import { TitleCount } from "./badge";
import { Checkbox } from "./checkbox";
import { EmptyScope } from "./empty";
import { Icon } from "./icon";
import { Skeleton } from "./skeleton";

import styles from "./data.module.css";
import helperStyles from "./helpers.module.css";
import frame from "./frame.module.css";

interface ListContextValue {
  selected: readonly string[];
  multiple: boolean;
  size: "md" | "sm";
  actionsPlacement: "end" | "below";
  flush: boolean;
  toggle: (id: string) => void;
  register: (value: string, eligible: boolean) => () => void;
}
const ListContext = React.createContext<ListContextValue | null>(null);
export interface ListRowProps {
  value: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  media?: React.ReactNode;
  badge?: React.ReactNode;
  /** A short, predictable value at the row end, such as a time, date, count, status or role. Put an uncapped string in the description instead. */
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  error?: React.ReactNode;
  children?: React.ReactNode;
  href?: string;
  /** A router link (to, params, search); the title renders as one anchor that keeps modifier clicks native. */
  link?: CipherLinkTarget;
  /** Opens the link in a new tab and marks the row with an external icon. */
  external?: boolean;
  onClick?: (event: React.MouseEvent) => void;
  current?: boolean;
  disabled?: boolean;
  selectable?: boolean;
  unread?: boolean;
  resolved?: boolean;
  label: string;
}
export function ListRow({
  value,
  title,
  description,
  media,
  badge,
  meta,
  actions,
  error,
  children,
  href,
  link,
  external,
  onClick,
  current,
  disabled,
  selectable = true,
  unread,
  resolved,
  label
}: ListRowProps) {
  const context = React.useContext(ListContext);
  const register = context?.register;
  const eligible = !disabled && selectable;
  React.useLayoutEffect(() => register?.(value, eligible), [register, value, eligible]);
  const fullTitle = typeof title === "string" ? title : undefined;
  const checked = context?.selected.includes(value);
  const anchor = Boolean(href || link);
  const button = !anchor && (onClick || (context?.multiple && selectable));
  const click = (event: React.MouseEvent) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (onClick) onClick(event);
    else if (context?.multiple && selectable) context.toggle(value);
  };
  let disabledRole: "button" | "link" | undefined;
  if (disabled && anchor) disabledRole = "link";
  else if (disabled && button) disabledRole = "button";
  const below = context?.actionsPlacement === "below" && context.size !== "sm";
  const [pressed, setPressed] = React.useState(false);
  React.useEffect(() => {
    if (!pressed) return undefined;
    const release = () => setPressed(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", release);
    };
  }, [pressed]);
  const press = {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.button === 0) setPressed(true);
    }
  };
  return (
    <li
      className={styles.listRow}
      data-list-row={value}
      data-selected={checked || undefined}
      data-current={current || undefined}
      data-disabled={disabled || undefined}
      data-resolved={resolved || undefined}
      data-size={context?.size}
      data-flush={context?.flush || undefined}
      data-interactive={(!disabled && Boolean(anchor || button)) || undefined}
      data-pressed={pressed || undefined}
    >
      {context?.multiple && (
        <span className={styles.rowCheck}>
          <Checkbox
            aria-label={`Select ${label}`}
            checked={checked}
            disabled={disabled || !selectable}
            onCheckedChange={() => context.toggle(value)}
          />
        </span>
      )}
      {media && (
        <span className={cn(styles.rowMedia, "cipher-lead-block")}>
          {media}
          {unread && <span className={styles.unread} aria-hidden />}
        </span>
      )}
      {unread && <span className={styles.sr}>Unread</span>}
      <div className={styles.listBody}>
        <div className={styles.titleLine}>
          {unread && !media && <span className={styles.unread} aria-hidden />}
          {link && !disabled ? (
            <CipherLink
              link={link}
              className={styles.rowTitle}
              title={fullTitle}
              onClick={click}
              {...press}
              aria-current={current ? "page" : undefined}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
              data-list-target
            >
              {title}
            </CipherLink>
          ) : href && !disabled ? (
            <a
              className={styles.rowTitle}
              title={fullTitle}
              href={href}
              onClick={click}
              {...press}
              aria-current={current ? "page" : undefined}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
              data-list-target
            >
              {title}
            </a>
          ) : button && !disabled ? (
            <button
              type="button"
              className={styles.rowTitle}
              title={fullTitle}
              onClick={click}
              {...press}
              onKeyDown={(event) => {
                if (event.key === " ") setPressed(true);
              }}
              aria-current={current ? "true" : undefined}
              data-list-target
            >
              {title}
            </button>
          ) : (
            <span
              className={styles.rowTitle}
              title={fullTitle}
              role={disabledRole}
              aria-disabled={disabledRole ? true : undefined}
            >
              {title}
            </span>
          )}
          {external && anchor && !disabled && <Icon name="external" label="Opens in a new tab" />}
          {badge && <span className={styles.rowBadge}>{badge}</span>}
          {meta && <span className={styles.rowMeta}>{meta}</span>}
        </div>
        {description && <p className={styles.description}>{description}</p>}
        {error && (
          <div className={styles.rowError} role="alert">
            {error}
          </div>
        )}
        {children}
        {below && actions && <div className={styles.rowActions}>{actions}</div>}
      </div>
      {!below && actions && <div className={styles.rowActions}>{actions}</div>}
    </li>
  );
}
export interface ListHeaderProps {
  title?: React.ReactNode;
  count?: React.ReactNode;
  /** title puts the count right after the title, a number on the accent Count; end keeps it at the far right. */
  countPlacement?: "end" | "title";
  /** Right after the title: status badges, and a DocumentationLink so it stays paired with the title. They drop below the title before it wraps. */
  badges?: React.ReactNode;
  action?: React.ReactNode;
}
export const ListHeader: React.FC<ListHeaderProps> = () => null;
/** State that must stay visible under the rows, never an action result; those go to a toast. */
export const ListFooter: React.FC<{ children: React.ReactNode }> = () => null;
export interface ListProps extends ListHeaderProps {
  children?: React.ReactNode;
  label: string;
  /** flush is for read-only rows under a DataList or other content: no row inset or hover ground, so row content starts on the container's left edge. */
  variant?: "framed" | "plain" | "bare" | "segmented" | "divided" | "flush";
  size?: "md" | "sm";
  actionsPlacement?: "end" | "below";
  /** Sits rows on a 16px content lane for a list inside a popover or sheet: media, text and trailing buttons sit inside the lane, so a button's own hover fill keeps the same 8px off the row's hover and selected fill, which stays 8px off the container edge. Applies to the bare, segmented and divided variants, which draw no frame or border of their own. */
  inset?: boolean;
  selection?: "none" | "multiple";
  selectedIds?: readonly string[];
  defaultSelectedIds?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  loading?: boolean;
  loadingRows?: number;
  /** A background refetch: the current rows stay, with a thin sweep on the top edge instead of loading's skeleton rows. */
  refreshing?: boolean;
  empty?: React.ReactNode;
  /** State that must stay visible under the rows, never an action result; those go to a toast. */
  footer?: React.ReactNode;
}
export function List({
  children: content,
  title: titleProp,
  count: countProp,
  countPlacement: countPlacementProp,
  badges: badgesProp,
  action: actionProp,
  label,
  variant: requestedVariant,
  size = "md",
  actionsPlacement = "end",
  inset = false,
  selection = "none",
  selectedIds,
  defaultSelectedIds = [],
  onSelectionChange,
  loading,
  loadingRows = 3,
  refreshing = false,
  empty = "No items",
  footer: footerProp
}: ListProps) {
  const refreshShown = usePendingDisplay(refreshing && !loading);
  let header: ListHeaderProps = {
    title: titleProp,
    count: countProp,
    countPlacement: countPlacementProp,
    badges: badgesProp,
    action: actionProp
  };
  let footer = footerProp;
  let children = content;
  const parts = React.Children.toArray(content);
  if (
    parts.some(
      (part) => React.isValidElement(part) && (part.type === ListHeader || part.type === ListFooter)
    )
  ) {
    children = parts.filter((part) => {
      if (!React.isValidElement(part)) return true;
      if (part.type === ListHeader) header = part.props as ListHeaderProps;
      else if (part.type === ListFooter)
        footer = (part.props as { children: React.ReactNode }).children;
      else return true;
      return false;
    });
  }
  const { title, count: rawCount, countPlacement = "end", badges, action } = header;
  const countAtTitle = countPlacement === "title" && Boolean(title);
  const headerCount = countAtTitle ? undefined : rawCount;
  const variant = requestedVariant ?? "framed";
  const inFrame = useInFrame("List", requestedVariant);
  const embedded = inFrame && variant === "framed";
  const framed = variant === "framed" && !embedded;
  const titleElement = title && (
    <div className={framed ? frame.frameTitle : styles.listTitle}>
      {countAtTitle ? <TitleCount count={rawCount}>{title}</TitleCount> : title}
    </div>
  );
  const [own, setOwn] = React.useState<readonly string[]>(defaultSelectedIds);
  const selected = selectedIds ?? own;
  const list = React.useRef<HTMLUListElement>(null);
  const focusedRow = React.useRef<{ element: HTMLElement; index: number } | null>(null);
  React.useLayoutEffect(() => {
    const previous = focusedRow.current;
    const container = list.current;
    if (!previous || !container) return;
    const targets = Array.from(container.querySelectorAll<HTMLElement>("[data-list-target]"));
    if (container.contains(previous.element)) {
      const main = previous.element
        .closest("[data-list-row]")
        ?.querySelector<HTMLElement>("[data-list-target]");
      previous.index = main ? targets.indexOf(main) : previous.index;
      return;
    }
    const active = container.ownerDocument.activeElement;
    if (
      active &&
      active !== container.ownerDocument.body &&
      active !== container.ownerDocument.documentElement
    ) {
      focusedRow.current = null;
      return;
    }
    const next = targets[Math.min(Math.max(0, previous.index), targets.length - 1)];
    focusedRow.current = null;
    (next ?? container).focus({ preventScroll: true });
  });
  const [rows, setRows] = React.useState<ReadonlyMap<string, boolean>>(() => new Map());
  const register = React.useCallback((value: string, isEligible: boolean) => {
    setRows((current) =>
      current.get(value) === isEligible ? current : new Map(current).set(value, isEligible)
    );
    return () =>
      setRows((current) => {
        if (!current.has(value)) return current;
        const next = new Map(current);
        next.delete(value);
        return next;
      });
  }, []);
  const eligible = [...rows].filter(([, isEligible]) => isEligible).map(([value]) => value);
  const count = eligible.filter((id) => selected.includes(id)).length;
  const update = (next: string[]) => {
    if (selectedIds === undefined) setOwn(next);
    onSelectionChange?.(next);
  };
  const toggle = (id: string) => {
    if (eligible.includes(id))
      update(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };
  const key = (event: React.KeyboardEvent<HTMLUListElement>) => {
    if (!(event.target instanceof HTMLElement) || !event.target.hasAttribute("data-list-target"))
      return;
    const targets = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>("[data-list-target]")
    );
    const index = targets.indexOf(event.target);
    let next: number | undefined;
    if (event.key === "ArrowDown") next = Math.min(targets.length - 1, index + 1);
    if (event.key === "ArrowUp") next = Math.max(0, index - 1);
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = targets.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      targets[next]?.focus();
    }
  };
  return (
    <FrameScope framed={inFrame || framed}>
      <ListContext
        value={{
          selected,
          multiple: selection === "multiple",
          toggle,
          size,
          actionsPlacement,
          flush: variant === "flush",
          register
        }}
      >
        <div
          className={cn(styles.listShell, framed && frame.frame)}
          data-slot="list"
          data-frame-head={(framed && Boolean(title || rawCount || action)) || undefined}
          data-variant={variant}
          data-embedded={embedded || undefined}
          data-size={size}
          data-inset={
            (inset && !framed && !embedded && variant !== "plain" && variant !== "flush") ||
            undefined
          }
        >
          {refreshShown && !loading && (
            <span className={styles.refreshing} data-slot="list-refreshing" aria-hidden />
          )}
          {(title || rawCount || action) && (
            <div
              className={framed ? frame.frameHead : styles.listHeader}
              data-select={selection === "multiple" || undefined}
            >
              {selection === "multiple" && (
                <Checkbox
                  aria-label={`Select all ${label}`}
                  disabled={!eligible.length}
                  checked={
                    count > 0 && count < eligible.length
                      ? "indeterminate"
                      : eligible.length > 0 && count === eligible.length
                  }
                  onCheckedChange={() =>
                    update(
                      count === eligible.length
                        ? selected.filter((id) => !eligible.includes(id))
                        : [...new Set([...selected, ...eligible])]
                    )
                  }
                />
              )}
              {title &&
                (badges ? (
                  <div className={cn(styles.listTitleRow, helperStyles.titleWithBadges)}>
                    {titleElement}
                    <span
                      data-slot="list-header-badges"
                      data-framed={framed || undefined}
                      className={helperStyles.titleBadges}
                    >
                      {badges}
                    </span>
                  </div>
                ) : (
                  titleElement
                ))}
              {framed
                ? (headerCount || action) && (
                    <div className={frame.frameAction}>
                      {headerCount}
                      {action}
                    </div>
                  )
                : headerCount && <div className={styles.listHeaderCount}>{headerCount}</div>}
              {!framed && action && <div className={styles.listHeaderAction}>{action}</div>}
            </div>
          )}
          <ul
            ref={list}
            className={cn(styles.list, framed && frame.frameInset)}
            aria-label={label}
            aria-busy={loading || refreshing || undefined}
            tabIndex={-1}
            onKeyDown={key}
            onFocusCapture={(event) => {
              if (!(event.target instanceof HTMLElement)) return;
              const row = event.target.closest("[data-list-row]");
              const main = row?.querySelector<HTMLElement>("[data-list-target]");
              if (!row || !main) {
                focusedRow.current = null;
                return;
              }
              const targets = Array.from(
                event.currentTarget.querySelectorAll<HTMLElement>("[data-list-target]")
              );
              focusedRow.current = { element: event.target, index: targets.indexOf(main) };
            }}
            onBlurCapture={(event) => {
              if (
                event.relatedTarget instanceof Node &&
                !event.currentTarget.contains(event.relatedTarget)
              )
                focusedRow.current = null;
              else if (
                !event.relatedTarget &&
                event.target instanceof HTMLElement &&
                event.target.isConnected
              )
                focusedRow.current = null;
            }}
          >
            {children}
            {loading &&
              Array.from({ length: loadingRows }, (_, index) => (
                <li key={`loading-${index}`} className={styles.listRow} aria-hidden>
                  <Skeleton />
                  <span className={styles.sr}>Loading</span>
                </li>
              ))}
            {!rows.size && !loading && (
              <li className={styles.empty}>
                <EmptyScope size="sm">{empty}</EmptyScope>
              </li>
            )}
          </ul>
          {footer && <div className={styles.status}>{footer}</div>}
          <span className={styles.sr} role="status">
            {selection === "multiple"
              ? `${selected.length} selected`
              : loading
                ? "Loading items"
                : ""}
          </span>
        </div>
      </ListContext>
    </FrameScope>
  );
}
export function ListSection({
  label,
  meta,
  children
}: {
  label: React.ReactNode;
  meta?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li data-slot="list-section">
      <div className={styles.sectionHead} data-slot="list-section-head">
        <div className={styles.sectionLabel}>{label}</div>
        {meta && <div className={styles.sectionMeta}>{meta}</div>}
      </div>
      <ul className={styles.list}>{children}</ul>
    </li>
  );
}
export type DataListItem =
  | readonly [React.ReactNode, React.ReactNode]
  | readonly [
      React.ReactNode,
      React.ReactNode,
      {
        span?: "half";
        /** A trailing inline action (copy, reveal, edit). It sits on the value's first line, so a wrapped value grows downward and the action stays put. */
        action?: React.ReactNode;
      }
    ];

const isHalf = (item?: DataListItem) => item?.[2]?.span === "half";

const labelWidthTokens = new Set(["cell-min", "data-list-term", "text-min"]);

export type DataListLabelWidth = "cell-min" | "data-list-term" | "text-min" | (string & {});

export function DataList({
  items,
  variant = "stat",
  density = "default",
  labelWidth
}: {
  items: readonly DataListItem[];
  /** stat for headline numbers, meta and props for label and value rows with dividers, inline for a borderless label column beside wrapping values, such as a short breakdown inside another list's value. */
  variant?: "stat" | "meta" | "props" | "inline";
  density?: "default" | "compact";
  /** Inline only. The label width, as a size token (cell-min, data-list-term, text-min) or a CSS length; defaults to data-list-term. Values in every row and in sibling lists start on one edge, and when a row can't keep text-min for the value beside the label, labels take the full row and values stack under them. */
  labelWidth?: DataListLabelWidth;
}) {
  const halves = new Set<number>();
  if (density === "compact")
    items.forEach((item, index) => {
      if (halves.has(index) || !isHalf(item) || !isHalf(items[index + 1])) return;
      halves.add(index).add(index + 1);
    });
  return (
    <dl
      className={styles.dataList}
      data-slot="data-list"
      data-variant={variant}
      data-density={density}
      style={
        labelWidth
          ? ({
              "--cipher-data-list-label-width": labelWidthTokens.has(labelWidth)
                ? `var(--cipher-size-${labelWidth})`
                : labelWidth
            } as React.CSSProperties)
          : undefined
      }
    >
      {items.map(([term, value, options], index) => (
        <div
          key={index}
          className={styles.dataPair}
          data-span={halves.has(index) ? "half" : undefined}
        >
          <dt>{term}</dt>
          {options?.action ? (
            <dd className={styles.dataValueWithAction}>
              <span className={styles.dataValue}>{value}</span>
              <span className={styles.dataAction} data-slot="data-list-action">
                {options.action}
              </span>
            </dd>
          ) : (
            <dd>{value}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
