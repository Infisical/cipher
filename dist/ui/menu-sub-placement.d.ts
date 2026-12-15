import * as React from "react";
type Padding = number | Partial<Record<"top" | "right" | "bottom" | "left", number>>;
type Offsets = {
    sideOffset: number;
    alignOffset: number;
};
/**
 * Radix opens a submenu beside its trigger and only flips sides, so where neither side has room it
 * keeps the preferred one and runs off the edge. This measures the panel as it opens and on resize and,
 * only then, offsets it to sit below its trigger, over the parent menu and inside the boundary. Left arrow and
 * Escape still close it back to the trigger.
 */
export declare function useSubPlacement<T extends HTMLElement>(forwardedRef: React.Ref<T> | undefined, { sideOffset, alignOffset, collisionPadding }: Offsets & {
    collisionPadding: Padding;
}): {
    ref: (element: T | null) => (() => void) | undefined;
    sideOffset: number;
    alignOffset: number;
};
export {};
