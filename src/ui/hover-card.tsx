"use client";

import * as React from "react";
import { HoverCard as HoverCardPrimitive } from "radix-ui";
import { useComposedRefs } from "radix-ui/internal";

import { useIsMobile } from "../hooks/use-mobile";

import { overlayCollisionPadding, useCollisionBoundary, usePortalContainer } from "../scope";

import { FrameScope } from "../lib/frame-context";
import { useControllableState } from "../lib/use-controllable-state";
import { cn } from "../lib/utils";
import { EmptySurface } from "./empty";
import { MobileDrawer, type MobileDrawerProps } from "./mobile-drawer";

import menu from "./menu.module.css";

type HoverCardRootProps = React.ComponentProps<typeof HoverCardPrimitive.Root>;

/** Set only while the card is a drawer: mobile="drawer" and below the mobile breakpoint. */
const HoverCardDrawerContext = React.createContext<{
  id: string;
  title: React.ReactNode;
  open: boolean;
  setOpen: (open: boolean) => void;
  trigger: React.RefObject<HTMLAnchorElement | null>;
} | null>(null);

function DrawerHoverCard({
  title,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: HoverCardRootProps & { title: React.ReactNode }) {
  const narrow = useIsMobile();
  const id = React.useId();
  const trigger = React.useRef<HTMLAnchorElement | null>(null);
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange
  });
  return (
    <HoverCardDrawerContext value={narrow ? { id, title, open, setOpen, trigger } : null}>
      <HoverCardPrimitive.Root
        data-slot="hover-card"
        {...props}
        open={open && !narrow}
        onOpenChange={(next) => {
          if (!narrow) setOpen(next);
        }}
      />
    </HoverCardDrawerContext>
  );
}

/**
 * With mobile="drawer", HoverCardContent opens in a bottom drawer below 768px when the trigger is
 * pressed, and hover and focus don't open it. Make the trigger a button, since a link would navigate
 * on the same press. The content's className, style, width and placement props don't reach the drawer.
 */
function HoverCard({ mobile, mobileTitle, ...props }: HoverCardRootProps & MobileDrawerProps) {
  if (mobile === "drawer") return <DrawerHoverCard title={mobileTitle} {...props} />;
  return (
    <HoverCardDrawerContext value={null}>
      <HoverCardPrimitive.Root data-slot="hover-card" {...props} />
    </HoverCardDrawerContext>
  );
}

function HoverCardTrigger({
  ref,
  onClick,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  const drawer = React.useContext(HoverCardDrawerContext);
  const setRefs = useComposedRefs(ref, drawer?.trigger);
  return (
    <HoverCardPrimitive.Trigger
      ref={setRefs}
      data-slot="hover-card-trigger"
      {...(drawer && {
        "aria-haspopup": "dialog",
        "aria-expanded": drawer.open,
        "aria-controls": drawer.open ? drawer.id : undefined,
        "data-state": drawer.open ? "open" : "closed"
      })}
      {...props}
      onClick={
        drawer
          ? (event) => {
              onClick?.(event);
              if (!event.defaultPrevented) drawer.setOpen(!drawer.open);
            }
          : onClick
      }
    />
  );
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
  const drawer = React.useContext(HoverCardDrawerContext);
  const container = usePortalContainer();
  const boundary = useCollisionBoundary();
  if (drawer) {
    const {
      side,
      alignOffset,
      avoidCollisions,
      sticky,
      hideWhenDetached,
      arrowPadding,
      updatePositionStrategy,
      collisionBoundary,
      style,
      ...drawerProps
    } = props;
    return (
      <MobileDrawer
        id={drawer.id}
        {...drawerProps}
        ref={ref}
        title={drawer.title}
        open={drawer.open}
        onOpenChange={drawer.setOpen}
        trigger={drawer.trigger}
      >
        {children}
      </MobileDrawer>
    );
  }
  return (
    <HoverCardPrimitive.Portal container={container} data-slot="hover-card-portal">
      <HoverCardPrimitive.Content
        ref={ref}
        data-slot="hover-card-content"
        data-width={width}
        data-flush={flush}
        collisionPadding={collisionPadding}
        collisionBoundary={boundary}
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
