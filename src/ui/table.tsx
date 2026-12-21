"use client";

import * as React from "react";

import { isDev } from "../lib/dev";
import { keyboardModality } from "../lib/input-modality";
import { type PresenceReport, usePresenceCount, useReportPresence } from "../lib/presence-count";
import {
  interactiveControl,
  RowDescriptionContext,
  useRowDescriptionHost
} from "../lib/row-description";
import {
  CellLinkContext,
  RowButtonContext,
  StretchedLinkContext,
  useCellLinkHost,
  useRowButtonHost,
  useStretchedLinkHost
} from "../lib/stretched-link";
import { usePendingDisplay } from "../lib/pending-display";
import { ROW_WINDOW_THRESHOLD, useRowWindow } from "../lib/row-window";
import { cn } from "../lib/utils";
import { Button, buttonVariants } from "./button";
import { type ColumnWindow, columnWindowAttributes } from "./column-window";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "./context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from "./dropdown-menu";
import { FieldError } from "./field";
import { Icon, type IconSource } from "./icon";
import { Input } from "./input";
import { Skeleton } from "./skeleton";
import { Textarea } from "./textarea";
import { Tooltip, TooltipScope } from "./tooltip";

import geometry from "./button-geometry.module.css";
import styles from "./data.module.css";

type PinKind = "start" | "end" | "viewport";
type PinCounts = Record<PinKind, number>;

const TablePinContext = React.createContext<((kind: PinKind, delta: number) => void) | null>(null);
const SCROLL_REST_FRAMES = 8;

/**
 * While the table or a scroll area around it scrolls, data-scrolling raises a transparent shield over
 * the table, so rows passing under a resting pointer take no hover and no hit tests. Each hover change
 * repaints the layer holding every body row, a cost that grows with the row count. The shield lowers
 * after a run of frames without a scroll, counted in frames so a slow frame can't drop it mid-scroll,
 * or at once when the pointer moves. A press on the shield is replayed on the element under it, with
 * pointer capture so the click lands there too, and moves focus as a native press would.
 */
function useScrollShield(container: React.RefObject<HTMLDivElement | null>) {
  React.useEffect(() => {
    const node = container.current;
    if (!node) return undefined;
    let frame = 0;
    let quiet = 0;
    const lower = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      node.removeAttribute("data-scrolling");
    };
    const tick = () => {
      quiet += 1;
      if (quiet < SCROLL_REST_FRAMES) frame = requestAnimationFrame(tick);
      else lower();
    };
    const scroll = (event: Event) => {
      const target = event.target;
      if (target !== document && !(target instanceof Node && target.contains(node))) return;
      quiet = 0;
      if (frame || !node.matches(":hover") || node.querySelector(`.${styles.cellEditor}`)) return;
      node.setAttribute("data-scrolling", "");
      frame = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (frame && (event.movementX || event.movementY)) lower();
    };
    const press = (event: PointerEvent) => {
      if (!frame) return;
      lower();
      const target = document.elementFromPoint(event.clientX, event.clientY);
      if (!target || target === event.target || !node.contains(target)) return;
      event.preventDefault();
      event.stopPropagation();
      const control = target.closest<HTMLElement>(interactiveControl);
      target.setPointerCapture(event.pointerId);
      target.addEventListener(
        "pointerup",
        (up) => {
          lower();
          const { clientX, clientY } = up as PointerEvent;
          const over = document.elementFromPoint(clientX, clientY);
          if (!target.isConnected || (over && (control ?? target).contains(over))) return;
          const cancel = (click: Event) => {
            click.preventDefault();
            click.stopPropagation();
          };
          window.addEventListener("click", cancel, { capture: true, once: true });
          setTimeout(() => window.removeEventListener("click", cancel, { capture: true }));
        },
        { once: true }
      );
      const pointer = new PointerEvent("pointerdown", event);
      const mouse = new MouseEvent("mousedown", event);
      if (!target.dispatchEvent(pointer) || !target.dispatchEvent(mouse)) return;
      control?.focus({ preventScroll: true });
      if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) || control.selectionStart === null) return;
      const caret = document.caretPositionFromPoint?.(event.clientX, event.clientY);
      if (caret?.offsetNode === control) control.setSelectionRange(caret.offset, caret.offset);
    };
    document.addEventListener("scroll", scroll, { capture: true, passive: true });
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerdown", press);
    return () => {
      node.removeEventListener("pointerdown", press);
      document.removeEventListener("scroll", scroll, { capture: true });
      node.removeEventListener("pointermove", move);
      lower();
    };
  }, [container]);
}
const scrollAreas = (node: HTMLElement) => {
  const areas: HTMLElement[] = [];
  for (let element = node.parentElement; element; element = element.parentElement) {
    if (/auto|scroll|overlay/.test(getComputedStyle(element).overflowY)) areas.push(element);
  }
  return areas;
};

/**
 * The table container scrolls sideways, which makes it the scroll container position: sticky
 * attaches to, so a sticky header would never follow the page. Instead the header is translated by
 * how far the nearest area that scrolls vertically has carried it past that area's top, clamped to
 * the table. It stays in the table, so it keeps the body's column widths, pinned cells and sideways
 * scroll, and a transform moves nothing else, so nothing shifts when it engages.
 */
