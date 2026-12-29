import * as React from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { type IconSource } from "./icon";
declare function DropdownMenu({ modal, onOpenChange, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Root>): React.JSX.Element;
declare function DropdownMenuPortal({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>): React.JSX.Element;
declare function DropdownMenuTrigger({ className, asChild, children, ref, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>): React.JSX.Element;
declare namespace DropdownMenuTrigger {
    var displayName: string;
}
declare function DropdownMenuContent({ className, children, collisionPadding, align, sideOffset, onCloseAutoFocus, ref, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Content>): React.JSX.Element;
declare namespace DropdownMenuContent {
    var displayName: string;
}
declare function DropdownMenuGroup({ ref, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Group>): React.JSX.Element;
declare namespace DropdownMenuGroup {
    var displayName: string;
}
type DropdownMenuItemAction = {
    /** The accessible name. Name the row too when the action alone is ambiguous ("Delete Expiring in 30 days"). */
    label: string;
    icon: IconSource;
    variant?: "default" | "destructive";
    /** Runs on click, Enter or Space. The menu then closes unless the handler calls event.preventDefault(). */
    onSelect: (event: React.MouseEvent<HTMLButtonElement>) => void;
};
declare function DropdownMenuItem({ className, inset, variant, description, disabledReason, disabledHint, actions, onSelect, onClick, onClickCapture, onAuxClickCapture, onKeyDown, onPointerLeave, children, ref, ...props }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean;
    variant?: "default" | "destructive";
    description?: React.ReactNode;
    /** Blocks the item and says why: it stays reachable by pointer and keyboard, shows the reason in a tooltip on hover, keyboard focus and tap, exposes it as the accessible description and never runs onSelect. The row keeps its description, or shows disabledHint in its place. */
    disabledReason?: string;
    /** A short line shown in place of the description while disabledReason applies, such as "Needs a connection". The full reason stays in the tooltip. */
    disabledHint?: React.ReactNode;
    /** Icon buttons at the end of the row, outside its select target, such as Share and Delete on a saved view. They show while the row is hovered or active, and always on touch screens. Right arrow moves from the row to them and Left arrow back; using one runs its onSelect, never the row's, and closes the menu. */
    actions?: DropdownMenuItemAction[];
} & {
    ref?: React.Ref<React.ComponentRef<typeof DropdownMenuPrimitive.Item>>;
}): string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | Iterable<React.ReactNode> | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | React.ReactPortal | null | undefined> | null | undefined;
declare namespace DropdownMenuItem {
    var displayName: string;
}
declare function DropdownMenuCheckboxItem({ className, children, description, checked, onCheckedChange, inset, actions, onSelect, onClick, onKeyDown, onPointerLeave, closeOnSelect, ref, ...props }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem> & {
    description?: React.ReactNode;
    closeOnSelect?: boolean;
    /** Icon buttons at the end of the row, as on DropdownMenuItem. Using one never toggles the item. */
    actions?: DropdownMenuItemAction[];
} & {
    inset?: boolean;
} & {
    ref?: React.Ref<React.ComponentRef<typeof DropdownMenuPrimitive.CheckboxItem>>;
}): string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | Iterable<React.ReactNode> | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | React.ReactPortal | null | undefined> | null | undefined;
declare namespace DropdownMenuCheckboxItem {
    var displayName: string;
}
declare function DropdownMenuRadioGroup({ ref, onValueChange, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>): React.JSX.Element;
declare namespace DropdownMenuRadioGroup {
    var displayName: string;
}
declare function DropdownMenuRadioItem({ className, children, description, inset, actions, onSelect, onClick, onKeyDown, onPointerLeave, closeOnSelect, ref, ...props }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem> & {
    description?: React.ReactNode;
    closeOnSelect?: boolean;
    /** Icon buttons at the end of the row, as on DropdownMenuItem, such as Share and Delete on the views of a view picker. Using one never changes the group's value. */
    actions?: DropdownMenuItemAction[];
} & {
    inset?: boolean;
} & {
    ref?: React.Ref<React.ComponentRef<typeof DropdownMenuPrimitive.RadioItem>>;
}): string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | Iterable<React.ReactNode> | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | React.ReactPortal | null | undefined> | null | undefined;
declare namespace DropdownMenuRadioItem {
    var displayName: string;
}
declare function DropdownMenuLabel({ className, inset, ref, ...props }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean;
} & {
    ref?: React.Ref<React.ComponentRef<typeof DropdownMenuPrimitive.Label>>;
}): React.JSX.Element;
declare namespace DropdownMenuLabel {
    var displayName: string;
}
declare function DropdownMenuSeparator({ className, ref, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>): React.JSX.Element;
declare namespace DropdownMenuSeparator {
    var displayName: string;
}
declare function DropdownMenuShortcut({ className, children, ref, ...props }: React.ComponentProps<"span">): React.JSX.Element;
declare namespace DropdownMenuShortcut {
    var displayName: string;
}
declare function DropdownMenuSub({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>): React.JSX.Element;
declare function DropdownMenuSubTrigger({ className, inset, children, ref, ...props }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    inset?: boolean;
} & {
    ref?: React.Ref<React.ComponentRef<typeof DropdownMenuPrimitive.SubTrigger>>;
}): React.JSX.Element;
declare namespace DropdownMenuSubTrigger {
    var displayName: string;
}
declare function DropdownMenuSubContent({ className, children, collisionPadding, sideOffset, alignOffset, ref, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>): React.JSX.Element;
declare namespace DropdownMenuSubContent {
    var displayName: string;
}
export { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, type DropdownMenuItemAction, DropdownMenuLabel, DropdownMenuPortal, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger };
