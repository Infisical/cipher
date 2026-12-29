import * as React from "react";
import { type IconSource } from "./icon";
export interface FloatingAction {
    label: string;
    icon?: IconSource;
    /** Not needed on an action that only opens its items. */
    onClick?: () => void;
    /** Turns the action into a menu of related actions, such as Copy with "To clipboard" and "To another folder". In More the items are listed on their own, so each label must read alone. */
    items?: readonly Omit<FloatingAction, "items">[];
    danger?: boolean;
    disabled?: boolean;
    /** Blocks the action and says why, as Button disabledReason: it stays focusable, the reason shows in a tooltip on hover and keyboard focus and is its accessible description. In More it is the item's description. */
    disabledReason?: string;
    /** With disabledReason: the one step that lifts the block, such as "Deselect folders". The reason and this button then show in a popover that opens on hover, click, tap, Enter and Space, since a tooltip cannot hold a control. In More it is listed as its own item under the blocked one. */
    disabledFix?: {
        label: string;
        icon?: IconSource;
        onClick: () => void;
    };
    loading?: boolean;
    /** A key the page binds to this action, such as "mod+S" for a save. It shows with the label in a tooltip on hover and keyboard focus; the page still listens for the key itself. */
    shortcut?: string;
}
export type FloatingActionBarProps = {
    count: number;
    total?: number;
    onSelectAll?: () => void;
    /** Replaces "Select all {total}", such as "Select first 1,000" when the server caps a bulk selection. */
    selectAllLabel?: string;
    /** Select all is fetching the rest of the rows: the button shows a spinner and ignores clicks, as an action's loading does. */
    selectAllLoading?: boolean;
    actions?: readonly FloatingAction[];
    moreActions?: readonly FloatingAction[];
    onClear: () => void;
    /** Names the clear button, "Clear selection" by default. A bar that counts something else says what clearing does, such as "Discard changes". */
    clearLabel?: string;
    noun?: string;
    /** Shown in a tooltip on the count, on hover and keyboard focus, such as a breakdown of what the count covers. */
    countDetail?: React.ReactNode;
    label?: string;
    className?: string;
};
export declare const FloatingActionBar: ({ count, total, onSelectAll, selectAllLabel, selectAllLoading, actions: given, moreActions, onClear, clearLabel, noun, countDetail, label, className }: FloatingActionBarProps) => React.JSX.Element;