function useStickyHeader(container: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  React.useLayoutEffect(() => {
    const node = container.current;
    if (!enabled || !node) return undefined;
    let shift = 0;
    let covered: HTMLElement | undefined;
    let moved: HTMLElement | undefined;
    const update = () => {
      const table = node.querySelector<HTMLTableElement>(":scope > table");
      const head = table?.tHead;
      if (!table || !head) return;
      // Read on every pass: a scroll area can turn its overflow on after this table mounts.
      const area = scrollAreas(node).find(
        (element) => element.scrollHeight > element.clientHeight
      );
      const viewport =
        !area || area === document.scrollingElement || area === document.documentElement;
      const edge =
        (viewport ? 0 : area.getBoundingClientRect().top + area.clientTop) +
        (parseFloat(getComputedStyle(node).scrollMarginTop) || 0);
      const top = table.getBoundingClientRect().top + head.offsetTop;
      const bottom = node.getBoundingClientRect().bottom;
      const next = Math.round(Math.max(0, Math.min(edge - top, bottom - top - head.offsetHeight)));
      // A scroll area fades its top edge once scrolled, which would wash over the header stuck
      // there. Once the table has scrolled past that edge, nothing is stuck to it.
      const covers = !viewport && next > 0 && bottom > edge ? area : undefined;
      if (covers !== covered) {
        covered?.removeAttribute("data-covers-stuck-head");
        covers?.setAttribute("data-covers-stuck-head", "");
        covered = covers;
      }
      if (next === shift && head === moved) return;
      shift = next;
      // Set on the header, which is all that reads it: on the container, every scroll frame would
      // restyle each cell of the table.
      if (moved !== head) moved?.style.removeProperty("--cipher-table-head-shift");
      moved = head;
      head.style.setProperty("--cipher-table-head-shift", `${next}px`);
      node.toggleAttribute("data-head-stuck", next > 0);
    };
    update();
    document.addEventListener("scroll", update, { capture: true, passive: true });
    window.addEventListener("resize", update);
    const resize = new ResizeObserver(update);
    resize.observe(node);
    scrollAreas(node).forEach((element) => resize.observe(element));
    // A header replaced while scrolled starts without the shift, and nothing else would run.
    const heads = new MutationObserver(update);
    const table = node.querySelector<HTMLTableElement>(":scope > table");
    if (table) heads.observe(table, { childList: true });
    return () => {
      heads.disconnect();
      document.removeEventListener("scroll", update, { capture: true });
      window.removeEventListener("resize", update);
      resize.disconnect();
      moved?.style.removeProperty("--cipher-table-head-shift");
      node.removeAttribute("data-head-stuck");
      covered?.removeAttribute("data-covers-stuck-head");
    };
  }, [container, enabled]);
}
const BodyFocusContext = React.createContext<PresenceReport | null>(null);
const RowFocusContext = React.createContext<PresenceReport | null>(null);
/** The windowed item a row belongs to: its key, and its position among every row of the table. */
const RowItemContext = React.createContext<{ key: string; rowIndex?: number } | null>(null);
const RowCountContext = React.createContext<((count: number | undefined) => void) | null>(null);

function Table({
  className,
  containerClassName,
  containerRef,
  columnWindow,
  raised,
  stickyHeader,
  refreshing,
  children,
  ref,
  ...props
}: React.ComponentProps<"table"> & {
  /** The rows on screen are about to be replaced, such as by a new search, filter or page: they stay, a thin sweep runs along the top edge once it has lasted a moment, and the table reads as busy. Use loading rows for a first load. */
  refreshing?: boolean;
  /** Keeps the header row in view while the page or scroll area around the table scrolls, under the area's top edge or --cipher-table-sticky-top below it, while it still scrolls sideways with the body. For long tables on a page. */
  stickyHeader?: boolean;
  /** Lifts the table onto table-raised, one quiet step above the page ground in Dark, for a data table that sits directly on the page such as a secrets overview. Every cell, pinned column and header takes it; Light is unchanged. */
  raised?: boolean;
  /** Layout classes for the scroll container (height caps, flex sizing). ref targets the table element itself. */
  containerClassName?: string;
  /** The horizontal scroll container. */
  containerRef?: React.Ref<HTMLDivElement>;
  /** From useColumnWindow: measures this table and pages its unpinned columns. Render only the columns columnWindow.slice returns. */
  columnWindow?: ColumnWindow;
}) {
  const windowRef = columnWindow?.containerRef;
  const node = React.useRef<HTMLDivElement | null>(null);
  const attachContainer = React.useCallback(
    (element: HTMLDivElement) => {
      node.current = element;
      windowRef?.(element);
      const cleanup = typeof containerRef === "function" ? containerRef(element) : undefined;
      if (containerRef && typeof containerRef !== "function") containerRef.current = element;
      return () => {
        node.current = null;
        windowRef?.(null);
        if (typeof cleanup === "function") cleanup();
        else if (typeof containerRef === "function") containerRef(null);
        else if (containerRef) containerRef.current = null;
      };
    },
    [containerRef, windowRef]
  );
  useScrollShield(node);
  useStickyHeader(node, Boolean(stickyHeader));
  const refreshShown = usePendingDisplay(Boolean(refreshing));
  const [rowCount, setRowCount] = React.useState<number>();
  const [pins, setPins] = React.useState<PinCounts>({ start: 0, end: 0, viewport: 0 });
  const reportPin = React.useCallback(
    (kind: PinKind, delta: number) =>
      setPins((value) => ({ ...value, [kind]: value[kind] + delta })),
    []
  );
  return (
    <div
      ref={attachContainer}
      data-slot="table-container"
      data-scroll-fade="x"
      {...columnWindowAttributes(columnWindow)}
      data-has-start-pin={pins.start > 0 || undefined}
      data-has-end-pin={pins.end > 0 || undefined}
      data-has-viewport-cell={pins.viewport > 0 || undefined}
      data-raised={raised || undefined}
      data-sticky-header={stickyHeader || undefined}
      className={cn("relative w-full", styles.nativeTableContainer, containerClassName)}
    >
      {refreshShown && (
        <span className={styles.refreshing} data-slot="table-refreshing" aria-hidden />
      )}
      <TablePinContext value={reportPin}>
        <table
          ref={ref}
          data-slot="table"
          aria-rowcount={rowCount}
          className={cn("w-full caption-bottom", styles.nativeTable, className)}
          {...props}
          aria-busy={refreshing || props["aria-busy"] || undefined}
        >
          <RowCountContext value={setRowCount}>
            <RowItemContext value={null}>
              <TooltipScope>{children}</TooltipScope>
            </RowItemContext>
          </RowCountContext>
        </table>
      </TablePinContext>
    </div>
  );
}
Table.displayName = "Table";

function TableHeader({
  className,
  ground,
  ref,
  ...props
}: React.ComponentProps<"thead"> & {
  /** paper sets the header row on its own ground, for a table with a toolbar or notice band stacked above it, so each band reads as a separate layer. */
  ground?: "paper";
}) {
  return (
    <BodyFocusContext value={null}>
      <thead
        ref={ref}
        data-slot="table-header"
        data-ground={ground}
        className={cn("[&_tr]:border-b [&_tr]:border-[color:var(--cipher-line-soft)]", className)}
        {...props}
      />
    </BodyFocusContext>
  );
}
TableHeader.displayName = "TableHeader";

/** Marks the body while it holds a focused row at any depth, and tells the row it is nested in. */
function TableBody({ className, ref, ...props }: React.ComponentProps<"tbody">) {
  const [hasFocus, report] = usePresenceCount();
  const rows = isDev && Array.isArray(props.children) ? props.children.length : 0;
  React.useEffect(() => {
    if (rows > ROW_WINDOW_THRESHOLD)
      console.warn(
        `Cipher TableBody renders ${rows} rows directly. Render them through TableRows so rows off screen are not mounted.`
      );
  }, [rows > ROW_WINDOW_THRESHOLD]);
  useReportPresence(React.useContext(RowFocusContext), hasFocus);
  return (
    <BodyFocusContext value={report}>
      <tbody
        ref={ref}
        data-slot="table-body"
        data-has-focus={hasFocus || undefined}
        className={cn("[&_tr:last-child]:border-0", className)}
        {...props}
      />
    </BodyFocusContext>
  );
}
TableBody.displayName = "TableBody";

