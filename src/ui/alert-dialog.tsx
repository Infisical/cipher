"use client";

import * as React from "react";
import { AlertDialog as AlertDialogPrimitive } from "radix-ui";

import { usePortalContainer } from "../scope";
import { EmptySurface } from "./empty";
import { Button } from "./button";
import { Icon, type IconSource } from "./icon";
import { Input } from "./input";
import { writeClipboard } from "./sensitive-editor";
import { toast } from "./sonner";

import { FrameScope } from "../lib/frame-context";
import { ModalScrim, ScrimStateContext } from "../lib/modal-scrim";
import { OverlayPendingContext, useDismissGuard, useOverlayPending } from "../lib/overlay-pending";
import { splitOverlaySections } from "../lib/overlay-sections";
import { useToastFooterReserve } from "../lib/toast-footer-reserve";
import { useOwnedEscape } from "../lib/use-owned-escape";
import { cn } from "../lib/utils";

import overlay from "./overlay.module.css";

const OpeningContext = React.createContext<{
  current: () => number;
  close: (opening: number) => void;
}>({ current: () => 0, close: () => {} });
const ConfirmContext = React.createContext<{ ready: boolean; reason?: string }>({ ready: true });
const PendingClaimContext = React.createContext<(delta: number) => void>(() => {});
const ToneContext = React.createContext<{
  tone?: "danger" | "neutral";
  claimMedia: (claimed: boolean) => void;
}>({ claimMedia: () => {} });

function AlertDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange]
  );
  const open = openProp ?? uncontrolledOpen;
  const openRef = React.useRef(open);
  const openingRef = React.useRef(0);
  const setOpenRef = React.useRef(setOpen);
  React.useLayoutEffect(() => {
    openRef.current = open;
    setOpenRef.current = setOpen;
  });
  React.useLayoutEffect(() => {
    if (open) openingRef.current += 1;
  }, [open]);
  const opening = React.useMemo(
    () => ({
      current: () => openingRef.current,
      close: (started: number) => {
        if (openRef.current && openingRef.current === started) setOpenRef.current(false);
      }
    }),
    []
  );
  return (
    <OpeningContext value={opening}>
      <ScrimStateContext value={{ open, modal: true }}>
        <AlertDialogPrimitive.Root
          data-slot="alert-dialog"
          open={open}
          onOpenChange={setOpen}
          {...props}
        />
      </ScrimStateContext>
    </OpeningContext>
  );
}

