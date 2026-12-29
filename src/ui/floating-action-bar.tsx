import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { useActionBarHost } from "../lib/action-bar-host";
import { exit, snap, spring } from "../lib/motion";
import { isOwnedEscape } from "../lib/use-owned-escape";
import { cn } from "../lib/utils";
import { useCollisionBoundary, usePortalContainer, useToastLayer } from "../scope";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "./dropdown-menu";
import { Icon, type IconSource } from "./icon";
import { Popover, PopoverAnchor, PopoverContent } from "./popover";
import { Tooltip, TooltipText } from "./tooltip";
import { useActionBarReserve } from "./top-bar";

import styles from "./floating-action-bar.module.css";

export interface FloatingAction {
  label: string;
  icon?: IconSource;
  /** Not needed on an action that only opens its items. */
  onClick?: () => void;
  /** Turns the action into a menu of related actions, such as Copy with "To clipboard" and "To another folder". In More the items are listed on their own, so each label must read alone. */
  items?: readonly Omit<FloatingAction, "items">[];
  danger?: boolean;
  disabled?: boolean;
  /** Blocks the action and says why, as Button disabledReason: it stays focusable, the reason shows in a tooltip on hover and keyboard focus and is its accessible description. In More it is the item's description. */
  disabledReason?: string;
  /** With disabledReason: the one step that lifts the block, such as "Deselect folders". The reason and this button then show in a popover that opens on hover, click, tap, Enter and Space, since a tooltip cannot hold a control. In More it is listed as its own item under the blocked one. */
  disabledFix?: { label: string; icon?: IconSource; onClick: () => void };
  loading?: boolean;
  /** A key the page binds to this action, such as "mod+S" for a save. It shows with the label in a tooltip on hover and keyboard focus; the page still listens for the key itself. */
  shortcut?: string;
}

export type FloatingActionBarProps = {
  count: number;
  total?: number;
  onSelectAll?: () => void;
  /** Replaces "Select all {total}", such as "Select first 1,000" when the server caps a bulk selection. */
  selectAllLabel?: string;
  /** Select all is fetching the rest of the rows: the button shows a spinner and ignores clicks, as an action's loading does. */
  selectAllLoading?: boolean;
  actions?: readonly FloatingAction[];
  moreActions?: readonly FloatingAction[];
  onClear: () => void;
  /** Names the clear button, "Clear selection" by default. A bar that counts something else says what clearing does, such as "Discard changes". */
  clearLabel?: string;
  noun?: string;
  /** Shown in a tooltip on the count, on hover and keyboard focus, such as a breakdown of what the count covers. */
  countDetail?: React.ReactNode;
  label?: string;
  className?: string;
};

const noActions: readonly FloatingAction[] = [];

const roving = (event: React.KeyboardEvent<HTMLDivElement>, onClear: () => void) => {
  if (!event.currentTarget.contains(event.target as Node)) return;
  if (event.defaultPrevented && !isOwnedEscape(event.nativeEvent)) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    onClear();
    return;
  }
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  const items = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [data-slot="tooltip-text"][tabindex]'
    )
  ];
  const index = items.indexOf(document.activeElement as HTMLElement);
  if (index === -1) return;
  event.preventDefault();
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? items.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
  items[next]?.focus();
};

const MenuAction = ({ action }: { action: FloatingAction }) => {
  const reasonId = React.useId();
  const fix = action.disabledReason ? action.disabledFix : undefined;
  // An array, not a fragment: the menu row reads its children one by one to find the lead icon.
  const label = [
    action.icon && <Icon key="icon" icon={action.icon} />,
    action.loading ? `${action.label} (running)` : action.label
  ];
  const row = (
    <DropdownMenuItem
      variant={action.danger ? "destructive" : "default"}
      disabled={action.disabled || Boolean(action.disabledReason) || action.loading}
      description={action.disabledReason && <span id={reasonId}>{action.disabledReason}</span>}
      onSelect={action.onClick}
    >
      {label}
    </DropdownMenuItem>
  );
  if (!fix) return row;
  return (
    <DropdownMenuGroup className={styles.blockedGroup}>
      {row}
      <DropdownMenuItem aria-describedby={reasonId} onSelect={fix.onClick}>
        <Icon icon={fix.icon ?? "arrow-right"} />
        {fix.label}
      </DropdownMenuItem>
    </DropdownMenuGroup>
  );
};