function TableFooter({ className, ref, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <BodyFocusContext value={null}>
      <tfoot
        ref={ref}
        data-slot="table-footer"
        className={cn(
          "border-t border-[color:var(--cipher-line-soft)] font-medium [&>tr]:last:border-b-0",
          className
        )}
        {...props}
      />
    </BodyFocusContext>
  );
}
TableFooter.displayName = "TableFooter";

const interactiveTarget = `${interactiveControl}, label, [tabindex]:not(tr):not([data-tooltip-text]), [data-row-interactive]`;
const activatesRow = (event: React.MouseEvent<HTMLTableRowElement>) => {
  const row = event.currentTarget;
  const target = event.target as Element;
  if (event.button !== 0 || !row.contains(target)) return false;
  const interactive = target.closest(interactiveTarget);
  if (interactive && row.contains(interactive)) return false;
  const selection = window.getSelection();
  return !(selection && !selection.isCollapsed && row.contains(selection.anchorNode));
};

let rowsHoldOverlays: boolean | undefined;

/**
 * Whether a positioned row contains its absolutely positioned descendants. WebKit before its 2026
 * table rewrite skips the row and sizes them to the next positioned ancestor, so every RowLink cover
 * spans the table and the last row's, painted on top, takes the hover and clicks of every row.
 */
const rowsContainOverlays = () => {
  if (rowsHoldOverlays !== undefined) return rowsHoldOverlays;
  const table = document.createElement("table");
  table.style.cssText = "position:absolute;top:0;left:0;visibility:hidden;border-spacing:0";
  const body = table.createTBody();
  body.insertRow().insertCell().style.cssText = "height:8px;padding:0";
  const row = body.insertRow();
  row.style.position = "relative";
  const cell = row.insertCell();
  cell.style.cssText = "height:8px;padding:0";
  const probe = cell.appendChild(document.createElement("span"));
  probe.style.cssText = "position:absolute;top:0";
  document.body.append(table);
  rowsHoldOverlays = probe.getBoundingClientRect().top - table.getBoundingClientRect().top >= 4;
  table.remove();
  return rowsHoldOverlays;
};

const setFlag = (element: Element, name: string, on: boolean) => {
  if (element.hasAttribute(name) !== on) element.toggleAttribute(name, on);
};

/**
 * Marks what the row's styles depend on in its own DOM: a lone full-width cell, an open popup trigger,
 * a RowLink cover the row has to clip, the last leading pinned cell (unless it is a selection cell
 * that draws its own divider) and cells that hold only text. Rows render arbitrary cells, so the DOM
 * is the only place this is known.
 */
const markRow = (row: HTMLTableRowElement): Record<PinKind, boolean> => {
  const cells = [...row.children];
  const only = cells.length === 1 ? cells[0] : undefined;
  setFlag(row, "data-full-width", only?.tagName === "TD" && only.hasAttribute("colspan"));
  setFlag(
    row,
    "data-expanded-within",
    row.querySelector(
      ':is([aria-haspopup]:not([aria-haspopup="false"]), [role="combobox"])[aria-expanded="true"]'
    ) !== null
  );
  setFlag(
    row,
    "data-clip-overlay",
    row.hasAttribute("data-stretched-link") && !rowsContainOverlays()
  );
  const starts = cells.filter((cell) => cell.getAttribute("data-pin") === "start");
  const edge = starts.at(-1);
  cells.forEach((cell) => {
    setFlag(
      cell,
      "data-pin-edge",
      cell === edge &&
        !(
          cell.classList.contains(styles.tableSelectionCell) &&
          cell.getAttribute("data-divider") !== "false"
        )
    );
    if (cell.tagName === "TD") setFlag(cell, "data-text-only", cell.firstElementChild === null);
  });
  return {
    start: starts.length > 0,
    end: cells.some((cell) => cell.classList.contains(styles.tableActions)),
    viewport: cells.some((cell) => cell.getAttribute("data-pin") === "viewport")
  };
};

/** A row draws its focus ring only when the keyboard moved focus to it, never after a pointer interaction. */
function TableRow({
  className,
  focused,
  expanded,
  tone,
  onClick,
  onFocus,
  onBlur,
  ref,
  children,
  "aria-describedby": describedBy,
  ...props
}: React.ComponentProps<"tr"> & {
  /** The row is being edited: every other row in the same body dims its cell contents until this clears. */
  focused?: boolean;
  /** The row's detail is open below it: the row takes the table-row-expanded ground. */
  expanded?: boolean;
  /** Tints the row: bad marks a row that is invalid, such as one an import cannot take. */
  tone?: "bad";
}) {
  const node = React.useRef<HTMLTableRowElement | null>(null);
  const item = React.useContext(RowItemContext);
  const reportPin = React.useContext(TablePinContext);
  const reported = React.useRef<Record<PinKind, boolean>>({
    start: false,
    end: false,
    viewport: false
  });
  const [containsFocus, reportContains] = usePresenceCount();
  const [hasLink, reportLink] = useStretchedLinkHost();
  const [hasButton, reportButton] = useRowButtonHost();
  const [descriptions, describe] = useRowDescriptionHost(
    onClick !== undefined && props.tabIndex !== undefined && props.tabIndex >= 0
  );
  useReportPresence(React.useContext(BodyFocusContext), Boolean(focused) || containsFocus);
  const setRef = React.useCallback(
    (element: HTMLTableRowElement | null) => {
      node.current = element;
      if (typeof ref === "function") ref(element);
      else if (ref) ref.current = element;
    },
    [ref]
  );
  const mark = React.useCallback(() => {
    if (!node.current) return;
    const next = markRow(node.current);
    (["start", "end", "viewport"] as const).forEach((kind) => {
      if (next[kind] !== reported.current[kind]) reportPin?.(kind, next[kind] ? 1 : -1);
    });
    reported.current = next;
  }, [reportPin]);
  React.useLayoutEffect(mark);
  React.useLayoutEffect(() => {
    const row = node.current;
    if (!row) return undefined;
    const observer = new MutationObserver(mark);
    observer.observe(row, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-expanded", "data-pin", "colspan"]
    });
    return () => {
      observer.disconnect();
      (["start", "end", "viewport"] as const).forEach((kind) => {
        if (reported.current[kind]) reportPin?.(kind, -1);
      });
      reported.current = { start: false, end: false, viewport: false };
    };
  }, [mark, reportPin]);
  React.useLayoutEffect(() => {
    const above = containsFocus ? node.current?.previousElementSibling : null;
    if (!above) return undefined;
    above.setAttribute("data-focus-anchor", "");
    return () => above.removeAttribute("data-focus-anchor");
  }, [containsFocus]);
  return (
    <RowFocusContext value={reportContains}>
      <StretchedLinkContext value={reportLink}>
        <RowButtonContext value={reportButton}>
          <RowDescriptionContext value={describe}>
            <tr
              ref={setRef}
              data-slot="table-row"
              data-row-item={item?.key}
              aria-rowindex={item?.rowIndex}
              data-focused={focused || undefined}
              data-expanded={expanded || undefined}
              data-tone={tone}
              data-contains-focus={containsFocus || undefined}
              data-stretched-link={hasLink || undefined}
              data-row-button-host={hasButton || undefined}
              aria-describedby={[describedBy, ...descriptions].filter(Boolean).join(" ") || undefined}
              className={cn(
                "border-b border-[color:var(--cipher-line-soft)] transition-colors duration-(--cipher-duration-fast)",
                styles.nativeTableRow,
                className
              )}
              onClick={
                onClick &&
                ((event) => {
                  if (activatesRow(event)) onClick(event);
                })
              }
              onFocus={(event) => {
                onFocus?.(event);
                if (event.target === event.currentTarget && keyboardModality())
                  event.currentTarget.setAttribute("data-focus-ring", "");
              }}
              onBlur={(event) => {
                onBlur?.(event);
                if (event.target === event.currentTarget)
                  event.currentTarget.removeAttribute("data-focus-ring");
              }}
              {...props}
            >
              {children}
            </tr>
          </RowDescriptionContext>
        </RowButtonContext>
      </StretchedLinkContext>
    </RowFocusContext>
  );
}
TableRow.displayName = "TableRow";