function AlertDialogTrigger({
  ref,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return <AlertDialogPrimitive.Trigger ref={ref} data-slot="alert-dialog-trigger" {...props} />;
}
AlertDialogTrigger.displayName = "AlertDialogTrigger";

function AlertDialogPortal({
  children,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return (
    <AlertDialogPrimitive.Portal
      container={usePortalContainer()}
      data-slot="alert-dialog-portal"
      {...props}
    >
      <FrameScope framed={false}>
        <EmptySurface>{children}</EmptySurface>
      </FrameScope>
    </AlertDialogPrimitive.Portal>
  );
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <ModalScrim
      data-slot="alert-dialog-overlay"
      className={cn("z-50", overlay.scrim, className)}
      {...props}
    />
  );
}
AlertDialogOverlay.displayName = "AlertDialogOverlay";

function AlertDialogContent({
  className,
  size = "default",
  tone,
  icon,
  confirmText,
  pending = false,
  onEscapeKeyDown,
  children,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content> & {
  size?: "default" | "sm";
  /** danger shows a bad-tone lead tile (trash unless icon or AlertDialogMedia is given); neutral and unset show no automatic tile. */
  tone?: "danger" | "neutral";
  icon?: IconSource;
  /** The exact text the person types before the action enables. */
  confirmText?: string;
  /** While true, Escape and Cancel are blocked, so an in-flight action cannot be abandoned. An AlertDialogAction with loading sets this for you. */
  pending?: boolean;
} & { ref?: React.Ref<React.ComponentRef<typeof AlertDialogPrimitive.Content>> }) {
  const escape = useOwnedEscape(ref, onEscapeKeyDown);
  const [loadingActions, setLoadingActions] = React.useState(0);
  const claimPending = React.useCallback(
    (delta: number) => setLoadingActions((count) => count + delta),
    []
  );
  const busy = pending || loadingActions > 0;
  const guard = useDismissGuard(busy, { onEscapeKeyDown: escape.onEscapeKeyDown });
  const { open } = React.useContext(ScrimStateContext);
  const [typed, setTyped] = React.useState("");
  React.useLayoutEffect(() => {
    setTyped("");
  }, [open, confirmText]);
  const [hasMedia, setHasMedia] = React.useState(false);
  const toneValue = React.useMemo(() => ({ tone, claimMedia: setHasMedia }), [tone]);
  const fieldId = React.useId();
  const field = confirmText !== undefined && (
    <div key="confirm-field" data-slot="alert-dialog-confirm" className="flex flex-col gap-1.5">
      <p className="m-0 text-sm">
        <label htmlFor={fieldId}>
          Type<span className="sr-only"> {confirmText} to confirm</span>
        </label>{" "}
        <button
          type="button"
          aria-label={`Copy ${confirmText}`}
          className="max-w-full rounded-xs text-left font-mono [overflow-wrap:anywhere] underline decoration-dotted underline-offset-2 hover:decoration-solid"
          onClick={() =>
            writeClipboard(confirmText).then(
              () => toast.success("Copied"),
              () => toast.error("Couldn't copy. Select the text and copy it instead.")
            )
          }
        >
          {confirmText}
        </button>{" "}
        <span aria-hidden="true">to confirm</span>
      </p>
      <Input
        id={fieldId}
        mono
        autoComplete="off"
        spellCheck={false}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229)
            return;
          event.preventDefault();
          if (busy || typed !== confirmText) return;
          event.currentTarget
            .closest("[data-slot=alert-dialog-content]")
            ?.querySelector<HTMLElement>("[data-slot=alert-dialog-action]")
            ?.click();
        }}
      />
    </div>
  );
  const parts = React.Children.toArray(children);
  const footerAt = parts.findIndex(
    (child) => React.isValidElement(child) && child.type === AlertDialogFooter
  );
  if (field) parts.splice(footerAt < 0 ? parts.length : footerAt, 0, field);
  const sections = splitOverlaySections(
    [
      !hasMedia && (icon || tone === "danger") && (
        <AlertDialogMedia key="auto-media" data-auto="">
          <Icon icon={icon ?? "trash"} size={20} />
        </AlertDialogMedia>
      ),
      ...parts
    ],
    { header: AlertDialogHeader, footer: AlertDialogFooter }
  );
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        ref={escape.ref}
        data-slot="alert-dialog-content"
        data-cipher-layer=""
        data-sections={sections ? "" : undefined}
        data-size={size}
        data-tone={tone}
        aria-busy={busy || undefined}
        className={cn(
          "group/alert-dialog-content z-50 data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm",
          overlay.pop,
          overlay.dialog,
          className
        )}
        {...props}
        onOpenAutoFocus={(event) => {
          props.onOpenAutoFocus?.(event);
          if (confirmText === undefined || event.defaultPrevented) return;
          event.preventDefault();
          document.getElementById(fieldId)?.focus();
        }}
        onEscapeKeyDown={guard.onEscapeKeyDown}
      >
        <OverlayPendingContext value={busy}>
          <PendingClaimContext value={claimPending}>
            <ConfirmContext
              value={{
                ready: confirmText === undefined || typed === confirmText,
                reason: `Type ${confirmText} to confirm`
              }}
            >
              <ToneContext value={toneValue}>
                {sections ? (
                  <>
                    {sections.scroll.length > 0 && (
                      <div
                        data-slot="alert-dialog-scroll"
                        data-scroll-fade="y"
                        data-before-footer={sections.footer.length > 0 || undefined}
                      >
                        {sections.scroll}
                      </div>
                    )}
                    {sections.footer}
                  </>
                ) : (
                  <div data-slot="overlay-scroll" data-scroll-fade="y">
                    {!hasMedia && (icon || tone === "danger") && (
                      <AlertDialogMedia data-auto="">
                        <Icon icon={icon ?? "trash"} size={20} />
                      </AlertDialogMedia>
                    )}
                    {parts}
                  </div>
                )}
              </ToneContext>
            </ConfirmContext>
          </PendingClaimContext>
        </OverlayPendingContext>
      </AlertDialogPrimitive.Content>
    </AlertDialogPortal>
  );
}
AlertDialogContent.displayName = "AlertDialogContent";

function AlertDialogHeader({ className, ref, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      ref={ref}
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-1.5 text-left", className)}
      {...props}
    />
  );
}
AlertDialogHeader.displayName = "AlertDialogHeader";

