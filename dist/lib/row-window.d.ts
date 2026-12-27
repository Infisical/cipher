import * as React from "react";
/** A table at or under this many rows renders all of them, so find-in-page reaches every row. */
export declare const ROW_WINDOW_THRESHOLD = 100;
export type RowWindowItem = {
    type: "row";
    index: number;
} | {
    type: "gap";
    id: string;
    height: number;
    anchor: boolean;
};
/**
 * Windows the rows of a table, or of a list marked with data-row-window, against whatever scrolls
 * it: the list itself or the table's own container when that is capped, a scroll area around it,
 * or the page. An item is a row carrying data-row-item (its key) plus the rows after it that carry
 * the same key, such as an expanded row's detail, and a table's items may sit in several tbody
 * elements. A list's rows are its direct children. Render `items` in order: a gap is a spacer row,
 * and `anchorRef` goes on whatever element starts the rows (the first gap, or the first tbody).
 */
export declare function useRowWindow({ enabled, keys, keepMounted, track, holdTouched, estimate }: {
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
}): {
    windowed: false;
    items: RowWindowItem[];
    mounted: undefined;
    sizeOf: () => number;
    anchorRef: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
    scrollToIndex: (index: number, align?: "auto" | "start" | "center" | "end") => boolean;
    scrollToKey: (key: string) => boolean;
} | {
    windowed: true;
    items: RowWindowItem[];
    mounted: Set<number>;
    sizeOf: (index: number) => number;
    anchorRef: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
    scrollToIndex: (index: number, align?: "auto" | "start" | "center" | "end") => boolean;
    scrollToKey: (key: string) => boolean;
};
