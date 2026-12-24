import * as React from "react";
import { type IconSource } from "./icon";
export interface FileTreeNode {
    id: string;
    name: string;
    type?: "file" | "folder";
    children?: readonly FileTreeNode[];
    meta?: React.ReactNode;
    icon?: IconSource;
    disabled?: boolean;
    /** Keeps the row usable but reads it as inactive, such as one a preview leaves unchanged. */
    muted?: boolean;
    label?: string;
}
export interface FileTreeProps {
    items: readonly FileTreeNode[];
    label: string;
    expanded?: readonly string[];
    defaultExpanded?: readonly string[];
    onExpandedChange?: (ids: string[]) => void;
    selected?: string | null;
    defaultSelected?: string | null;
    onSelect?: (id: string, node: FileTreeNode) => void;
    selectable?: "all" | "files" | "folders" | "none";
    foldersOnly?: boolean;
    size?: "sm" | "md";
    maxHeight?: number;
    truncate?: "middle" | "end";
    empty?: React.ReactNode;
    /**
     * A checkbox on every row, for picking many. Checking a folder checks it and every row under it
     * that isn't disabled; a folder with only some of those checked reads as mixed. Rows under a
     * disabled folder can't be checked. A click, Enter or Space checks the row instead of selecting it.
     */
    checkable?: boolean;
    checkedIds?: readonly string[];
    defaultCheckedIds?: readonly string[];
    onCheckedChange?: (ids: string[]) => void;
    /**
     * Renders only the rows near the visible part of whatever scrolls the tree: the tree itself with
     * maxHeight, otherwise the scroll area or page around it. Unset, a tree showing more than 100 rows
     * is windowed and looks the same, without the expand and collapse motion. false renders every
     * row; true windows at any size.
     */
    virtual?: boolean;
    /** Buttons at the end of a row, shown while the row is hovered, focused or selected. */
    renderActions?: (node: FileTreeNode) => React.ReactNode;
    /** ContextMenuItem elements for a row's right-click and Shift+F10 menu. */
    renderContextMenu?: (node: FileTreeNode) => React.ReactNode;
    /** The row whose name is being edited in place. F2 starts it when onRename is set. */
    renaming?: string | null;
    onRenamingChange?: (id: string | null) => void;
    /** Called with a changed, non-empty name. Return a message to keep editing and show it. */
    onRename?: (id: string, name: string, node: FileTreeNode) => string | void | Promise<string | void>;
}
export declare function FileTree({ items, label, expanded, defaultExpanded, onExpandedChange, selected, defaultSelected, onSelect, selectable, foldersOnly, size, maxHeight, truncate, empty, renderActions, renderContextMenu, renaming, onRenamingChange, onRename, checkable, checkedIds, defaultCheckedIds, onCheckedChange, virtual }: FileTreeProps): React.JSX.Element;
