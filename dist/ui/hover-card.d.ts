import * as React from "react";
import { HoverCard as HoverCardPrimitive } from "radix-ui";
declare function HoverCard({ ...props }: React.ComponentProps<typeof HoverCardPrimitive.Root>): React.JSX.Element;
declare function HoverCardTrigger({ ref, ...props }: React.ComponentProps<typeof HoverCardPrimitive.Trigger>): React.JSX.Element;
declare namespace HoverCardTrigger {
    var displayName: string;
}
declare function HoverCardContent({ className, collisionPadding, align, sideOffset, width, flush, ref, children, ...props }: React.ComponentProps<typeof HoverCardPrimitive.Content> & {
    /** default is size-popover; sm and md are size-sheet-sm and size-sheet-md, for a table or raw payload; content fits its content up to size-dialog-wide. Every width shrinks to the space available. */
    width?: "default" | "sm" | "md" | "content";
    /**
     * Drops the padding so the content reaches the edges. Defaults to on when a DataTable or Table is
     * the only content, and off otherwise; false keeps the padding around a lone table. Name a flush
     * hover card that has no title with aria-label.
     */
    flush?: boolean;
}): React.JSX.Element;
declare namespace HoverCardContent {
    var displayName: string;
}
export { HoverCard, HoverCardContent, HoverCardTrigger };
