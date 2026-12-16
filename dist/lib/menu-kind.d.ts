import * as React from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
/** Which menu a shared item renders in, so the DropdownMenu items also render inside a ContextMenu. */
export declare const MenuKindContext: React.Context<"context" | "dropdown">;
/** Whether menus here open inside a Cipher modal layer, which holds them modal while they are open. */
export declare const MenuInLayerContext: React.Context<boolean>;
/** The modal value a menu inherits, sampled each time it opens: by the trigger, by a controlled `open` prop, or on mount when it mounts open. Call `onOpenChange` from the Root's handler. */
export declare function useInheritedModal(modal: boolean | undefined, open: boolean | undefined, defaultOpen: boolean | undefined): readonly [boolean, (next: boolean) => void, boolean];
/** The Radix primitives for the menu an item sits in. Both share the same Menu parts and props. */
export declare const useMenuPrimitive: () => typeof DropdownMenuPrimitive;
/** True while a row action closes its menu through the row's select path, so the row's own handlers and a radio group's value change skip that synthetic select. */
export declare const rowActionClose: {
    active: boolean;
};
