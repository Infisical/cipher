import * as React from "react";
import { flushSync } from "react-dom";
import { defaultRangeExtractor, observeElementRect, useVirtualizer } from "@tanstack/react-virtual";
// src/lib/row-window.ts
/** A table at or under this many rows renders all of them, so find-in-page reaches every row. */
var ROW_WINDOW_THRESHOLD = 100;
var OVERSCAN = 10;
var isPage = (element) => element === document.scrollingElement || element === document.documentElement;
var LIST = "[data-row-window]";
var ownerOf = (row) => row.parentElement?.closest(`table, ${LIST}`);
var scrollerOf = (container) => {
	for (let element = container; element; element = element.parentElement) if (/auto|scroll|overlay/.test(getComputedStyle(element).overflowY) && element.scrollHeight > element.clientHeight) return element;
	return document.scrollingElement ?? document.documentElement;
};
var itemRow = (target, container) => {
	let row = target instanceof Element ? target.closest("[data-row-item]") : null;
	while (row && ownerOf(row) !== container) row = row.parentElement?.closest("[data-row-item]") ?? null;
	return row?.dataset.rowItem;
};
var rowGroups = (container) => container instanceof HTMLTableElement ? Array.from(container.tBodies).map((body) => Array.from(body.rows)) : [Array.from(container.children)];
var observeOffset = (instance, report) => {
	const element = instance.scrollElement;
	if (!element) return void 0;
	const target = isPage(element) ? document : element;
	let settle = 0;
	const onScroll = () => {
		report(element.scrollTop, true);
		window.clearTimeout(settle);
		settle = window.setTimeout(() => report(element.scrollTop, false), 150);
	};
	report(element.scrollTop, false);
	target.addEventListener("scroll", onScroll, { passive: true });
	return () => {
		window.clearTimeout(settle);
		target.removeEventListener("scroll", onScroll);
	};
};
var observeRect = (instance, report) => {
	const element = instance.scrollElement;
	if (!element) return void 0;
	if (!isPage(element)) return observeElementRect(instance, report);
	const measure = () => report({
		width: window.innerWidth,
		height: window.innerHeight
	});
	measure();
	window.addEventListener("resize", measure);
	return () => window.removeEventListener("resize", measure);
};
var anchorClaims = /* @__PURE__ */ new WeakMap();
/**
* Windows the rows of a table, or of a list marked with data-row-window, against whatever scrolls
* it: the list itself or the table's own container when that is capped, a scroll area around it,
* or the page. An item is a row carrying data-row-item (its key) plus the rows after it that carry
* the same key, such as an expanded row's detail, and a table's items may sit in several tbody
* elements. A list's rows are its direct children. Render `items` in order: a gap is a spacer row,
* and `anchorRef` goes on whatever element starts the rows (the first gap, or the first tbody).
*/
function useRowWindow({ enabled, keys, keepMounted, track = true, holdTouched = true, estimate = 40 }) {
	const [anchor, setAnchor] = React.useState(null);
	const [scroller, setScroller] = React.useState(null);
	const [margin, setMargin] = React.useState(0);
	const [printing, setPrinting] = React.useState(false);
	const [touched, setTouched] = React.useState([]);
	const earlier = React.useRef(/* @__PURE__ */ new Map());
	const windowed = enabled && !printing && keys.length > 0;
	const signature = JSON.stringify(keys);
	const heldSignature = JSON.stringify(keepMounted ?? []);
	const keysRef = React.useRef(keys);
	React.useLayoutEffect(() => {
		keysRef.current = keys;
	});
	const indexByKey = React.useMemo(() => new Map(JSON.parse(signature).map((key, index) => [key, index])), [signature]);
	const table = anchor?.closest(`table, ${LIST}`) ?? null;
	const held = React.useMemo(() => windowed ? [...new Set([
		...[...earlier.current].flatMap(([key, from]) => !table || from.has(table) ? [key] : []),
		...touched,
		...JSON.parse(heldSignature)
	].flatMap((key) => indexByKey.get(key) ?? []))].sort((first, second) => first - second) : [], [
		windowed,
		table,
		touched,
		heldSignature,
		indexByKey
	]);
	React.useEffect(() => {
		if (windowed || !track || !indexByKey.size) return void 0;
		const touch = (event) => {
			for (let row = event.target instanceof Element ? event.target.closest("[data-row-item]") : null; row; row = row.parentElement?.closest("[data-row-item]") ?? null) {
				const key = row.dataset.rowItem;
				const from = ownerOf(row);
				if (from && key !== void 0 && indexByKey.has(key)) earlier.current.set(key, (earlier.current.get(key) ?? /* @__PURE__ */ new WeakSet()).add(from));
			}
		};
		document.addEventListener("focusin", touch);
		document.addEventListener("pointerdown", touch, true);
		return () => {
			document.removeEventListener("focusin", touch);
			document.removeEventListener("pointerdown", touch, true);
		};
	}, [
		windowed,
		track,
		indexByKey
	]);
	const virtualizer = useVirtualizer({
		count: keys.length,
		enabled: windowed,
		getScrollElement: () => scroller,
		estimateSize: () => estimate,
		overscan: OVERSCAN,
		scrollMargin: margin,
		observeElementOffset: observeOffset,
		observeElementRect: observeRect,
		useFlushSync: false,
		getItemKey: React.useCallback((index) => keysRef.current[index] ?? index, [signature]),
		rangeExtractor: React.useCallback((range) => {
			const indexes = defaultRangeExtractor(range);
			if (!held.length) return indexes;
			return [.../* @__PURE__ */ new Set([...indexes, ...held])].sort((first, second) => first - second);
		}, [held])
	});
	const measure = React.useCallback(() => {
		const table = anchor?.closest(`table, ${LIST}`);
		if (!anchor || !table) return;
		const area = scrollerOf(table);
		setScroller((current) => current === area ? current : area);
		const areaTop = isPage(area) ? 0 : area.getBoundingClientRect().top + area.clientTop;
		const nextMargin = Math.round(anchor.getBoundingClientRect().top - areaTop + area.scrollTop);
		setMargin((current) => current === nextMargin ? current : nextMargin);
		let index;
		let key;
		let size = 0;
		const flush = () => {
			if (index === void 0) return;
			const known = virtualizer.measurementsCache[index]?.size;
			if (known === void 0 || Math.abs(known - size) >= .5) virtualizer.resizeItem(index, size);
			index = void 0;
			key = void 0;
		};
		rowGroups(table).forEach((rows) => {
			rows.forEach((row) => {
				const next = row instanceof HTMLElement ? row.dataset.rowItem : void 0;
				if (next !== key) {
					flush();
					key = next;
					index = next === void 0 ? void 0 : indexByKey.get(next);
					size = 0;
				}
				if (index !== void 0) size += row.getBoundingClientRect().height;
			});
			flush();
		});
	}, [
		anchor,
		virtualizer,
		indexByKey
	]);
	React.useLayoutEffect(() => {
		if (windowed) measure();
	});
	React.useLayoutEffect(() => {
		const table = anchor?.closest(`table, ${LIST}`);
		if (!windowed || !table) return void 0;
		const observer = new ResizeObserver(measure);
		observer.observe(table);
		const area = scrollerOf(table);
		for (let node = table === area ? null : table.parentElement; node && node !== area && node !== document.documentElement; node = node.parentElement) observer.observe(node);
		const watchChildren = () => {
			Array.from(area.children).forEach((child) => observer.observe(child));
			measure();
		};
		const children = isPage(area) ? void 0 : new MutationObserver(watchChildren);
		if (children) {
			Array.from(area.children).forEach((child) => observer.observe(child));
			children.observe(area, { childList: true });
		}
		const touch = (event) => {
			if (!holdTouched) return;
			const key = itemRow(event.target, table);
			if (key === void 0) return;
			setTimeout(() => setTouched((current) => current.includes(key) ? current : [...current, key]), 0);
		};
		table.addEventListener("focusin", touch);
		table.addEventListener("pointerdown", touch, true);
		return () => {
			observer.disconnect();
			children?.disconnect();
			table.removeEventListener("focusin", touch);
			table.removeEventListener("pointerdown", touch, true);
		};
	}, [
		windowed,
		anchor,
		measure,
		holdTouched
	]);
	React.useLayoutEffect(() => {
		if (!windowed || !scroller) return void 0;
		const claim = anchorClaims.get(scroller) ?? {
			count: 0,
			previous: scroller.style.overflowAnchor
		};
		claim.count += 1;
		anchorClaims.set(scroller, claim);
		scroller.style.overflowAnchor = "none";
		return () => {
			claim.count -= 1;
			if (claim.count > 0) return;
			anchorClaims.delete(scroller);
			scroller.style.overflowAnchor = claim.previous;
		};
	}, [windowed, scroller]);
	React.useEffect(() => {
		if (!enabled) return void 0;
		const before = () => flushSync(() => setPrinting(true));
		const after = () => setPrinting(false);
		window.addEventListener("beforeprint", before);
		window.addEventListener("afterprint", after);
		return () => {
			window.removeEventListener("beforeprint", before);
			window.removeEventListener("afterprint", after);
		};
	}, [enabled]);
	const scrollToIndex = React.useCallback((index, align = "auto") => {
		if (!windowed || index < 0 || index >= keysRef.current.length) return false;
		virtualizer.scrollToIndex(index, { align });
		return true;
	}, [windowed, virtualizer]);
	const scrollToKey = React.useCallback((key) => scrollToIndex(indexByKey.get(key) ?? -1), [scrollToIndex, indexByKey]);
	if (!windowed) return {
		windowed,
		items: keys.map((_, index) => ({
			type: "row",
			index
		})),
		mounted: void 0,
		sizeOf: () => 0,
		anchorRef: setAnchor,
		scrollToIndex,
		scrollToKey
	};
	const sizeOf = (index) => virtualizer.measurementsCache[index]?.size ?? estimate;
	const ranged = virtualizer.getVirtualItems();
	const virtual = ranged.length ? ranged : held.map((index) => {
		const start = virtualizer.measurementsCache[index]?.start ?? margin + index * estimate;
		return {
			index,
			start,
			end: start + sizeOf(index)
		};
	});
	const mounted = new Set(virtual.map((item) => item.index));
	const items = [];
	const gap = (id, height, skipped, isAnchor) => {
		items.push({
			type: "gap",
			id,
			height: Math.max(0, height),
			anchor: isAnchor
		});
		if (skipped % 2 === 0) items.push({
			type: "gap",
			id: `${id}-pair`,
			height: 0,
			anchor: false
		});
	};
	let cursor = margin;
	let previous = -1;
	virtual.forEach((item, position) => {
		if (position === 0 || item.index - previous > 1) gap(position === 0 ? "top" : `before-${item.index}`, item.start - cursor, item.index - previous - 1, position === 0);
		items.push({
			type: "row",
			index: item.index
		});
		cursor = item.end;
		previous = item.index;
	});
	if (!virtual.length) gap("top", virtualizer.getTotalSize(), keys.length, true);
	else if (previous < keys.length - 1) gap("bottom", margin + virtualizer.getTotalSize() - cursor, keys.length - 1 - previous, false);
	return {
		windowed,
		items,
		mounted,
		sizeOf,
		anchorRef: setAnchor,
		scrollToIndex,
		scrollToKey
	};
}
export { ROW_WINDOW_THRESHOLD, useRowWindow };

//# sourceMappingURL=row-window.js.map