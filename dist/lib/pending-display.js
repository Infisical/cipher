import { motionMs } from "./motion.js";
import * as React from "react";
// src/lib/pending-display.ts
var SHOW_AFTER = motionMs.slow;
var HOLD_FOR = 400;
/**
* Whether to draw a pending indicator: only once pending has lasted SHOW_AFTER, so a quick answer never
* flashes it, and then for at least HOLD_FOR, so an answer that lands just after it appears doesn't blink it.
*/
function usePendingDisplay(pending) {
	const [shown, setShown] = React.useState(false);
	const since = React.useRef(0);
	React.useEffect(() => {
		if (pending === shown) return void 0;
		const wait = pending ? SHOW_AFTER : Math.max(0, HOLD_FOR - (Date.now() - since.current));
		const timer = window.setTimeout(() => {
			since.current = Date.now();
			setShown(pending);
		}, wait);
		return () => window.clearTimeout(timer);
	}, [pending, shown]);
	return shown;
}
export { usePendingDisplay };

//# sourceMappingURL=pending-display.js.map