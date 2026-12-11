import * as React from "react";
/** Whether the nearest Dialog, Sheet or AlertDialog root is open and modal, so its scrim knows when to show. */
export declare const ScrimStateContext: React.Context<{
    open: boolean;
    modal: boolean;
}>;
/** For a surface that portals outside its modal layer, such as a popover, so menus in it do not count on that layer to hold them modal. */
export declare const outsideModalLayer: {
    open: boolean;
    modal: boolean;
};
/**
 * A menu inside a modal layer stays non-modal, because a modal menu brings Radix's scroll lock back,
 * and acts modal through the layers open when it opened instead: while it is open their content
 * ignores the pointer, so a press anywhere outside the menu lands on a scrim, and the layer does not
 * dismiss for that press. A layer opened above the menu later stays interactive.
 */
export declare function holdMenuInModal(): () => void;
/** Whether the press now dismissing a modal layer began while one of its menus was open, so it only closes the menu. */
export declare const pressClosedMenu: () => boolean;
/** The backdrop of a modal Dialog, Sheet or AlertDialog, in place of Radix's overlay and its scroll lock. */
export declare function ModalScrim(props: React.ComponentProps<"div">): React.JSX.Element | null;
