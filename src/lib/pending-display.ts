import * as React from "react";

import { motionMs } from "./motion";

const SHOW_AFTER = motionMs.slow;
const HOLD_FOR = 400;

/**
 * Whether to draw a pending indicator: only once pending has lasted SHOW_AFTER, so a quick answer never
 * flashes it, and then for at least HOLD_FOR, so an answer that lands just after it appears doesn't blink it.
 */
export function usePendingDisplay(pending: boolean) {
  const [shown, setShown] = React.useState(false);
  const since = React.useRef(0);
  React.useEffect(() => {
    if (pending === shown) return undefined;
    const wait = pending ? SHOW_AFTER : Math.max(0, HOLD_FOR - (Date.now() - since.current));
    const timer = window.setTimeout(() => {
      since.current = Date.now();
      setShown(pending);
    }, wait);
    return () => window.clearTimeout(timer);
  }, [pending, shown]);
  return shown;
}
