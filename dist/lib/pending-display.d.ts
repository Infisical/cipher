/**
 * Whether to draw a pending indicator: only once pending has lasted SHOW_AFTER, so a quick answer never
 * flashes it, and then for at least HOLD_FOR, so an answer that lands just after it appears doesn't blink it.
 */
export declare function usePendingDisplay(pending: boolean): boolean;
