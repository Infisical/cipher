import * as React from "react";
import { flushSync } from "react-dom";
import {
  defaultRangeExtractor,
  observeElementRect,
  type Range,
  useVirtualizer,
  type Virtualizer
} from "@tanstack/react-virtual";

/** A table at or under this many rows renders all of them, so find-in-page reaches every row. */
export const ROW_WINDOW_THRESHOLD = 100;
const OVERSCAN = 10;

export type RowWindowItem =
  { type: "row"; index: number } | { type: "gap"; id: string; height: number; anchor: boolean };

const isPage = (element: Element) =>
  element === document.scrollingElement || element === document.documentElement;

// The rows of a list sit directly inside the element that carries this attribute.
const LIST = "[data-row-window]";
const ownerOf = (row: Element) => row.parentElement?.closest<HTMLElement>(`table, ${LIST}`);

const scrollerOf = (container: HTMLElement) => {
  for (let element: HTMLElement | null = container; element; element = element.parentElement) {
    // A table container scrolls sideways, which also computes its overflow-y to auto, so an
    // ancestor counts only when its content is taller than it is.
    if (
      /auto|scroll|overlay/.test(getComputedStyle(element).overflowY) &&
      element.scrollHeight > element.clientHeight
    )
      return element;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
};

const itemRow = (target: EventTarget | null, container: HTMLElement) => {
  let row = target instanceof Element ? target.closest<HTMLElement>("[data-row-item]") : null;
  while (row && ownerOf(row) !== container)
    row = row.parentElement?.closest<HTMLElement>("[data-row-item]") ?? null;
  return row?.dataset.rowItem;
};

const rowGroups = (container: HTMLElement): Element[][] =>
  container instanceof HTMLTableElement
    ? Array.from(container.tBodies).map((body) => Array.from(body.rows))
    : [Array.from(container.children)];

// The page scrolls on the document, so its scroll events never reach the element.
const observeOffset = (
  instance: Virtualizer<HTMLElement, Element>,
  report: (offset: number, isScrolling: boolean) => void
) => {
  const element = instance.scrollElement;
  if (!element) return undefined;
  const target: EventTarget = isPage(element) ? document : element;
  let settle = 0;
  const onScroll = () => {
    report(element.scrollTop, true);
    window.clearTimeout(settle);
    settle = window.setTimeout(() => report(element.scrollTop, false), 150);
  };
  report(element.scrollTop, false);
  target.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.clearTimeout(settle);
    target.removeEventListener("scroll", onScroll);
  };
};

const observeRect = (
  instance: Virtualizer<HTMLElement, Element>,
  report: (rect: { width: number; height: number }) => void
) => {
  const element = instance.scrollElement;
  if (!element) return undefined;
  if (!isPage(element)) return observeElementRect(instance, report);
  const measure = () => report({ width: window.innerWidth, height: window.innerHeight });
  measure();
  window.addEventListener("resize", measure);
  return () => window.removeEventListener("resize", measure);
};

// Windowed tables can share a scroller, so its own overflow-anchor comes back with the last one.
const anchorClaims = new WeakMap<HTMLElement, { count: number; previous: string }>();

/**
 * Windows the rows of a table, or of a list marked with data-row-window, against whatever scrolls
 * it: the list itself or the table's own container when that is capped, a scroll area around it,
 * or the page. An item is a row carrying data-row-item (its key) plus the rows after it that carry
 * the same key, such as an expanded row's detail, and a table's items may sit in several tbody
 * elements. A list's rows are its direct children. Render `items` in order: a gap is a spacer row,
 * and `anchorRef` goes on whatever element starts the rows (the first gap, or the first tbody).
 */
