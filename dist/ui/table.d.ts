import * as React from "react";
import { type ColumnWindow } from "./column-window";
import { type IconSource } from "./icon";
declare function Table({ className, containerClassName, containerRef, columnWindow, raised, stickyHeader, refreshing, children, ref, ...props }: React.ComponentProps<"table"> & {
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
}): React.JSX.Element;
declare namespace Table {
    var displayName: string;
}
declare function TableHeader({ className, ground, ref, ...props }: React.ComponentProps<"thead"> & {
    /** paper sets the header row on its own ground, for a table with a toolbar or notice band stacked above it, so each band reads as a separate layer. */
    ground?: "paper";
}): React.JSX.Element;
declare namespace TableHeader {
    var displayName: string;
}
/** Marks the body while it holds a focused row at any depth, and tells the row it is nested in. */
declare function TableBody({ className, ref, ...props }: React.ComponentProps<"tbody">): React.JSX.Element;
declare namespace TableBody {
    var displayName: string;
}
declare function TableFooter({ className, ref, ...props }: React.ComponentProps<"tfoot">): React.JSX.Element;
declare namespace TableFooter {
    var displayName: string;
}
/** A row draws its focus ring only when the keyboard moved focus to it, never after a pointer interaction. */
declare function TableRow({ className, focused, expanded, tone, onClick, onFocus, onBlur, ref, children, "aria-describedby": describedBy, ...props }: React.ComponentProps<"tr"> & {
    /** The row is being edited: every other row in the same body dims its cell contents until this clears. */
    focused?: boolean;
    /** The row's detail is open below it: the row takes the table-row-expanded ground. */
    expanded?: boolean;
    /** Tints the row: bad marks a row that is invalid, such as one an import cannot take. */
    tone?: "bad";
}): React.JSX.Element;
declare namespace TableRow {
    var displayName: string;
}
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
declare function TableRows({ count, getKey, renderRow, rowCount, virtual, keepMounted, ref }: {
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
}): React.JSX.Element[];
declare namespace TableRows {
    var displayName: string;
}
type PinProps = {
    /** start sticks the cell to the inline start while the table scrolls sideways; viewport keeps a full-width cell's content inside the visible width. A selection cell that leads its row pins to the start unless pin is false. */
    pin?: "start" | "viewport" | false;
    /** Inline-start offset of a start-pinned cell, as a CSS length: the width of the pinned columns before it. A cell after a pinned selection cell gets size-row without it. */
    pinOffset?: string;
};
type SelectionProps = {
    /** Draws the selection column: size-row wide, a centered Checkbox and a persistent line-soft divider on its right. */
    selection?: boolean;
    /** With selection, false drops the divider, for an icon or expand column that doubles as selection. */
    divider?: boolean;
};
declare function TableHead({ selection, divider, pin, pinOffset, className, style, ref, ...props }: React.ComponentProps<"th"> & SelectionProps & PinProps): React.JSX.Element;
declare namespace TableHead {
    var displayName: string;
}
/** The one interactive header: a sort or menu trigger that fills its TableHead and takes hover on that cell alone. */
declare function TableHeadButton({ className, type, children, ref, ...props }: React.ComponentProps<"button">): React.JSX.Element;
declare namespace TableHeadButton {
    var displayName: string;
}
declare function TableCell({ selection, divider, pin, pinOffset, className, style, children, ref, ...props }: React.ComponentProps<"td"> & SelectionProps & PinProps): React.JSX.Element;
declare namespace TableCell {
    var displayName: string;
}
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
/** A TableCell that edits its value in place: click it, or press Enter or F2 on it, to open the editor. Enter or leaving the field commits, and Escape cancels. Without edit it is a plain TableCell. */
declare function EditableCell({ edit, children, className, onClick, onKeyDown, onBlur, tabIndex, ref, ...props }: React.ComponentProps<typeof TableCell> & {
    edit?: InlineEdit;
}): React.JSX.Element;
declare namespace EditableCell {
    var displayName: string;
}
declare function TableCaption({ className, ref, ...props }: React.ComponentProps<"caption">): React.JSX.Element;
declare namespace TableCaption {
    var displayName: string;
}
declare function TableRowActions({ className, ref, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare namespace TableRowActions {
    var displayName: string;
}
declare function TableRowIndicators({ className, ref, ...props }: React.ComponentProps<"span">): React.JSX.Element;
declare namespace TableRowIndicators {
    var displayName: string;
}
declare function TableActionsHead({ slots, className, style, children, ref, ...props }: React.ComponentProps<"th"> & {
    slots?: number;
}): React.JSX.Element;
declare namespace TableActionsHead {
    var displayName: string;
}
declare function TableActionsCell({ slots, className, style, ref, ...props }: React.ComponentProps<"td"> & {
    slots?: number;
}): React.JSX.Element;
declare namespace TableActionsCell {
    var displayName: string;
}
/** A full-width header row that names the rows under it. Put it first in its own TableBody, one body per group. */
declare function TableGroupRow({ label, meta, actions, checkbox, selectable, colSpan, actionSlots, className, ref, ...props }: Omit<React.ComponentProps<"tr">, "children"> & {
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
}): React.JSX.Element;
declare namespace TableGroupRow {
    var displayName: string;
}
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
declare function TableLoadingRows({ columns, rows, selectable, actionSlots, label }: {
    /** One entry per body column, or a count of plain text columns. */
    columns: number | readonly TableLoadingColumn[];
    rows?: number;
    selectable?: boolean;
    /** Adds a TableActionsCell tail with this many action slots. */
    actionSlots?: number;
    /** Announced while loading, naming what loads, such as Loading secrets. DataTable announces its own. */
    label?: string;
}): React.JSX.Element[];
export type RowAction = {
    label: string;
    icon: IconSource;
    disabledReason?: string;
    /** Shows the button's spinner and blocks it while the action runs. */
    loading?: boolean;
} & ({
    onSelect: () => void;
    menu?: never;
} | {
    /** Menu items the action opens instead of running onSelect, such as one item per environment. Inline it opens a menu from the button; folded into More or in RowContextMenu it is a submenu. */
    menu: React.ReactNode;
    onSelect?: never;
});
export type UpToThree<T> = readonly [] | readonly [T] | readonly [T, T] | readonly [T, T, T];
export type RowActionList = UpToThree<RowAction>;
declare function RowActions({ label, inline: inlineActions, menu: moreMenu, menuLabel, menuDisabledReason: moreDisabledReason, lazy, folded, open, defaultOpen, onOpenChange, onMenuCloseAutoFocus, className, ref, ...props }: Omit<React.ComponentProps<"div">, "children"> & {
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
}): React.JSX.Element;
declare namespace RowActions {
    var displayName: string;
}
/**
 * Opens a row's actions as a right-click menu on the whole row: the inline actions first, then the
 * More menu items after a separator, from the same nodes RowActions renders. Shift+F10 and the Menu key
 * open it on a focused row; inputs and editable cells keep the browser's own menu.
 */
declare function RowContextMenu({ label, inline, menu, menuDisabledReason, children }: {
    label: string;
    inline?: RowActionList;
    menu?: React.ReactNode;
    menuDisabledReason?: string;
    children: React.ReactElement<React.ComponentProps<"tr">>;
}): React.JSX.Element;
declare namespace RowContextMenu {
    var displayName: string;
}
declare const rowActionSlots: (inline: number, menu: boolean) => number;
export { EditableCell, rowActionSlots, RowActions, RowContextMenu, Table, TableActionsCell, TableActionsHead, TableBody, TableCaption, TableCell, TableFooter, TableGroupRow, TableHead, TableHeadButton, TableHeader, TableLoadingRows, TableRow, TableRowActions, TableRows, TableRowIndicators };
