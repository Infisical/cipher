import * as React from "react";
export interface ColumnWindowOptions {
    /** How many columns take part: every column that is not pinned (selection, name, actions). */
    total: number;
    /** The narrowest a paged column may be, in CSS pixels, or a function of the container's width for a layout that changes with it. */
    columnMinWidth: number | ((width: number) => number);
    /** Inline space the pinned columns keep for themselves, in CSS pixels: selection, name and actions together. Also takes a function of the container's width. */
    reserve: number | ((width: number) => number);
}
export interface ColumnWindow {
    /** Index of the first column in view. */
    start: number;
    /** How many columns are in view. */
    size: number;
    total: number;
    /** The measured container width in CSS pixels, null before the first layout. Pages use it to fold row actions or shorten labels at the same breakpoints as reserve. */
    width: number | null;
    /** Some columns are out of view, so the table pages them and ColumnPager shows. */
    paged: boolean;
    /** The page in view still overflows a container that scrolls sideways, so the table keeps native scrolling and takes no swipes. */
    overflowing: boolean;
    canPrevious: boolean;
    canNext: boolean;
    previous: () => void;
    next: () => void;
    /** The columns in view, taken in order from the full list. */
    slice: <Item>(items: readonly Item[]) => Item[];
    /** Set by Table or DataTable on their scroll container, which the window measures and takes swipes on. */
    containerRef: (node: HTMLElement | null) => void;
    /** Set by DataTable while it is stacked, when every column shows as a line and nothing pages. */
    suspend: (suspended: boolean) => void;
}
/**
 * Pages a table's unpinned columns as a block when they don't all fit, so pinned names and actions keep
 * their width instead of the table scrolling sideways. Pass the result to Table or DataTable as columnWindow
 * and to a ColumnPager in a band above the table. With every column in view it changes nothing.
 */
export declare function useColumnWindow({ total, columnMinWidth, reserve }: ColumnWindowOptions): ColumnWindow;
/** Attributes for the container a column window measures: the pinned columns' edge fades read them. */
export declare const columnWindowAttributes: (columnWindow: ColumnWindow | undefined) => {
    "data-column-window": string;
    "data-window-scroll": true | undefined;
    "data-window-before": true | undefined;
    "data-window-after": true | undefined;
} | {
    "data-column-window"?: undefined;
    "data-window-scroll"?: undefined;
    "data-window-before"?: undefined;
    "data-window-after"?: undefined;
};
/**
 * The columns in view, such as "Environments 1–3 of 9", with previous and next buttons, for a band above a
 * table that pages its columns with useColumnWindow. Renders nothing while every column fits.
 */
export declare function ColumnPager({ columnWindow, label, shortLabel, className }: {
    columnWindow: ColumnWindow;
    /** The columns' plural name, for the position and the button names. */
    label?: string;
    /** Replaces label in the position while one column shows at a time, such as "Env 4 of 9". */
    shortLabel?: string;
    className?: string;
}): React.JSX.Element | null;