export type TableRowsHandle = {
  /** Scrolls a row into view by its key. False when the rows are not windowed or the key is unknown. */
  scrollToKey: (key: string) => boolean;
};

/**
 * A TableBody's rows, rendered from a count and a row renderer so that a long table mounts only
 * the rows near the visible part of whatever scrolls it: the page, a scroll area or sheet around
 * the table, or the table's own capped container. Above 100 rows it windows by default. A row the
 * user pressed or focused stays mounted, so state it holds (a revealed value, an open editor)
 * survives scrolling away. Rows stay real table rows, so a sticky header, pinned columns and a
 * column window keep working.
 */
function TableRows({
  count,
  getKey,
  renderRow,
  rowCount,
  virtual,
  keepMounted,
  ref
}: {
  count: number;
  /** A stable key per row. Measured heights and held rows follow it. */
  getKey: (index: number) => string;
  /**
   * The row at index, as one TableRow or several, such as a row and its expanded detail row. While
   * windowed, each TableRow takes its aria-rowindex from its item's position. When an item can
   * render more than one row, pass rowCount and set aria-rowindex on the rows yourself.
   */
  renderRow: (index: number) => React.ReactNode;
  /** The table's aria-rowcount while windowed, header rows included. Defaults to count plus the header rows. */
  rowCount?: number;
  /** false renders every row. true windows at any count. Defaults to windowing above 100 rows. */
  virtual?: boolean;
  /** Keys of rows to keep mounted that the user may never press or focus, such as one opened with an editor already showing. */
  keepMounted?: readonly string[];
  ref?: React.Ref<TableRowsHandle>;
}) {
  const keys = Array.from({ length: count }, (_, index) => getKey(index));
  const { windowed, items, anchorRef, scrollToKey } = useRowWindow({
    enabled: virtual ?? count > ROW_WINDOW_THRESHOLD,
    track: virtual !== false,
    keys,
    keepMounted
  });
  const [headRows, setHeadRows] = React.useState(1);
  const attachAnchor = React.useCallback(
    (element: HTMLTableRowElement | null) => {
      anchorRef(element);
      const head = element?.closest("table")?.tHead;
      if (element) setHeadRows(head?.rows.length ?? 0);
    },
    [anchorRef]
  );
  const reportCount = React.useContext(RowCountContext);
  React.useLayoutEffect(() => {
    reportCount?.(windowed ? (rowCount ?? count + headRows) : undefined);
    return () => reportCount?.(undefined);
  }, [reportCount, windowed, count, headRows, rowCount]);
  React.useImperativeHandle(ref, () => ({ scrollToKey }), [scrollToKey]);
  return items.map((item) =>
    item.type === "gap" ? (
      <tr
        key={`\u0000gap:${item.id}`}
        ref={item.anchor ? attachAnchor : undefined}
        data-spacer=""
        aria-hidden
        className={styles.nativeTableGap}
      >
        <td style={{ height: item.height }} />
      </tr>
    ) : (
      <RowItemContext
        key={keys[item.index]}
        value={
          windowed
            ? { key: keys[item.index], rowIndex: item.index + headRows + 1 }
            : virtual !== false
              ? { key: keys[item.index] }
              : null
        }
      >
        {renderRow(item.index)}
      </RowItemContext>
    )
  );
}
TableRows.displayName = "TableRows";

type PinStyle = React.CSSProperties & { "--cipher-pin-offset"?: string };

type PinProps = {
  /** start sticks the cell to the inline start while the table scrolls sideways; viewport keeps a full-width cell's content inside the visible width. A selection cell that leads its row pins to the start unless pin is false. */
  pin?: "start" | "viewport" | false;
  /** Inline-start offset of a start-pinned cell, as a CSS length: the width of the pinned columns before it. A cell after a pinned selection cell gets size-row without it. */
  pinOffset?: string;
};

const pinStyle = (pinOffset: string | undefined, style: React.CSSProperties | undefined) =>
  pinOffset === undefined ? style : ({ "--cipher-pin-offset": pinOffset, ...style } as PinStyle);

/** Resolves a cell's pin: a selection cell without one pins to the start while it is the first cell of its row. */
function useCellPin<T extends HTMLTableCellElement>(
  selection: boolean | undefined,
  pin: PinProps["pin"],
  ref: React.Ref<T> | undefined
) {
  const auto = Boolean(selection) && pin === undefined;
  const [leading, setLeading] = React.useState(true);
  const setRef = React.useCallback(
    (element: T) => {
      if (auto) setLeading(element.previousElementSibling === null);
      if (typeof ref === "function") {
        const cleanup = ref(element);
        return () => {
          if (typeof cleanup === "function") cleanup();
          else ref(null);
        };
      }
      if (ref) ref.current = element;
      return () => {
        if (ref) ref.current = null;
      };
    },
    [ref, auto]
  );
  return [setRef, auto ? (leading ? "start" : undefined) : pin || undefined] as const;
}

