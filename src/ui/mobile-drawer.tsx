"use client";

import * as React from "react";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from "./sheet";

import overlay from "./overlay.module.css";

/**
 * mobile="drawer" opens the panel in a bottom drawer below the mobile breakpoint (768px) instead of
 * anchoring it to the trigger. The drawer has its own header with mobileTitle and a close button, so
 * mobileTitle is required and names the dialog.
 */
type MobileDrawerProps =
  | { mobile?: undefined; mobileTitle?: undefined }
  | { mobile: "drawer"; mobileTitle: React.ReactNode };

/**
 * The bottom drawer behind mobile="drawer" on Popover and HoverCard. Use a Sheet for a standalone
 * drawer. The title always names it: an aria-labelledby on the anchored panel can point at a
 * PopoverTitle that doesn't render here.
 */
function MobileDrawer({
  title,
  open,
  onOpenChange,
  trigger,
  children,
  onOpenAutoFocus,
  onCloseAutoFocus,
  "aria-label": _label,
  "aria-labelledby": _labelledBy,
  ...props
}: Omit<
  React.ComponentPropsWithRef<typeof SheetContent>,
  "title" | "side" | "size" | "className" | "style"
> & {
  title: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: React.RefObject<HTMLElement | null>;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        aria-describedby={undefined}
        {...props}
        side="bottom"
        className={overlay.mobileDrawer}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <SheetBody>{children}</SheetBody>
      </SheetContent>
    </Sheet>
  );
}

export { MobileDrawer, type MobileDrawerProps };