const BlockedAction = ({
  action,
  fix
}: {
  action: FloatingAction;
  fix: NonNullable<FloatingAction["disabledFix"]>;
}) => {
  const [open, setOpen] = React.useState(false);
  const pressed = React.useRef(false);
  const timer = React.useRef<number | undefined>(undefined);
  const trigger = React.useRef<HTMLButtonElement | null>(null);
  const fixButton = React.useRef<HTMLButtonElement | null>(null);
  const reasonId = React.useId();
  const later = (next: boolean, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (next) pressed.current = false;
      setOpen(next);
    }, delay);
  };
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  const press = (event: React.SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
    window.clearTimeout(timer.current);
    pressed.current = true;
    if (open) fixButton.current?.focus();
    setOpen(true);
  };
  const hover = (enter: boolean) => (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (!enter) {
      if (!pressed.current) later(false, 200);
    } else if (open) window.clearTimeout(timer.current);
    else later(true, 150);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        window.clearTimeout(timer.current);
        setOpen(next);
      }}
    >
      <PopoverAnchor asChild>
        <span
          className={styles.blocked}
          onClickCapture={press}
          onKeyDownCapture={(event) => {
            if (event.key === "Enter" || event.key === " ") press(event);
          }}
          onPointerEnter={hover(true)}
          onPointerLeave={hover(false)}
        >
          <Button
            ref={trigger}
            data-action-label={action.label}
            variant={action.danger ? "danger-ghost" : "ghost"}
            size="sm"
            icon={action.icon}
            aria-disabled
            aria-describedby={reasonId}
            aria-haspopup="dialog"
            aria-expanded={open}
          >
            {action.label}
          </Button>
          <span id={reasonId} hidden>
            {action.disabledReason}
          </span>
        </span>
      </PopoverAnchor>
      <PopoverContent
        side="top"
        aria-label={`${action.label} is unavailable`}
        className={styles.reason}
        onOpenAutoFocus={(event) => {
          if (!pressed.current) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (pressed.current) trigger.current?.focus();
        }}
        onPointerEnter={hover(true)}
        onPointerLeave={hover(false)}
      >
        <p>{action.disabledReason}</p>
        <Button
          ref={fixButton}
          variant="secondary"
          size="sm"
          icon={fix.icon}
          onClick={(event) => {
            const bar = trigger.current?.closest('[role="toolbar"]');
            fix.onClick();
            setOpen(false);
            requestAnimationFrame(() =>
              bar
                ?.querySelector<HTMLElement>(`[data-action-label="${CSS.escape(action.label)}"]`)
                ?.focus()
            );
            event.stopPropagation();
          }}
        >
          {fix.label}
        </Button>
      </PopoverContent>
    </Popover>
  );
};

