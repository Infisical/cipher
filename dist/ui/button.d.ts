import * as React from "react";
import { type VariantProps } from "class-variance-authority";
import { type IconSource } from "./icon";
declare const buttonVariants: (props?: ({
    variant?: "accent" | "bare" | "danger-ghost" | "default" | "destructive" | "ghost" | "link" | "outline" | "primary" | "secondary" | "success" | null | undefined;
    size?: "default" | "icon" | "icon-lg" | "icon-row" | "icon-sm" | "icon-xs" | "lg" | "md" | "sm" | "xs" | null | undefined;
} & import("class-variance-authority/types").ClassProp) | undefined) => string;
declare function Button({ className, variant, size, asChild, loading: loadingProp, loadingLabel, icon, iconRight, iconOnly: iconOnlyProp, selected, disabledReason, cornerBadge, layout, underline, applied, edited, children, onClickCapture, onPointerDownCapture, onKeyDownCapture, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, style, type, ref, ...props }: React.ComponentPropsWithoutRef<"button"> & VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
    /** Text shown beside the spinner while loading, replacing the label, so the button's name says what is happening ("Saving"). Without it the label fades into a centered spinner. */
    loadingLabel?: string;
    icon?: IconSource;
    iconRight?: IconSource;
    iconOnly?: boolean;
    selected?: boolean;
    /** Disables the action and says why: it stays focusable, shows the reason in a tooltip and exposes it as the accessible description. Use it instead of disabled, which says nothing about why. */
    disabledReason?: string;
    /** A small Badge pinned to the top-right corner, straddling the border. It is part of the accessible name and never changes the button's size or hit area. On an icon-only button it sits on the corner itself, clear of the icon, so a Count can show a number such as how many columns are visible. */
    cornerBadge?: React.ReactNode;
    /** trigger: the label sits at the start and truncates and a chevron (iconRight, chev-down by default) sits at the end, with SelectTrigger's padding, for a Button that opens a menu, popover or picker. */
    layout?: "trigger";
    /** For variant link: always (the default) keeps the underline at rest; hover draws it only on hover and keyboard focus, for a record name in a table row; dotted keeps a dotted underline at rest, for a value with more behind it on hover, such as a cost with its breakdown in a tooltip. */
    underline?: "always" | "hover" | "dotted";
    /** A square dot on an icon-only trigger whose search or filter is in effect. To show a number instead, such as how many columns are visible, pass a Count as cornerBadge and repeat it in the label and tooltip. */
    applied?: boolean;
    /** A square accent dot after the label while the value on screen differs from what was saved, such as a view picker whose filters changed. It is exposed as the accessible description ("Edited"), so it survives an aria-label. */
    edited?: boolean;
} & {
    ref?: React.Ref<React.ComponentRef<"button">>;
}): React.JSX.Element;
declare namespace Button {
    var displayName: string;
}
export { Button, buttonVariants };