function AlertDialogFooter({ className, ref, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      ref={useToastFooterReserve(ref)}
      data-slot="alert-dialog-footer"
      className={cn(
        "flex flex-col-reverse group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  );
}
AlertDialogFooter.displayName = "AlertDialogFooter";

function AlertDialogMedia({ className, ref, ...props }: React.ComponentProps<"div">) {
  const { tone, claimMedia } = React.useContext(ToneContext);
  const auto = (props as { "data-auto"?: string })["data-auto"] !== undefined;
  React.useLayoutEffect(() => {
    if (auto) return undefined;
    claimMedia(true);
    return () => claimMedia(false);
  }, [auto, claimMedia]);
  return (
    <div
      ref={ref}
      data-slot="alert-dialog-media"
      data-tone={tone ?? "neutral"}
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center *:[svg:not([class*='size-'])]:size-5",
        className
      )}
      {...props}
    />
  );
}
AlertDialogMedia.displayName = "AlertDialogMedia";

function AlertDialogTitle({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      ref={ref}
      data-slot="alert-dialog-title"
      className={cn("", className)}
      {...props}
    />
  );
}
AlertDialogTitle.displayName = "AlertDialogTitle";

function AlertDialogDescription({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      ref={ref}
      data-slot="alert-dialog-description"
      className={cn(
        "text-muted-foreground text-balance md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  );
}
AlertDialogDescription.displayName = "AlertDialogDescription";

function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  asChild,
  disabled,
  disabledReason,
  loading,
  onClick,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Action> &
  Pick<React.ComponentPropsWithoutRef<typeof Button>, "variant" | "size"> & {
    /** Button's loading: the spinner takes the label's place at the same width and the action stays focusable but cannot fire again. With asChild the composed child gets the same guard, aria-busy and aria-disabled; pass loading to the child too for the spinner. While true, the dialog is pending (Escape and Cancel blocked). Passing loading at all, even false, means the host closes the dialog: a click runs onClick and does not close it. Without loading, an onClick that returns a Promise is loading until it settles: the dialog closes when it resolves, unless onClick called preventDefault or the dialog was closed or reopened meanwhile, and stays open when it rejects. */
    loading?: boolean;
    /** Button's disabledReason: blocks the action and says why in a tooltip. Without it, a type-to-confirm dialog explains what to type until it matches. Ignored with asChild. */
    disabledReason?: string;
    ref?: React.Ref<React.ComponentRef<typeof AlertDialogPrimitive.Action>>;
  }) {
  const { ready, reason: confirmReason } = React.useContext(ConfirmContext);
  const claimPending = React.useContext(PendingClaimContext);
  const opening = React.useContext(OpeningContext);
  const [settling, setSettling] = React.useState(false);
  const busy = loading ?? settling;
  React.useLayoutEffect(() => {
    if (!busy) return undefined;
    claimPending(1);
    return () => claimPending(-1);
  }, [busy, claimPending]);
  const handleClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
    if (loading !== undefined || settling) {
      event.preventDefault();
      if (!busy) onClick?.(event);
      return;
    }
    const started = opening.current();
    const result: unknown = onClick?.(event);
    if (!(result instanceof Promise)) return;
    const hostKeepsOpen = event.defaultPrevented;
    event.preventDefault();
    setSettling(true);
    result.then(
      () => {
        setSettling(false);
        if (!hostKeepsOpen) opening.close(started);
      },
      (error: unknown) => {
        setSettling(false);
        throw error;
      }
    );
  };
  if (asChild) {
    const { onClickCapture, onPointerDownCapture, onKeyDownCapture, ...rest } = props;
    const block = (event: React.SyntheticEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };
    return (
      <AlertDialogPrimitive.Action
        ref={ref}
        asChild
        data-slot="alert-dialog-action"
        className={className}
        disabled={disabled || !ready}
        {...rest}
        aria-busy={busy || rest["aria-busy"] || undefined}
        aria-disabled={busy || rest["aria-disabled"] || undefined}
        onClick={handleClick}
        onClickCapture={(event) => (busy ? block(event) : onClickCapture?.(event))}
        onPointerDownCapture={(event) => (busy ? block(event) : onPointerDownCapture?.(event))}
        onKeyDownCapture={(event) =>
          busy && (event.key === "Enter" || event.key === " ")
            ? block(event)
            : onKeyDownCapture?.(event)
        }
      />
    );
  }
  return (
    <Button
      variant={variant}
      size={size}
      disabled={disabled}
      disabledReason={disabledReason || (ready ? undefined : confirmReason)}
      loading={loading ?? (settling || undefined)}
      asChild
    >
      <AlertDialogPrimitive.Action
        ref={ref}
        data-slot="alert-dialog-action"
        className={cn(className)}
        onClick={handleClick}
        {...props}
      />
    </Button>
  );
}
AlertDialogAction.displayName = "AlertDialogAction";

function AlertDialogCancel({
  className,
  variant = "ghost",
  size = "default",
  asChild,
  disabled,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Cancel> &
  Pick<React.ComponentPropsWithoutRef<typeof Button>, "variant" | "size"> & {
    ref?: React.Ref<React.ComponentRef<typeof AlertDialogPrimitive.Cancel>>;
  }) {
  const pending = useOverlayPending();
  if (asChild)
    return (
      <AlertDialogPrimitive.Cancel
        ref={ref}
        asChild
        data-slot="alert-dialog-cancel"
        className={className}
        disabled={disabled || pending}
        {...props}
      />
    );
  return (
    <Button
      variant={variant}
      size={size}
      disabled={disabled}
      disabledReason={pending ? "Wait for the action to finish" : undefined}
      asChild
    >
      <AlertDialogPrimitive.Cancel
        ref={ref}
        data-slot="alert-dialog-cancel"
        className={cn(className)}
        {...props}
      />
    </Button>
  );
}
AlertDialogCancel.displayName = "AlertDialogCancel";

function DiscardChangesAlertDialog({
  open,
  onOpenChange,
  onDiscard,
  title = "Discard changes?",
  description = "Your changes will be lost.",
  onCloseAutoFocus
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDiscard: () => void;
  title?: string;
  description?: string;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent tone="danger" icon="alert" onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onDiscard}>
            Discard
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
DiscardChangesAlertDialog.displayName = "DiscardChangesAlertDialog";

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
  DiscardChangesAlertDialog
};
