"use client";

import * as React from "react";
import { HoverCard as HoverCardPrimitive } from "radix-ui";

import { overlayCollisionPadding, useCollisionBoundary, usePortalContainer } from "../scope";

import { FrameScope } from "../lib/frame-context";
import { cn } from "../lib/utils";
import { EmptySurface } from "./empty";

import menu from "./menu.module.css";

function HoverCard({ ...props }: React.ComponentProps<typeof HoverCardPrimitive.Root>) {
  return <HoverCardPrimitive.Root data-slot="hover-card" {...props} />;
}

function HoverCardTrigger({
  ref,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  return <HoverCardPrimitive.Trigger ref={ref} data-slot="hover-card-trigger" {...props} />;
}
HoverCardTrigger.displayName = "HoverCardTrigger";

function HoverCardContent({
  className,
  collisionPadding = overlayCollisionPadding,
  align = "center",
  sideOffset = 4,
  width = "default",
  flush,
  ref,
  children,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Content> & {
  /** default is size-popover; sm and md are size-sheet-sm and size-sheet-md, for a table or raw payload; content fits its content up to size-dialog-wide. Every width shrinks to the space available. */
  width?: "default" | "sm" | "md" | "content";
  /**
   * Drops the padding so the content reaches the edges. Defaults to on when a DataTable or Table is
   * the only content, and off otherwise; false keeps the padding around a lone table. Name a flush
   * hover card that has no title with aria-label.
   */
  flush?: boolean;
}) {
  return (
    <HoverCardPrimitive.Portal container={usePortalContainer()} data-slot="hover-card-portal">
      <HoverCardPrimitive.Content
        ref={ref}
        data-slot="hover-card-content"
        data-width={width}
        data-flush={flush}
        collisionPadding={collisionPadding}
        collisionBoundary={useCollisionBoundary()}
        align={align}
        sideOffset={sideOffset}
        className={cn("z-50", menu.surface, menu.card, menu.motion, className)}
        {...props}
      >
        <FrameScope framed={false}>
          <EmptySurface>{children}</EmptySurface>
        </FrameScope>
      </HoverCardPrimitive.Content>
    </HoverCardPrimitive.Portal>
  );
}
HoverCardContent.displayName = "HoverCardContent";

export { HoverCard, HoverCardContent, HoverCardTrigger };