type SelectionProps = {
  /** Draws the selection column: size-row wide, a centered Checkbox and a persistent line-soft divider on its right. */
  selection?: boolean;
  /** With selection, false drops the divider, for an icon or expand column that doubles as selection. */
  divider?: boolean;
};

function TableHead({
  selection,
  divider = true,
  pin,
  pinOffset,
  className,
  style,
  ref,
  ...props
}: React.ComponentProps<"th"> & SelectionProps & PinProps) {
  const [setRef, cellPin] = useCellPin(selection, pin, ref);
  return (
    <th
      ref={setRef}
      data-slot={selection ? "table-selection" : "table-head"}
      data-divider={selection && !divider ? "false" : undefined}
      data-pin={cellPin}
      className={cn(styles.nativeTableHead, selection && styles.tableSelectionCell, className)}
      style={pinStyle(pinOffset, style)}
      {...props}
    />
  );
}
TableHead.displayName = "TableHead";

/** The one interactive header: a sort or menu trigger that fills its TableHead and takes hover on that cell alone. */
function TableHeadButton({
  className,
  type = "button",
  children,
  ref,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      ref={ref}
      type={type}
      data-slot="table-head-button"
      data-table-head-button=""
      className={cn(styles.tableSort, className)}
      {...props}
    >
      {React.Children.map(children, (child) =>
        typeof child === "string" || typeof child === "number" ? (
          <span>{child}</span>
        ) : (
          child
        )
      )}
    </button>
  );
}
TableHeadButton.displayName = "TableHeadButton";

function TableCell({
  selection,
  divider = true,
  pin,
  pinOffset,
  className,
  style,
  children,
  ref,
  ...props
}: React.ComponentProps<"td"> & SelectionProps & PinProps) {
  const [hasLink, reportLink] = useCellLinkHost();
  const [setRef, cellPin] = useCellPin(selection, pin, ref);
  return (
    <CellLinkContext value={reportLink}>
      <td
        ref={setRef}
        data-slot={selection ? "table-selection" : "table-cell"}
        data-divider={selection && !divider ? "false" : undefined}
        data-row-interactive={selection || undefined}
        data-pin={cellPin}
        data-cell-link={hasLink || undefined}
        className={cn(styles.nativeTableCell, selection && styles.tableSelectionCell, className)}
        style={pinStyle(pinOffset, style)}
        {...props}
      >
        {cellPin === "viewport" ? <div className={styles.viewportContent}>{children}</div> : children}
      </td>
    </CellLinkContext>
  );
}
TableCell.displayName = "TableCell";

export type InlineEdit = {
  /** Names the field for assistive tech, such as "Value of API_KEY". */
  label: string;
  /** The value the editor opens with, or a loader for one fetched on open, such as a secret's value. A loader that resolves undefined leaves the cell closed. */
  value: string | (() => Promise<string | undefined>);
  /** Runs with the new value once validate passes. It doesn't run when the value is unchanged. */
  onCommit: (value: string) => void;
  /** Returns a message to keep the editor open with that error under the field. A result that arrives after a newer edit, a cancel or a close is ignored. */
  validate?: (value: string) => string | undefined | Promise<string | undefined>;
  /** Runs when focus leaves while the value is invalid. The edit is discarded. */
  onInvalidBlur?: (message: string) => void;
  /** Rewrites each change, such as uppercasing a key. */
  transform?: (value: string) => string;
  /** A textarea that grows with the value, where Shift+Enter adds a line. Single-line values are trimmed before they commit. */
  multiline?: boolean;
  placeholder?: string;
  mono?: boolean;
};