const InlineAction = ({ action }: { action: FloatingAction }) => {
  if (action.disabledReason && action.disabledFix)
    return <BlockedAction action={action} fix={action.disabledFix} />;
  if (action.items && !action.disabled && !action.disabledReason && !action.loading)
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            data-action-label={action.label}
            variant="ghost"
            size="sm"
            layout="trigger"
            icon={action.icon}
          >
            {action.label}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start">
          {action.items.map((item) => (
            <MenuAction key={item.label} action={item} />
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  const button = (
    <Button
      data-action-label={action.label}
      variant={action.danger ? "danger-ghost" : "ghost"}
      size="sm"
      icon={action.icon}
      disabled={action.disabled}
      disabledReason={action.disabledReason}
      loading={action.loading}
      onClick={action.onClick}
    >
      {action.label}
    </Button>
  );
  if (!action.shortcut || action.disabledReason) return button;
  return (
    <Tooltip content={action.label} shortcut={action.shortcut}>
      {button}
    </Tooltip>
  );
};

export const FloatingActionBar = ({
  count,
  total,
  onSelectAll,
  selectAllLabel,
  selectAllLoading,
  actions: given = noActions,
  moreActions = noActions,
  onClear,
  clearLabel = "Clear selection",
  noun = "selected",
  countDetail,
  label = "Bulk actions",
  className
}: FloatingActionBarProps) => {
  const reduced = useReducedMotion();
  const [lastCount, setLastCount] = React.useState(count);
  const returnFocus = React.useRef<HTMLElement | null>(null);
  const bar = React.useRef<HTMLDivElement | null>(null);
  if (count > 0 && count !== lastCount) setLastCount(count);
  const shown = count > 0;
  const [clearOfToasts, setClearOfToasts] = React.useState(false);
  const host = useActionBarHost();
  const hosted = host !== undefined;
  useActionBarReserve(shown && !hosted, shown && !clearOfToasts);
  const scopeContainer = usePortalContainer();
  const portal = hosted ? host : scopeContainer;
  const boundary = useCollisionBoundary();
  const toastLayer = useToastLayer();
  React.useEffect(() => {
    if (shown || !bar.current?.contains(document.activeElement)) return;
    returnFocus.current?.focus();
  }, [shown]);
  const visibleCount = shown ? count : lastCount;
  const countText = (
    <span className={styles.count} role="status">
      <span className={styles.number}>{visibleCount.toLocaleString("en-US")}</span>
      <span className={styles.noun}>{noun}</span>
    </span>
  );
  const actionsRef = React.useRef<HTMLSpanElement | null>(null);
  const actions = React.useMemo(
    () => [...given.filter((action) => !action.danger), ...given.filter((action) => action.danger)],
    [given]
  );
  const widths = React.useRef(new Map<string, number>());
  const [fit, setFit] = React.useState(actions.length);
  const measure = React.useCallback(() => {
    const node = bar.current;
    const group = actionsRef.current;
    if (!node || !group) return;
    const style = getComputedStyle(node);
    const viewport = document.documentElement.clientWidth;
    const inset = parseFloat(style.getPropertyValue("--cipher-space-16"));
    const toast = parseFloat(style.getPropertyValue("--cipher-size-toast"));
    const toastLeft = viewport - inset - Math.min(toast, viewport - 2 * inset);
    const besideToasts = node.getBoundingClientRect().right + inset <= toastLeft;
    const positions = toastLayer?.getAttribute("data-toast-position")?.split(" ") ?? [];
    const clear =
      positions.length > 0 &&
      positions.every(
        (position) => position.startsWith("top") || (position === "bottom-right" && besideToasts)
      );
    setClearOfToasts((current) => (current === clear ? current : clear));
    group.querySelectorAll<HTMLElement>("[data-action-label]").forEach((button) => {
      widths.current.set(button.dataset.actionLabel ?? "", button.offsetWidth);
    });
    const more = group.querySelector<HTMLElement>("[data-action-more]");
    if (more) widths.current.set(" more", more.offsetWidth);
    const hostStyle = host && getComputedStyle(host);
    const container = hostStyle
      ? host.clientWidth - parseFloat(hostStyle.paddingLeft) - parseFloat(hostStyle.paddingRight)
      : (boundary?.clientWidth ?? viewport);
    const gap = parseFloat(getComputedStyle(group).columnGap) || 0;
    const limit = Math.min(container - 32, parseFloat(style.maxWidth) || Infinity);
    const available = limit - (node.offsetWidth - group.offsetWidth);
    const known = actions.every((action) => widths.current.has(action.label));
    if (!known) return;
    const moreWidth = widths.current.get(" more") ?? 72;
    let next = actions.length;
    const split = (k: number) => {
      const shown = actions.slice(0, k);
      return shown.some((action) => action.danger) && shown.some((action) => !action.danger);
    };
    const total = (k: number) =>
      actions
        .slice(0, k)
        .reduce((sum, action) => sum + (widths.current.get(action.label) ?? 0), 0) +
      Math.max(0, k - 1 + (k < actions.length || moreActions.length ? 1 : 0)) * gap +
      (split(k) ? 1 + gap : 0) +
      (k > 0 && actions[k - 1].danger && (k < actions.length || moreActions.length) ? 1 + gap : 0) +
      (k < actions.length || moreActions.length ? moreWidth : 0);
    while (next > 0 && total(next) > available + 0.5) next -= 1;
    setFit((current) => (current === next ? current : next));
  }, [actions, moreActions.length, host, boundary, toastLayer]);
  const labels = actions.map((action) => action.label).join(" ");
  React.useLayoutEffect(() => {
    setFit(labels ? labels.split(" ").length : 0);
  }, [labels]);
  React.useLayoutEffect(() => {
    if (!shown) return undefined;
    measure();
    const observer = new ResizeObserver(measure);
    if (host) observer.observe(host);
    else if (boundary) observer.observe(boundary);
    if (bar.current) observer.observe(bar.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  });
  const inline = actions.slice(0, fit);
  const overflow = [...actions.slice(fit), ...moreActions];
  const listed = overflow.flatMap(
    (action): readonly FloatingAction[] =>
      action.items?.map((item, index) => ({
        ...item,
        disabled: item.disabled || action.disabled || action.loading,
        disabledReason: item.disabledReason ?? action.disabledReason,
        disabledFix:
          item.disabledFix ??
          (index === action.items?.findIndex((entry) => !entry.disabledReason)
            ? action.disabledFix
            : undefined)
      })) ?? [action]
  );
  const floating = (
    <AnimatePresence>
      {shown && (
        <motion.div
          ref={bar}
          key="bar"
          data-slot="floating-action-bar"
          data-hosted={hosted || undefined}
          role="toolbar"
          data-cipher-escape-owner=""
          aria-label={label}
          className={cn(styles.bar, className)}
          initial={{ opacity: 0, y: reduced ? 0 : 16 }}
          animate={{ opacity: 1, y: 0, transition: reduced ? snap : spring.moderate }}
          exit={{ opacity: 0, y: reduced ? 0 : 16, transition: reduced ? snap : exit.moderate }}
          onFocus={(event: React.FocusEvent<HTMLDivElement>) => {
            const from = event.relatedTarget as HTMLElement | null;
            if (from && !event.currentTarget.contains(from)) returnFocus.current = from;
          }}
          onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => roving(event, onClear)}
        >
          {countDetail ? (
            <TooltipText asChild content={countDetail}>
              {countText}
            </TooltipText>
          ) : (
            countText
          )}
          {total !== undefined && onSelectAll && visibleCount < total && (
            <Button
              variant="link"
              size="sm"
              className={styles.selectAll}
              loading={selectAllLoading}
              onClick={onSelectAll}
            >
              {selectAllLabel ?? `Select all ${total.toLocaleString("en-US")}`}
            </Button>
          )}
          <Tooltip content={clearLabel}>
            <Button variant="ghost" size="sm" icon="x" iconOnly onClick={onClear}>
              {clearLabel}
            </Button>
          </Tooltip>
          <span className={styles.rule} aria-hidden="true" />
          <span className={styles.actions} ref={actionsRef}>
            {inline.map((action, index) => (
              <React.Fragment key={action.label}>
                {action.danger && index > 0 && !inline[index - 1].danger && (
                  <span className={styles.rule} aria-hidden="true" />
                )}
                <InlineAction action={action} />
              </React.Fragment>
            ))}
            {overflow.length > 0 && inline.at(-1)?.danger && (
              <span className={styles.rule} aria-hidden="true" />
            )}
            {overflow.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" layout="trigger" data-action-more="">
                    More
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="end">
                  {listed
                    .filter((action) => !action.danger)
                    .map((action) => (
                      <MenuAction key={action.label} action={action} />
                    ))}
                  {listed.some((action) => action.danger) &&
                    listed.some((action) => !action.danger) && <DropdownMenuSeparator />}
                  {listed
                    .filter((action) => action.danger)
                    .map((action) => (
                      <MenuAction key={action.label} action={action} />
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
  return (
    <>
      {shown && <span data-slot="floating-action-bar-reserve" className={styles.reserve} hidden />}
      {portal ? createPortal(floating, portal) : !hosted && floating}
    </>
  );
};