export function useRowWindow({
  enabled,
  keys,
  keepMounted,
  track = true,
  holdTouched = true,
  estimate = 40
}: {
  enabled: boolean;
  /** false when the rows can never be windowed, so presses and focus need no record. */
  track?: boolean;
  keys: readonly string[];
  /**
   * false when a pressed or focused row holds no state of its own beyond what keepMounted names,
   * so it can leave the window like any other row.
   */
  holdTouched?: boolean;
  /** Rows to keep mounted that the user may never press or focus. */
  keepMounted?: readonly string[];
  estimate?: number;
}) {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const [scroller, setScroller] = React.useState<HTMLElement | null>(null);
  const [margin, setMargin] = React.useState(0);
  const [printing, setPrinting] = React.useState(false);
  // A row's own state (a revealed value, an open editor, an open menu) starts with a press or a
  // focus inside it, so a row touched that way stays mounted.
  const [touched, setTouched] = React.useState<readonly string[]>([]);
  // Rows touched before the table grew long enough to window, kept without re-rendering it.
  const earlier = React.useRef(new Map<string, WeakSet<HTMLElement>>());
  const windowed = enabled && !printing && keys.length > 0;
  const signature = JSON.stringify(keys);
  const heldSignature = JSON.stringify(keepMounted ?? []);
  const keysRef = React.useRef(keys);
  React.useLayoutEffect(() => {
    keysRef.current = keys;
  });
  const indexByKey = React.useMemo(
    () => new Map((JSON.parse(signature) as string[]).map((key, index) => [key, index])),
    [signature]
  );
  const table = anchor?.closest<HTMLElement>(`table, ${LIST}`) ?? null;
  const held = React.useMemo(
    () =>
      windowed
        ? [
            ...new Set(
              [
                // Another table can use the same keys, so a touch counts for the table it was in.
                ...[...earlier.current].flatMap(([key, from]) =>
                  !table || from.has(table) ? [key] : []
                ),
                ...touched,
                ...(JSON.parse(heldSignature) as string[])
              ].flatMap((key) => indexByKey.get(key) ?? [])
            )
          ].sort((first, second) => first - second)
        : [],
    [windowed, table, touched, heldSignature, indexByKey]
  );
  React.useEffect(() => {
    if (windowed || !track || !indexByKey.size) return undefined;
    const touch = (event: Event) => {
      for (
        let row =
          event.target instanceof Element
            ? event.target.closest<HTMLElement>("[data-row-item]")
            : null;
        row;
        row = row.parentElement?.closest<HTMLElement>("[data-row-item]") ?? null
      ) {
        const key = row.dataset.rowItem;
        const from = ownerOf(row);
        if (from && key !== undefined && indexByKey.has(key))
          earlier.current.set(key, (earlier.current.get(key) ?? new WeakSet()).add(from));
      }
    };
    document.addEventListener("focusin", touch);
    document.addEventListener("pointerdown", touch, true);
    return () => {
      document.removeEventListener("focusin", touch);
      document.removeEventListener("pointerdown", touch, true);
    };
  }, [windowed, track, indexByKey]);

  const virtualizer = useVirtualizer<HTMLElement, Element>({
    count: keys.length,
    enabled: windowed,
    getScrollElement: () => scroller,
    estimateSize: () => estimate,
    overscan: OVERSCAN,
    scrollMargin: margin,
    observeElementOffset: observeOffset,
    observeElementRect: observeRect,
    // Measuring happens in layout effects, where React refuses a synchronous flush.
    useFlushSync: false,
    getItemKey: React.useCallback(
      (index: number) => keysRef.current[index] ?? index,
      // Sizes are cached by key, so this must change identity when the keys do.
      [signature]
    ),
    rangeExtractor: React.useCallback(
      (range: Range) => {
        const indexes = defaultRangeExtractor(range);
        if (!held.length) return indexes;
        return [...new Set([...indexes, ...held])].sort((first, second) => first - second);
      },
      [held]
    )
  });

  const measure = React.useCallback(() => {
    const table = anchor?.closest<HTMLElement>(`table, ${LIST}`);
    if (!anchor || !table) return;
    const area = scrollerOf(table);
    setScroller((current) => (current === area ? current : area));
    const areaTop = isPage(area) ? 0 : area.getBoundingClientRect().top + area.clientTop;
    const nextMargin = Math.round(anchor.getBoundingClientRect().top - areaTop + area.scrollTop);
    setMargin((current) => (current === nextMargin ? current : nextMargin));
    let index: number | undefined;
    let key: string | undefined;
    let size = 0;
    const flush = () => {
      if (index === undefined) return;
      const known = virtualizer.measurementsCache[index]?.size;
      if (known === undefined || Math.abs(known - size) >= 0.5) virtualizer.resizeItem(index, size);
      index = undefined;
      key = undefined;
    };
    rowGroups(table).forEach((rows) => {
      rows.forEach((row) => {
        const next = row instanceof HTMLElement ? row.dataset.rowItem : undefined;
        if (next !== key) {
          flush();
          key = next;
          index = next === undefined ? undefined : indexByKey.get(next);
          size = 0;
        }
        if (index !== undefined) size += row.getBoundingClientRect().height;
      });
      flush();
    });
  }, [anchor, virtualizer, indexByKey]);

  React.useLayoutEffect(() => {
    if (windowed) measure();
  });

  React.useLayoutEffect(() => {
    const table = anchor?.closest<HTMLElement>(`table, ${LIST}`);
    if (!windowed || !table) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    // Content above the table can grow or collapse without resizing the table, which moves it
    // inside its scroller. Every ancestor up to the scroller changes size when that happens,
    // except for a sibling directly inside the scroller, whose own size is what changes.
    const area = scrollerOf(table);
    for (
      let node = table === area ? null : table.parentElement;
      node && node !== area && node !== document.documentElement;
      node = node.parentElement
    )
      observer.observe(node);
    const watchChildren = () => {
      Array.from(area.children).forEach((child) => observer.observe(child));
      measure();
    };
    const children = isPage(area) ? undefined : new MutationObserver(watchChildren);
    if (children) {
      Array.from(area.children).forEach((child) => observer.observe(child));
      children.observe(area, { childList: true });
    }
    const touch = (event: Event) => {
      if (!holdTouched) return;
      const key = itemRow(event.target, table);
      if (key === undefined) return;
      // After the event: re-rendering the rows while a press is still being dispatched keeps the
      // pressed control's own handler from running, so a row menu would not open.
      setTimeout(
        () => setTouched((current) => (current.includes(key) ? current : [...current, key])),
        0
      );
    };
    table.addEventListener("focusin", touch);
    table.addEventListener("pointerdown", touch, true);
    return () => {
      observer.disconnect();
      children?.disconnect();
      table.removeEventListener("focusin", touch);
      table.removeEventListener("pointerdown", touch, true);
    };
  }, [windowed, anchor, measure, holdTouched]);

  React.useLayoutEffect(() => {
    if (!windowed || !scroller) return undefined;
    // The spacer rows resize as the window moves, and scroll anchoring would answer a jump by
    // scrolling again.
    const claim = anchorClaims.get(scroller) ?? {
      count: 0,
      previous: scroller.style.overflowAnchor
    };
    claim.count += 1;
    anchorClaims.set(scroller, claim);
    scroller.style.overflowAnchor = "none";
    return () => {
      claim.count -= 1;
      if (claim.count > 0) return;
      anchorClaims.delete(scroller);
      scroller.style.overflowAnchor = claim.previous;
    };
  }, [windowed, scroller]);

  React.useEffect(() => {
    if (!enabled) return undefined;
    // The browser lays the page out for print as soon as this returns.
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [enabled]);

  const scrollToIndex = React.useCallback(
    (index: number, align: "auto" | "start" | "center" | "end" = "auto") => {
      if (!windowed || index < 0 || index >= keysRef.current.length) return false;
      virtualizer.scrollToIndex(index, { align });
      return true;
    },
    [windowed, virtualizer]
  );
  const scrollToKey = React.useCallback(
    (key: string) => scrollToIndex(indexByKey.get(key) ?? -1),
    [scrollToIndex, indexByKey]
  );

  if (!windowed)
    return {
      windowed,
      items: keys.map((_, index): RowWindowItem => ({ type: "row", index })),
      mounted: undefined,
      sizeOf: () => 0,
      anchorRef: setAnchor,
      scrollToIndex,
      scrollToKey
    };

  const sizeOf = (index: number) => virtualizer.measurementsCache[index]?.size ?? estimate;
  const ranged = virtualizer.getVirtualItems();
  // Before the scroller is known there is no range yet. Held rows stay mounted through that
  // render, or the state they hold would be lost as windowing begins.
  const virtual = ranged.length
    ? ranged
    : held.map((index) => {
        const start = virtualizer.measurementsCache[index]?.start ?? margin + index * estimate;
        return { index, start, end: start + sizeOf(index) };
      });
  const mounted = new Set(virtual.map((item) => item.index));
  const items: RowWindowItem[] = [];
  const gap = (id: string, height: number, skipped: number, isAnchor: boolean) => {
    items.push({ type: "gap", id, height: Math.max(0, height), anchor: isAnchor });
    // A gap stands in for the rows it skips, so it keeps their parity for :nth-child striping.
    if (skipped % 2 === 0) items.push({ type: "gap", id: `${id}-pair`, height: 0, anchor: false });
  };
  let cursor = margin;
  let previous = -1;
  virtual.forEach((item, position) => {
    if (position === 0 || item.index - previous > 1)
      gap(
        position === 0 ? "top" : `before-${item.index}`,
        item.start - cursor,
        item.index - previous - 1,
        position === 0
      );
    items.push({ type: "row", index: item.index });
    cursor = item.end;
    previous = item.index;
  });
  if (!virtual.length) gap("top", virtualizer.getTotalSize(), keys.length, true);
  else if (previous < keys.length - 1)
    gap("bottom", margin + virtualizer.getTotalSize() - cursor, keys.length - 1 - previous, false);
  return { windowed, items, mounted, sizeOf, anchorRef: setAnchor, scrollToIndex, scrollToKey };
}