function CellEditor({
  edit,
  initial,
  onDone
}: {
  edit: InlineEdit;
  initial: string;
  onDone: (refocus: boolean) => void;
}) {
  const [draft, setDraft] = React.useState(initial);
  const [error, setError] = React.useState<string>();
  const attempt = React.useRef(0);
  const closed = React.useRef(false);
  const errorId = React.useId();
  React.useEffect(() => {
    closed.current = false;
    return () => {
      closed.current = true;
      attempt.current += 1;
    };
  }, []);
  const close = (refocus: boolean) => {
    closed.current = true;
    attempt.current += 1;
    onDone(refocus);
  };
  const finish = async (blurred: boolean) => {
    if (closed.current) return;
    const next = edit.multiline ? draft : draft.trim();
    if (next === initial) return close(!blurred);
    attempt.current += 1;
    const started = attempt.current;
    const problem = await edit.validate?.(next);
    if (started !== attempt.current || closed.current) return;
    if (problem && !blurred) return setError(problem);
    if (problem) edit.onInvalidBlur?.(problem);
    else edit.onCommit(next);
    close(!blurred);
  };
  const control = {
    autoFocus: true,
    value: draft,
    placeholder: edit.placeholder,
    mono: edit.mono,
    "aria-label": edit.label,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    autoComplete: "off",
    spellCheck: false,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      attempt.current += 1;
      setDraft(edit.transform ? edit.transform(event.target.value) : event.target.value);
      setError(undefined);
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        finish(false);
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    },
    onBlur: () => finish(true)
  };
  return (
    <div className={styles.cellEditor} data-invalid={error ? "" : undefined}>
      {edit.multiline ? (
        <Textarea {...control} rows={1} maxRows={6} />
      ) : (
        <Input {...control} invalid={Boolean(error)} />
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

/** A TableCell that edits its value in place: click it, or press Enter or F2 on it, to open the editor. Enter or leaving the field commits, and Escape cancels. Without edit it is a plain TableCell. */
function EditableCell({
  edit,
  children,
  className,
  onClick,
  onKeyDown,
  onBlur,
  tabIndex,
  ref,
  ...props
}: React.ComponentProps<typeof TableCell> & { edit?: InlineEdit }) {
  const [initial, setInitial] = React.useState<string>();
  const cell = React.useRef<HTMLTableCellElement>(null);
  const opening = React.useRef(0);
  const open = async () => {
    if (!edit || initial !== undefined) return;
    opening.current += 1;
    const request = opening.current;
    const loaded = typeof edit.value === "string" ? edit.value : await edit.value();
    if (request === opening.current && loaded !== undefined) setInitial(loaded);
  };
  return (
    <TableCell
      ref={(node: HTMLTableCellElement | null) => {
        cell.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      data-row-interactive={edit ? true : undefined}
      {...props}
      className={cn(edit && styles.editableCell, className)}
      data-editing={initial !== undefined || undefined}
      tabIndex={edit ? (initial === undefined ? 0 : -1) : tabIndex}
      onClick={(event) => {
        onClick?.(event);
        if (!edit || initial !== undefined || event.defaultPrevented) return;
        const hit = (event.target as HTMLElement).closest(interactiveTarget);
        if (hit && hit !== event.currentTarget) return;
        event.preventDefault();
        open();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!edit || event.defaultPrevented || event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== "F2") return;
        event.preventDefault();
        open();
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (initial === undefined) opening.current += 1;
      }}
    >
      {edit && initial !== undefined ? (
        <CellEditor
          edit={edit}
          initial={initial}
          onDone={(refocus) => {
            opening.current += 1;
            setInitial(undefined);
            if (refocus) cell.current?.focus();
          }}
        />
      ) : (
        children
      )}
    </TableCell>
  );
}
EditableCell.displayName = "EditableCell";

function TableCaption({ className, ref, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption
      ref={ref}
      data-slot="table-caption"
      className={cn(styles.nativeTableCaption, className)}
      {...props}
    />
  );
}
TableCaption.displayName = "TableCaption";

function TableRowActions({ className, ref, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      ref={ref}
      {...props}
      data-slot="table-row-actions"
      className={cn(styles.tableRowActions, className)}
    />
  );
}
TableRowActions.displayName = "TableRowActions";

function TableRowIndicators({ className, ref, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      ref={ref}
      {...props}
      data-slot="table-row-indicators"
      className={cn(styles.tableRowIndicators, className)}
    />
  );
}
TableRowIndicators.displayName = "TableRowIndicators";

type SlotStyle = React.CSSProperties & { "--cipher-row-action-slots"?: number };

function TableActionsHead({
  slots = 1,
  className,
  style,
  children = "Actions",
  ref,
  ...props
}: React.ComponentProps<"th"> & { slots?: number }) {
  return (
    <th
      ref={ref}
      scope="col"
      {...props}
      data-slot="table-actions-head"
      data-actions
      className={cn(styles.nativeTableHead, styles.tableActions, className)}
      style={{ "--cipher-row-action-slots": slots, ...style } as SlotStyle}
    >
      <span className={styles.sr}>{children}</span>
    </th>
  );
}
TableActionsHead.displayName = "TableActionsHead";

function TableActionsCell({
  slots = 1,
  className,
  style,
  ref,
  ...props
}: React.ComponentProps<"td"> & { slots?: number }) {
  return (
    <td
      ref={ref}
      {...props}
      data-slot="table-actions-cell"
      data-actions
      data-row-interactive
      className={cn(styles.nativeTableCell, styles.tableActions, className)}
      style={{ "--cipher-row-action-slots": slots, ...style } as SlotStyle}
    />
  );
}
TableActionsCell.displayName = "TableActionsCell";

/** A full-width header row that names the rows under it. Put it first in its own TableBody, one body per group. */
function TableGroupRow({
  label,
  meta,
  actions,
  checkbox,
  selectable = checkbox !== undefined,
  colSpan,
  actionSlots,
  className,
  ref,
  ...props
}: Omit<React.ComponentProps<"tr">, "children"> & {
  label: React.ReactNode;
  /** Muted text after the label, such as the group's row count. */
  meta?: React.ReactNode;
  /** The group's own actions, drawn in the actions column. Needs actionSlots. */
  actions?: React.ReactNode;
  /** A Checkbox that selects the group's rows, drawn in the selection column. */
  checkbox?: React.ReactNode;
  /** Keeps the selection column when the group has no checkbox, so the label lines up with the rows. */
  selectable?: boolean;
  /** Columns the label spans, not counting the selection and actions columns. */
  colSpan: number;
  /** Width of the table's actions column. Omit when the table has none. */
  actionSlots?: number;
}) {
  const cellRole = props.role === undefined ? undefined : "cell";
  return (
    <tr
      ref={ref}
      data-slot="table-group-row"
      className={cn(styles.tableGroupRow, className)}
      {...props}
    >
      {selectable && (
        <TableCell selection role={cellRole}>
          {checkbox}
        </TableCell>
      )}
      <th
        scope="rowgroup"
        colSpan={colSpan}
        className={styles.tableGroupHead}
        role={props.role === undefined ? undefined : "rowheader"}
      >
        <div className={styles.tableGroupLabel}>
          {label}
          {meta !== undefined && <span className={styles.tableGroupMeta}>{meta}</span>}
        </div>
      </th>
      {actionSlots !== undefined && (
        <TableActionsCell slots={actionSlots} data-pin="true" role={cellRole}>
          {actions}
        </TableActionsCell>
      )}
    </tr>
  );
}
TableGroupRow.displayName = "TableGroupRow";

export type TableLoadingColumn = {
  /** Draws a shorter bar, as for the column that names the row. */
  primary?: boolean;
  /** The column holds row actions: one glyph-sized bar in the actions tail. */
  actions?: boolean;
  pin?: boolean | "start";
  maxWidth?: React.CSSProperties["maxWidth"];
  style?: React.CSSProperties;
};

/** Skeleton rows for a table on screen while its rows load: the same shapes, row height and data-loading marking as DataTable loading. */
function TableLoadingRows({
  columns,
  rows = 5,
  selectable = false,
  actionSlots,
  label
}: {
  /** One entry per body column, or a count of plain text columns. */
  columns: number | readonly TableLoadingColumn[];
  rows?: number;
  selectable?: boolean;
  /** Adds a TableActionsCell tail with this many action slots. */
  actionSlots?: number;
  /** Announced while loading, naming what loads, such as Loading secrets. DataTable announces its own. */
  label?: string;
}) {
  const cells: readonly TableLoadingColumn[] =
    typeof columns === "number" ? Array.from({ length: columns }, () => ({})) : columns;
  return Array.from({ length: Math.max(1, Math.floor(rows)) }, (_, index) => (
    <TableRow key={`loading-${index}`} aria-hidden={index > 0 || !label || undefined} data-loading>
      {selectable && (
        <TableCell selection>
          <div className={styles.tableSelection}>
            <Skeleton width="var(--cipher-size-icon)" height="var(--cipher-size-icon)" />
          </div>
        </TableCell>
      )}
      {cells.map((column, cell) => (
        <TableCell
          key={cell}
          className={column.actions ? styles.tableActions : undefined}
          style={column.style}
          data-actions={column.actions || undefined}
          data-pin={column.pin ?? column.actions}
        >
          {index === 0 && cell === 0 && label && (
            <span className={styles.sr} role="status">
              {label}
            </span>
          )}
          {column.actions ? (
            <TableRowActions>
              <Skeleton width="var(--cipher-size-glyph)" height="var(--cipher-size-glyph)" />
            </TableRowActions>
          ) : (
            <Skeleton
              className={styles.tableSkeleton}
              data-primary={column.primary || undefined}
              style={{ maxWidth: column.maxWidth }}
            />
          )}
        </TableCell>
      ))}
      {actionSlots !== undefined && (
        <TableActionsCell slots={actionSlots} data-pin="true">
          <TableRowActions>
            {Array.from({ length: actionSlots }, (__, slot) => (
              <span key={slot} className={styles.tableRowActionSkeleton}>
                <Skeleton width="var(--cipher-size-glyph)" height="var(--cipher-size-glyph)" />
              </span>
            ))}
          </TableRowActions>
        </TableActionsCell>
      )}
    </TableRow>
  ));
}

export type RowAction = {
  label: string;
  icon: IconSource;
  disabledReason?: string;
  /** Shows the button's spinner and blocks it while the action runs. */
  loading?: boolean;
} & (
  | { onSelect: () => void; menu?: never }
  | {
      /** Menu items the action opens instead of running onSelect, such as one item per environment. Inline it opens a menu from the button; folded into More or in RowContextMenu it is a submenu. */
      menu: React.ReactNode;
      onSelect?: never;
    }
);
export type UpToThree<T> = readonly [] | readonly [T] | readonly [T, T] | readonly [T, T, T];
export type RowActionList = UpToThree<RowAction>;

const stop = (event: React.MouseEvent) => event.stopPropagation();

const opensMenu = (action: RowAction) =>
  action.menu !== undefined && !action.disabledReason && !action.loading;

function RowActionButton({
  action,
  label,
  defaultOpen
}: {
  action: RowAction;
  label: string;
  defaultOpen?: boolean;
}) {
  const reason = action.disabledReason;
  const button = (
    <Button
      variant="ghost"
      size="icon-row"
      iconOnly
      disabledReason={reason}
      loading={action.loading}
      onClick={(event) => {
        stop(event);
        action.onSelect?.();
      }}
    >
      <Icon icon={action.icon} />
      <span className="sr-only">{`${action.label} for ${label}`}</span>
    </Button>
  );
  if (!opensMenu(action))
    return (
      <Tooltip content={reason ? undefined : action.label}>
        <span className={styles.tableRowActionSlot}>{button}</span>
      </Tooltip>
    );
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <Tooltip content={action.label}>
        <span className={styles.tableRowActionSlot}>
          <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
        </span>
      </Tooltip>
      <DropdownMenuContent align="end">{action.menu}</DropdownMenuContent>
    </DropdownMenu>
  );
}

function RowActionItem({ action }: { action: RowAction }) {
  if (opensMenu(action))
    return (
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Icon icon={action.icon} />
          {action.label}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>{action.menu}</DropdownMenuSubContent>
      </DropdownMenuSub>
    );
  return (
    <DropdownMenuItem
      disabled={Boolean(action.disabledReason) || action.loading}
      description={action.disabledReason}
      onSelect={action.onSelect}
    >
      <Icon icon={action.icon} />
      {action.label}
    </DropdownMenuItem>
  );
}

const ROW_REST_MS = 120;
const MORE = -1;
const menuOpenKeys = new Set(["Enter", " ", "ArrowDown"]);
const groupButtons = (node: HTMLElement | null) =>
  Array.from(node?.querySelectorAll("button") ?? []);

function IdleRowButton({
  disabledReason,
  children,
  ...props
}: React.ComponentProps<"button"> & { disabledReason?: string }) {
  return (
    <button
      type="button"
      data-slot="button"
      data-variant="ghost"
      data-size="icon-row"
      data-cipher-button=""
      data-disabled-reason={disabledReason ? "" : undefined}
      aria-disabled={disabledReason || props.disabled ? true : undefined}
      aria-description={disabledReason}
      className={cn(buttonVariants({ variant: "ghost", size: "icon-row" }), geometry.iconOnly)}
      {...props}
    >
      <span data-press="">{children}</span>
    </button>
  );
}

function RowActions({
  label,
  inline: inlineActions = [],
  menu: moreMenu,
  menuLabel = "More actions",
  menuDisabledReason: moreDisabledReason,
  lazy = false,
  folded = false,
  open,
  defaultOpen,
  onOpenChange,
  onMenuCloseAutoFocus,
  className,
  ref,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  label: string;
  inline?: RowActionList;
  menu?: React.ReactNode;
  menuLabel?: string;
  menuDisabledReason?: string;
  /** Renders plain buttons with the same DOM, classes and names, and no tooltips or menu, until the row is hovered or something in it takes focus, then swaps in the real parts in place. A press while idle still runs the action or opens the menu. For long tables. */
  lazy?: boolean;
  /** One More button: the inline actions open at the top of its menu, above the menu items. For narrow rows, so actions go to overflow before the row's name truncates. */
  folded?: boolean;
  /** The More menu's open state, for opening it from outside the row actions. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The More menu's close focus handler: preventDefault keeps focus where a menu item moved it. */
  onMenuCloseAutoFocus?: (event: Event) => void;
}) {
  const foldable = folded && inlineActions.length > 0;
  const showMore = moreMenu !== undefined && !moreDisabledReason;
  const inline = foldable ? [] : inlineActions;
  const menu = foldable ? (
    <>
      {inlineActions.map((action) => (
        <RowActionItem key={action.label} action={action} />
      ))}
      {showMore && <DropdownMenuSeparator />}
      {showMore && moreMenu}
    </>
  ) : (
    moreMenu
  );
  const menuDisabledReason = foldable ? undefined : moreDisabledReason;
  const [live, setLive] = React.useState(!lazy || Boolean(open || defaultOpen));
  const [openOnMount, setOpenOnMount] = React.useState<number>();
  const group = React.useRef<HTMLDivElement | null>(null);
  const restoreFocus = React.useRef(-1);
  if (!live && (!lazy || open || inline.some((action) => action.loading))) setLive(true);
  const setGroup = React.useCallback(
    (node: HTMLDivElement | null) => {
      group.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  React.useEffect(() => {
    const node = group.current;
    if (live || !node) return undefined;
    const row = node.closest("tr") ?? node;
    let rest: ReturnType<typeof setTimeout> | undefined;
    const wake = () => setLive(true);
    const settle = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      clearTimeout(rest);
      rest = setTimeout(wake, ROW_REST_MS);
    };
    const leave = () => clearTimeout(rest);
    const enterActions = (event: PointerEvent) => {
      if (event.pointerType !== "touch") wake();
    };
    const focus = (event: FocusEvent) => {
      restoreFocus.current = groupButtons(node).indexOf(event.target as HTMLButtonElement);
      wake();
    };
    row.addEventListener("pointerenter", settle);
    row.addEventListener("pointermove", settle);
    row.addEventListener("pointerleave", leave);
    row.addEventListener("focusin", focus);
    node.addEventListener("pointerenter", enterActions);
    return () => {
      clearTimeout(rest);
      row.removeEventListener("pointerenter", settle);
      row.removeEventListener("pointermove", settle);
      row.removeEventListener("pointerleave", leave);
      row.removeEventListener("focusin", focus);
      node.removeEventListener("pointerenter", enterActions);
    };
  }, [live]);
  React.useEffect(() => {
    if (live && openOnMount !== undefined) setOpenOnMount(undefined);
  }, [live, openOnMount]);
  React.useLayoutEffect(() => {
    const index = restoreFocus.current;
    restoreFocus.current = -1;
    const button = live && index >= 0 ? groupButtons(group.current)[index] : undefined;
    if (button) queueMicrotask(() => button.focus({ preventScroll: true }));
  }, [live]);

  if (!live) {
    const openMenu = (index: number) => {
      setOpenOnMount(index);
      setLive(true);
      if (index === MORE) onOpenChange?.(true);
    };
    const menuTrigger = (index: number) => ({
      "data-slot": "dropdown-menu-trigger",
      "aria-haspopup": "menu" as const,
      "aria-expanded": false,
      onClick: stop,
      onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0 || event.ctrlKey) return;
        event.preventDefault();
        openMenu(index);
      },
      onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
        if (!menuOpenKeys.has(event.key)) return;
        event.preventDefault();
        restoreFocus.current = groupButtons(group.current).indexOf(event.currentTarget);
        openMenu(index);
      }
    });
    return (
      <TableRowActions ref={setGroup} className={className} {...props}>
        {inline.map((action, index) => (
          <span key={action.label} className={styles.tableRowActionSlot}>
            <IdleRowButton
              disabledReason={action.disabledReason}
              {...(opensMenu(action)
                ? menuTrigger(index)
                : {
                    onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
                    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
                      stop(event);
                      restoreFocus.current = groupButtons(group.current).indexOf(
                        event.currentTarget
                      );
                      setLive(true);
                      if (!action.disabledReason) action.onSelect?.();
                    }
                  })}
            >
              <Icon icon={action.icon} />
              <span className="sr-only">{`${action.label} for ${label}`}</span>
            </IdleRowButton>
          </span>
        ))}
        {menu !== undefined && (
          <span className={styles.tableRowActionSlot}>
            <IdleRowButton
              {...menuTrigger(MORE)}
              disabled={Boolean(menuDisabledReason)}
              data-disabled={menuDisabledReason ? "" : undefined}
              aria-description={menuDisabledReason}
            >
              <Icon name="more" data-button-icon="" />
              <span className="sr-only">{`${menuLabel} for ${label}`}</span>
            </IdleRowButton>
          </span>
        )}
      </TableRowActions>
    );
  }
  return (
    <TableRowActions ref={setGroup} className={className} {...props}>
      {inline.map((action, index) => (
        <RowActionButton
          key={action.label}
          action={action}
          label={label}
          defaultOpen={openOnMount === index}
        />
      ))}
      {menu !== undefined && (
        <DropdownMenu
          open={open}
          defaultOpen={defaultOpen || openOnMount === MORE}
          onOpenChange={onOpenChange}
        >
          <Tooltip content={menuDisabledReason ?? menuLabel}>
            <span className={styles.tableRowActionSlot}>
              <DropdownMenuTrigger asChild disabled={Boolean(menuDisabledReason)}>
                <Button
                  variant="ghost"
                  size="icon-row"
                  icon="more"
                  iconOnly
                  aria-description={menuDisabledReason}
                  onClick={stop}
                >
                  {`${menuLabel} for ${label}`}
                </Button>
              </DropdownMenuTrigger>
            </span>
          </Tooltip>
          <DropdownMenuContent align="end" onCloseAutoFocus={onMenuCloseAutoFocus}>
            {menu}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </TableRowActions>
  );
}
RowActions.displayName = "RowActions";

const editableTarget = (target: EventTarget) =>
  target instanceof Element &&
  Boolean(
    target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')
  );

function MountSignal({ onChange }: { onChange: (mounted: boolean) => void }) {
  React.useEffect(() => {
    onChange(true);
    return () => onChange(false);
  }, [onChange]);
  return null;
}

/**
 * Opens a row's actions as a right-click menu on the whole row: the inline actions first, then the
 * More menu items after a separator, from the same nodes RowActions renders. Shift+F10 and the Menu key
 * open it on a focused row; inputs and editable cells keep the browser's own menu.
 */
function RowContextMenu({
  label,
  inline = [],
  menu,
  menuDisabledReason,
  children
}: {
  label: string;
  inline?: RowActionList;
  menu?: React.ReactNode;
  menuDisabledReason?: string;
  children: React.ReactElement<React.ComponentProps<"tr">>;
}) {
  const [open, setOpen] = React.useState(false);
  const [present, setPresent] = React.useState(false);
  const row = React.useRef<HTMLTableRowElement>(null);
  const showMenu = menu !== undefined && !menuDisabledReason;
  const rowProps = children.props as Record<string, unknown>;
  const nonData = rowProps["data-row-kind"] || rowProps["data-loading"] || rowProps["data-spacer"];
  if (nonData || (!inline.length && !showMenu)) return children;
  const { onContextMenuCapture, tabIndex } = children.props;
  return (
    <ContextMenu
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setPresent(true);
      }}
    >
      <ContextMenuTrigger ref={row} asChild className="select-text">
        {React.cloneElement(children, {
          tabIndex: tabIndex ?? -1,
          "data-menu-open": open || undefined,
          onContextMenuCapture: (event: React.MouseEvent<HTMLTableRowElement>) => {
            onContextMenuCapture?.(event);
            if (editableTarget(event.target)) event.stopPropagation();
          }
        } as React.ComponentProps<"tr">)}
      </ContextMenuTrigger>
      {present && (
        <ContextMenuContent
          aria-label={`Actions for ${label}`}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            row.current?.focus({ preventScroll: true });
          }}
        >
          {inline.map((action) => (
            <RowActionItem key={action.label} action={action} />
          ))}
          {inline.length > 0 && showMenu && <DropdownMenuSeparator />}
          {showMenu && menu}
          <MountSignal onChange={setPresent} />
        </ContextMenuContent>
      )}
    </ContextMenu>
  );
}
RowContextMenu.displayName = "RowContextMenu";

const rowActionSlots = (inline: number, menu: boolean) => Math.max(1, inline + (menu ? 1 : 0));

export {
  EditableCell,
  rowActionSlots,
  RowActions,
  RowContextMenu,
  Table,
  TableActionsCell,
  TableActionsHead,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableGroupRow,
  TableHead,
  TableHeadButton,
  TableHeader,
  TableLoadingRows,
  TableRow,
  TableRowActions,
  TableRows,
  TableRowIndicators
};
