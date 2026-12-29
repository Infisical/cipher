"use client";
import { isDev } from "../lib/dev.js";
import { keyboardModality } from "../lib/input-modality.js";
import { usePresenceCount, useReportPresence } from "../lib/presence-count.js";
import { RowDescriptionContext, interactiveControl, useRowDescriptionHost } from "../lib/row-description.js";
import { CellLinkContext, RowButtonContext, StretchedLinkContext, useCellLinkHost, useRowButtonHost, useStretchedLinkHost } from "../lib/stretched-link.js";
import { usePendingDisplay } from "../lib/pending-display.js";
import { useRowWindow } from "../lib/row-window.js";
import { cn } from "../lib/utils.js";
import { Button, buttonVariants } from "./button.js";
import { columnWindowAttributes } from "./column-window.js";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "./context-menu.js";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "./dropdown-menu.js";
import { FieldError } from "./field.js";
import { Icon } from "./icon.js";
import { Input } from "./input.js";
import { Skeleton } from "./skeleton.js";
import { Textarea } from "./textarea.js";
import { Tooltip, TooltipScope } from "./tooltip.js";
import button_geometry_module_default from "./button-geometry.module.js";
import data_module_default from "./data.module.js";
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/ui/table.tsx
var TablePinContext = React.createContext(null);
var SCROLL_REST_FRAMES = 8;
/**
* While the table or a scroll area around it scrolls, data-scrolling raises a transparent shield over
* the table, so rows passing under a resting pointer take no hover and no hit tests. Each hover change
* repaints the layer holding every body row, a cost that grows with the row count. The shield lowers
* after a run of frames without a scroll, counted in frames so a slow frame can't drop it mid-scroll,
* or at once when the pointer moves. A press on the shield is replayed on the element under it, with
* pointer capture so the click lands there too, and moves focus as a native press would.
*/
function useScrollShield(container) {
	React.useEffect(() => {
		const node = container.current;
		if (!node) return void 0;
		let frame = 0;
		let quiet = 0;
		const lower = () => {
			cancelAnimationFrame(frame);
			frame = 0;
			node.removeAttribute("data-scrolling");
		};
		const tick = () => {
			quiet += 1;
			if (quiet < SCROLL_REST_FRAMES) frame = requestAnimationFrame(tick);
			else lower();
		};
		const scroll = (event) => {
			const target = event.target;
			if (target !== document && !(target instanceof Node && target.contains(node))) return;
			quiet = 0;
			if (frame || !node.matches(":hover") || node.querySelector(`.${data_module_default.cellEditor}`)) return;
			node.setAttribute("data-scrolling", "");
			frame = requestAnimationFrame(tick);
		};
		const move = (event) => {
			if (frame && (event.movementX || event.movementY)) lower();
		};
		const press = (event) => {
			if (!frame) return;
			lower();
			const target = document.elementFromPoint(event.clientX, event.clientY);
			if (!target || target === event.target || !node.contains(target)) return;
			event.preventDefault();
			event.stopPropagation();
			const control = target.closest(interactiveControl);
			target.setPointerCapture(event.pointerId);
			target.addEventListener("pointerup", (up) => {
				lower();
				const { clientX, clientY } = up;
				const over = document.elementFromPoint(clientX, clientY);
				if (!target.isConnected || over && (control ?? target).contains(over)) return;
				const cancel = (click) => {
					click.preventDefault();
					click.stopPropagation();
				};
				window.addEventListener("click", cancel, {
					capture: true,
					once: true
				});
				setTimeout(() => window.removeEventListener("click", cancel, { capture: true }));
			}, { once: true });
			const pointer = new PointerEvent("pointerdown", event);
			const mouse = new MouseEvent("mousedown", event);
			if (!target.dispatchEvent(pointer) || !target.dispatchEvent(mouse)) return;
			control?.focus({ preventScroll: true });
			if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) || control.selectionStart === null) return;
			const caret = document.caretPositionFromPoint?.(event.clientX, event.clientY);
			if (caret?.offsetNode === control) control.setSelectionRange(caret.offset, caret.offset);
		};
		document.addEventListener("scroll", scroll, {
			capture: true,
			passive: true
		});
		node.addEventListener("pointermove", move);
		node.addEventListener("pointerdown", press);
		return () => {
			node.removeEventListener("pointerdown", press);
			document.removeEventListener("scroll", scroll, { capture: true });
			node.removeEventListener("pointermove", move);
			lower();
		};
	}, [container]);
}
var scrollAreas = (node) => {
	const areas = [];
	for (let element = node.parentElement; element; element = element.parentElement) if (/auto|scroll|overlay/.test(getComputedStyle(element).overflowY)) areas.push(element);
	return areas;
};
/**
* The table container scrolls sideways, which makes it the scroll container position: sticky
* attaches to, so a sticky header would never follow the page. Instead the header is translated by
* how far the nearest area that scrolls vertically has carried it past that area's top, clamped to
* the table. It stays in the table, so it keeps the body's column widths, pinned cells and sideways
* scroll, and a transform moves nothing else, so nothing shifts when it engages.
*/
function useStickyHeader(container, enabled) {
	React.useLayoutEffect(() => {
		const node = container.current;
		if (!enabled || !node) return void 0;
		let shift = 0;
		let covered;
		let moved;
		const update = () => {
			const table = node.querySelector(":scope > table");
			const head = table?.tHead;
			if (!table || !head) return;
			const area = scrollAreas(node).find((element) => element.scrollHeight > element.clientHeight);
			const viewport = !area || area === document.scrollingElement || area === document.documentElement;
			const edge = (viewport ? 0 : area.getBoundingClientRect().top + area.clientTop) + (parseFloat(getComputedStyle(node).scrollMarginTop) || 0);
			const top = table.getBoundingClientRect().top + head.offsetTop;
			const bottom = node.getBoundingClientRect().bottom;
			const next = Math.round(Math.max(0, Math.min(edge - top, bottom - top - head.offsetHeight)));
			const covers = !viewport && next > 0 && bottom > edge ? area : void 0;
			if (covers !== covered) {
				covered?.removeAttribute("data-covers-stuck-head");
				covers?.setAttribute("data-covers-stuck-head", "");
				covered = covers;
			}
			if (next === shift && head === moved) return;
			shift = next;
			if (moved !== head) moved?.style.removeProperty("--cipher-table-head-shift");
			moved = head;
			head.style.setProperty("--cipher-table-head-shift", `${next}px`);
			node.toggleAttribute("data-head-stuck", next > 0);
		};
		update();
		document.addEventListener("scroll", update, {
			capture: true,
			passive: true
		});
		window.addEventListener("resize", update);
		const resize = new ResizeObserver(update);
		resize.observe(node);
		scrollAreas(node).forEach((element) => resize.observe(element));
		const heads = new MutationObserver(update);
		const table = node.querySelector(":scope > table");
		if (table) heads.observe(table, { childList: true });
		return () => {
			heads.disconnect();
			document.removeEventListener("scroll", update, { capture: true });
			window.removeEventListener("resize", update);
			resize.disconnect();
			moved?.style.removeProperty("--cipher-table-head-shift");
			node.removeAttribute("data-head-stuck");
			covered?.removeAttribute("data-covers-stuck-head");
		};
	}, [container, enabled]);
}
var BodyFocusContext = React.createContext(null);
var RowFocusContext = React.createContext(null);
/** The windowed item a row belongs to: its key, and its position among every row of the table. */
var RowItemContext = React.createContext(null);
var RowCountContext = React.createContext(null);
function Table({ className, containerClassName, containerRef, columnWindow, raised, stickyHeader, refreshing, children, ref, ...props }) {
	const windowRef = columnWindow?.containerRef;
	const node = React.useRef(null);
	const attachContainer = React.useCallback((element) => {
		node.current = element;
		windowRef?.(element);
		const cleanup = typeof containerRef === "function" ? containerRef(element) : void 0;
		if (containerRef && typeof containerRef !== "function") containerRef.current = element;
		return () => {
			node.current = null;
			windowRef?.(null);
			if (typeof cleanup === "function") cleanup();
			else if (typeof containerRef === "function") containerRef(null);
			else if (containerRef) containerRef.current = null;
		};
	}, [containerRef, windowRef]);
	useScrollShield(node);
	useStickyHeader(node, Boolean(stickyHeader));
	const refreshShown = usePendingDisplay(Boolean(refreshing));
	const [rowCount, setRowCount] = React.useState();
	const [pins, setPins] = React.useState({
		start: 0,
		end: 0,
		viewport: 0
	});
	const reportPin = React.useCallback((kind, delta) => setPins((value) => ({
		...value,
		[kind]: value[kind] + delta
	})), []);
	return /* @__PURE__ */ jsxs("div", {
		ref: attachContainer,
		"data-slot": "table-container",
		"data-scroll-fade": "x",
		...columnWindowAttributes(columnWindow),
		"data-has-start-pin": pins.start > 0 || void 0,
		"data-has-end-pin": pins.end > 0 || void 0,
		"data-has-viewport-cell": pins.viewport > 0 || void 0,
		"data-raised": raised || void 0,
		"data-sticky-header": stickyHeader || void 0,
		className: cn("relative w-full", data_module_default.nativeTableContainer, containerClassName),
		children: [refreshShown && /* @__PURE__ */ jsx("span", {
			className: data_module_default.refreshing,
			"data-slot": "table-refreshing",
			"aria-hidden": true
		}), /* @__PURE__ */ jsx(TablePinContext, {
			value: reportPin,
			children: /* @__PURE__ */ jsx("table", {
				ref,
				"data-slot": "table",
				"aria-rowcount": rowCount,
				className: cn("w-full caption-bottom", data_module_default.nativeTable, className),
				...props,
				"aria-busy": refreshing || props["aria-busy"] || void 0,
				children: /* @__PURE__ */ jsx(RowCountContext, {
					value: setRowCount,
					children: /* @__PURE__ */ jsx(RowItemContext, {
						value: null,
						children: /* @__PURE__ */ jsx(TooltipScope, { children })
					})
				})
			})
		})]
	});
}
Table.displayName = "Table";
function TableHeader({ className, ground, ref, ...props }) {
	return /* @__PURE__ */ jsx(BodyFocusContext, {
		value: null,
		children: /* @__PURE__ */ jsx("thead", {
			ref,
			"data-slot": "table-header",
			"data-ground": ground,
			className: cn("[&_tr]:border-b [&_tr]:border-[color:var(--cipher-line-soft)]", className),
			...props
		})
	});
}
TableHeader.displayName = "TableHeader";
/** Marks the body while it holds a focused row at any depth, and tells the row it is nested in. */
function TableBody({ className, ref, ...props }) {
	const [hasFocus, report] = usePresenceCount();
	const rows = isDev && Array.isArray(props.children) ? props.children.length : 0;
	React.useEffect(() => {
		if (rows > 100) console.warn(`Cipher TableBody renders ${rows} rows directly. Render them through TableRows so rows off screen are not mounted.`);
	}, [rows > 100]);
	useReportPresence(React.useContext(RowFocusContext), hasFocus);
	return /* @__PURE__ */ jsx(BodyFocusContext, {
		value: report,
		children: /* @__PURE__ */ jsx("tbody", {
			ref,
			"data-slot": "table-body",
			"data-has-focus": hasFocus || void 0,
			className: cn("[&_tr:last-child]:border-0", className),
			...props
		})
	});
}
TableBody.displayName = "TableBody";
function TableFooter({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx(BodyFocusContext, {
		value: null,
		children: /* @__PURE__ */ jsx("tfoot", {
			ref,
			"data-slot": "table-footer",
			className: cn("border-t border-[color:var(--cipher-line-soft)] font-medium [&>tr]:last:border-b-0", className),
			...props
		})
	});
}
TableFooter.displayName = "TableFooter";
var interactiveTarget = `${interactiveControl}, label, [tabindex]:not(tr):not([data-tooltip-text]), [data-row-interactive]`;
var activatesRow = (event) => {
	const row = event.currentTarget;
	const target = event.target;
	if (event.button !== 0 || !row.contains(target)) return false;
	const interactive = target.closest(interactiveTarget);
	if (interactive && row.contains(interactive)) return false;
	const selection = window.getSelection();
	return !(selection && !selection.isCollapsed && row.contains(selection.anchorNode));
};
var rowsHoldOverlays;
/**
* Whether a positioned row contains its absolutely positioned descendants. WebKit before its 2026
* table rewrite skips the row and sizes them to the next positioned ancestor, so every RowLink cover
* spans the table and the last row's, painted on top, takes the hover and clicks of every row.
*/
var rowsContainOverlays = () => {
	if (rowsHoldOverlays !== void 0) return rowsHoldOverlays;
	const table = document.createElement("table");
	table.style.cssText = "position:absolute;top:0;left:0;visibility:hidden;border-spacing:0";
	const body = table.createTBody();
	body.insertRow().insertCell().style.cssText = "height:8px;padding:0";
	const row = body.insertRow();
	row.style.position = "relative";
	const cell = row.insertCell();
	cell.style.cssText = "height:8px;padding:0";
	const probe = cell.appendChild(document.createElement("span"));
	probe.style.cssText = "position:absolute;top:0";
	document.body.append(table);
	rowsHoldOverlays = probe.getBoundingClientRect().top - table.getBoundingClientRect().top >= 4;
	table.remove();
	return rowsHoldOverlays;
};
var setFlag = (element, name, on) => {
	if (element.hasAttribute(name) !== on) element.toggleAttribute(name, on);
};
/**
* Marks what the row's styles depend on in its own DOM: a lone full-width cell, an open popup trigger,
* a RowLink cover the row has to clip, the last leading pinned cell (unless it is a selection cell
* that draws its own divider) and cells that hold only text. Rows render arbitrary cells, so the DOM
* is the only place this is known.
*/
var markRow = (row) => {
	const cells = [...row.children];
	const only = cells.length === 1 ? cells[0] : void 0;
	setFlag(row, "data-full-width", only?.tagName === "TD" && only.hasAttribute("colspan"));
	setFlag(row, "data-expanded-within", row.querySelector(":is([aria-haspopup]:not([aria-haspopup=\"false\"]), [role=\"combobox\"])[aria-expanded=\"true\"]") !== null);
	setFlag(row, "data-clip-overlay", row.hasAttribute("data-stretched-link") && !rowsContainOverlays());
	const starts = cells.filter((cell) => cell.getAttribute("data-pin") === "start");
	const edge = starts.at(-1);
	cells.forEach((cell) => {
		setFlag(cell, "data-pin-edge", cell === edge && !(cell.classList.contains(data_module_default.tableSelectionCell) && cell.getAttribute("data-divider") !== "false"));
		if (cell.tagName === "TD") setFlag(cell, "data-text-only", cell.firstElementChild === null);
	});
	return {
		start: starts.length > 0,
		end: cells.some((cell) => cell.classList.contains(data_module_default.tableActions)),
		viewport: cells.some((cell) => cell.getAttribute("data-pin") === "viewport")
	};
};
/** A row draws its focus ring only when the keyboard moved focus to it, never after a pointer interaction. */
function TableRow({ className, focused, expanded, tone, onClick, onFocus, onBlur, ref, children, "aria-describedby": describedBy, ...props }) {
	const node = React.useRef(null);
	const item = React.useContext(RowItemContext);
	const reportPin = React.useContext(TablePinContext);
	const reported = React.useRef({
		start: false,
		end: false,
		viewport: false
	});
	const [containsFocus, reportContains] = usePresenceCount();
	const [hasLink, reportLink] = useStretchedLinkHost();
	const [hasButton, reportButton] = useRowButtonHost();
	const [descriptions, describe] = useRowDescriptionHost(onClick !== void 0 && props.tabIndex !== void 0 && props.tabIndex >= 0);
	useReportPresence(React.useContext(BodyFocusContext), Boolean(focused) || containsFocus);
	const setRef = React.useCallback((element) => {
		node.current = element;
		if (typeof ref === "function") ref(element);
		else if (ref) ref.current = element;
	}, [ref]);
	const mark = React.useCallback(() => {
		if (!node.current) return;
		const next = markRow(node.current);
		[
			"start",
			"end",
			"viewport"
		].forEach((kind) => {
			if (next[kind] !== reported.current[kind]) reportPin?.(kind, next[kind] ? 1 : -1);
		});
		reported.current = next;
	}, [reportPin]);
	React.useLayoutEffect(mark);
	React.useLayoutEffect(() => {
		const row = node.current;
		if (!row) return void 0;
		const observer = new MutationObserver(mark);
		observer.observe(row, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: [
				"aria-expanded",
				"data-pin",
				"colspan"
			]
		});
		return () => {
			observer.disconnect();
			[
				"start",
				"end",
				"viewport"
			].forEach((kind) => {
				if (reported.current[kind]) reportPin?.(kind, -1);
			});
			reported.current = {
				start: false,
				end: false,
				viewport: false
			};
		};
	}, [mark, reportPin]);
	React.useLayoutEffect(() => {
		const above = containsFocus ? node.current?.previousElementSibling : null;
		if (!above) return void 0;
		above.setAttribute("data-focus-anchor", "");
		return () => above.removeAttribute("data-focus-anchor");
	}, [containsFocus]);
	return /* @__PURE__ */ jsx(RowFocusContext, {
		value: reportContains,
		children: /* @__PURE__ */ jsx(StretchedLinkContext, {
			value: reportLink,
			children: /* @__PURE__ */ jsx(RowButtonContext, {
				value: reportButton,
				children: /* @__PURE__ */ jsx(RowDescriptionContext, {
					value: describe,
					children: /* @__PURE__ */ jsx("tr", {
						ref: setRef,
						"data-slot": "table-row",
						"data-row-item": item?.key,
						"aria-rowindex": item?.rowIndex,
						"data-focused": focused || void 0,
						"data-expanded": expanded || void 0,
						"data-tone": tone,
						"data-contains-focus": containsFocus || void 0,
						"data-stretched-link": hasLink || void 0,
						"data-row-button-host": hasButton || void 0,
						"aria-describedby": [describedBy, ...descriptions].filter(Boolean).join(" ") || void 0,
						className: cn("border-b border-[color:var(--cipher-line-soft)] transition-colors duration-(--cipher-duration-fast)", data_module_default.nativeTableRow, className),
						onClick: onClick && ((event) => {
							if (activatesRow(event)) onClick(event);
						}),
						onFocus: (event) => {
							onFocus?.(event);
							if (event.target === event.currentTarget && keyboardModality()) event.currentTarget.setAttribute("data-focus-ring", "");
						},
						onBlur: (event) => {
							onBlur?.(event);
							if (event.target === event.currentTarget) event.currentTarget.removeAttribute("data-focus-ring");
						},
						...props,
						children
					})
				})
			})
		})
	});
}
TableRow.displayName = "TableRow";
/**
* A TableBody's rows, rendered from a count and a row renderer so that a long table mounts only
* the rows near the visible part of whatever scrolls it: the page, a scroll area or sheet around
* the table, or the table's own capped container. Above 100 rows it windows by default. A row the
* user pressed or focused stays mounted, so state it holds (a revealed value, an open editor)
* survives scrolling away. Rows stay real table rows, so a sticky header, pinned columns and a
* column window keep working.
*/
function TableRows({ count, getKey, renderRow, rowCount, virtual, keepMounted, ref }) {
	const keys = Array.from({ length: count }, (_, index) => getKey(index));
	const { windowed, items, anchorRef, scrollToKey } = useRowWindow({
		enabled: virtual ?? count > 100,
		track: virtual !== false,
		keys,
		keepMounted
	});
	const [headRows, setHeadRows] = React.useState(1);
	const attachAnchor = React.useCallback((element) => {
		anchorRef(element);
		const head = element?.closest("table")?.tHead;
		if (element) setHeadRows(head?.rows.length ?? 0);
	}, [anchorRef]);
	const reportCount = React.useContext(RowCountContext);
	React.useLayoutEffect(() => {
		reportCount?.(windowed ? rowCount ?? count + headRows : void 0);
		return () => reportCount?.(void 0);
	}, [
		reportCount,
		windowed,
		count,
		headRows,
		rowCount
	]);
	React.useImperativeHandle(ref, () => ({ scrollToKey }), [scrollToKey]);
	return items.map((item) => item.type === "gap" ? /* @__PURE__ */ jsx("tr", {
		ref: item.anchor ? attachAnchor : void 0,
		"data-spacer": "",
		"aria-hidden": true,
		className: data_module_default.nativeTableGap,
		children: /* @__PURE__ */ jsx("td", { style: { height: item.height } })
	}, `\u0000gap:${item.id}`) : /* @__PURE__ */ jsx(RowItemContext, {
		value: windowed ? {
			key: keys[item.index],
			rowIndex: item.index + headRows + 1
		} : virtual !== false ? { key: keys[item.index] } : null,
		children: renderRow(item.index)
	}, keys[item.index]));
}
TableRows.displayName = "TableRows";
var pinStyle = (pinOffset, style) => pinOffset === void 0 ? style : {
	"--cipher-pin-offset": pinOffset,
	...style
};
/** Resolves a cell's pin: a selection cell without one pins to the start while it is the first cell of its row. */
function useCellPin(selection, pin, ref) {
	const auto = Boolean(selection) && pin === void 0;
	const [leading, setLeading] = React.useState(true);
	return [React.useCallback((element) => {
		if (auto) setLeading(element.previousElementSibling === null);
		if (typeof ref === "function") {
			const cleanup = ref(element);
			return () => {
				if (typeof cleanup === "function") cleanup();
				else ref(null);
			};
		}
		if (ref) ref.current = element;
		return () => {
			if (ref) ref.current = null;
		};
	}, [ref, auto]), auto ? leading ? "start" : void 0 : pin || void 0];
}
function TableHead({ selection, divider = true, pin, pinOffset, className, style, ref, ...props }) {
	const [setRef, cellPin] = useCellPin(selection, pin, ref);
	return /* @__PURE__ */ jsx("th", {
		ref: setRef,
		"data-slot": selection ? "table-selection" : "table-head",
		"data-divider": selection && !divider ? "false" : void 0,
		"data-pin": cellPin,
		className: cn(data_module_default.nativeTableHead, selection && data_module_default.tableSelectionCell, className),
		style: pinStyle(pinOffset, style),
		...props
	});
}
TableHead.displayName = "TableHead";
/** The one interactive header: a sort or menu trigger that fills its TableHead and takes hover on that cell alone. */
function TableHeadButton({ className, type = "button", children, ref, ...props }) {
	return /* @__PURE__ */ jsx("button", {
		ref,
		type,
		"data-slot": "table-head-button",
		"data-table-head-button": "",
		className: cn(data_module_default.tableSort, className),
		...props,
		children: React.Children.map(children, (child) => typeof child === "string" || typeof child === "number" ? /* @__PURE__ */ jsx("span", { children: child }) : child)
	});
}
TableHeadButton.displayName = "TableHeadButton";
function TableCell({ selection, divider = true, pin, pinOffset, className, style, children, ref, ...props }) {
	const [hasLink, reportLink] = useCellLinkHost();
	const [setRef, cellPin] = useCellPin(selection, pin, ref);
	return /* @__PURE__ */ jsx(CellLinkContext, {
		value: reportLink,
		children: /* @__PURE__ */ jsx("td", {
			ref: setRef,
			"data-slot": selection ? "table-selection" : "table-cell",
			"data-divider": selection && !divider ? "false" : void 0,
			"data-row-interactive": selection || void 0,
			"data-pin": cellPin,
			"data-cell-link": hasLink || void 0,
			className: cn(data_module_default.nativeTableCell, selection && data_module_default.tableSelectionCell, className),
			style: pinStyle(pinOffset, style),
			...props,
			children: cellPin === "viewport" ? /* @__PURE__ */ jsx("div", {
				className: data_module_default.viewportContent,
				children
			}) : children
		})
	});
}
TableCell.displayName = "TableCell";
function CellEditor({ edit, initial, onDone }) {
	const [draft, setDraft] = React.useState(initial);
	const [error, setError] = React.useState();
	const attempt = React.useRef(0);
	const closed = React.useRef(false);
	const errorId = React.useId();
	React.useEffect(() => {
		closed.current = false;
		return () => {
			closed.current = true;
			attempt.current += 1;
		};
	}, []);
	const close = (refocus) => {
		closed.current = true;
		attempt.current += 1;
		onDone(refocus);
	};
	const finish = async (blurred) => {
		if (closed.current) return;
		const next = edit.multiline ? draft : draft.trim();
		if (next === initial) return close(!blurred);
		attempt.current += 1;
		const started = attempt.current;
		const problem = await edit.validate?.(next);
		if (started !== attempt.current || closed.current) return;
		if (problem && !blurred) return setError(problem);
		if (problem) edit.onInvalidBlur?.(problem);
		else edit.onCommit(next);
		close(!blurred);
	};
	const control = {
		autoFocus: true,
		value: draft,
		placeholder: edit.placeholder,
		mono: edit.mono,
		"aria-label": edit.label,
		"aria-invalid": error ? true : void 0,
		"aria-describedby": error ? errorId : void 0,
		autoComplete: "off",
		spellCheck: false,
		onChange: (event) => {
			attempt.current += 1;
			setDraft(edit.transform ? edit.transform(event.target.value) : event.target.value);
			setError(void 0);
		},
		onKeyDown: (event) => {
			if (event.nativeEvent.isComposing) return;
			if (event.key === "Enter" && !event.shiftKey) {
				event.preventDefault();
				finish(false);
			} else if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				close(true);
			}
		},
		onBlur: () => finish(true)
	};
	return /* @__PURE__ */ jsxs("div", {
		className: data_module_default.cellEditor,
		"data-invalid": error ? "" : void 0,
		children: [edit.multiline ? /* @__PURE__ */ jsx(Textarea, {
			...control,
			rows: 1,
			maxRows: 6
		}) : /* @__PURE__ */ jsx(Input, {
			...control,
			invalid: Boolean(error)
		}), error && /* @__PURE__ */ jsx(FieldError, {
			id: errorId,
			children: error
		})]
	});
}
/** A TableCell that edits its value in place: click it, or press Enter or F2 on it, to open the editor. Enter or leaving the field commits, and Escape cancels. Without edit it is a plain TableCell. */
function EditableCell({ edit, children, className, onClick, onKeyDown, onBlur, tabIndex, ref, ...props }) {
	const [initial, setInitial] = React.useState();
	const cell = React.useRef(null);
	const opening = React.useRef(0);
	const open = async () => {
		if (!edit || initial !== void 0) return;
		opening.current += 1;
		const request = opening.current;
		const loaded = typeof edit.value === "string" ? edit.value : await edit.value();
		if (request === opening.current && loaded !== void 0) setInitial(loaded);
	};
	return /* @__PURE__ */ jsx(TableCell, {
		ref: (node) => {
			cell.current = node;
			if (typeof ref === "function") return ref(node);
			if (ref) ref.current = node;
		},
		"data-row-interactive": edit ? true : void 0,
		...props,
		className: cn(edit && data_module_default.editableCell, className),
		"data-editing": initial !== void 0 || void 0,
		tabIndex: edit ? initial === void 0 ? 0 : -1 : tabIndex,
		onClick: (event) => {
			onClick?.(event);
			if (!edit || initial !== void 0 || event.defaultPrevented) return;
			const hit = event.target.closest(interactiveTarget);
			if (hit && hit !== event.currentTarget) return;
			event.preventDefault();
			open();
		},
		onKeyDown: (event) => {
			onKeyDown?.(event);
			if (!edit || event.defaultPrevented || event.target !== event.currentTarget) return;
			if (event.key !== "Enter" && event.key !== "F2") return;
			event.preventDefault();
			open();
		},
		onBlur: (event) => {
			onBlur?.(event);
			if (initial === void 0) opening.current += 1;
		},
		children: edit && initial !== void 0 ? /* @__PURE__ */ jsx(CellEditor, {
			edit,
			initial,
			onDone: (refocus) => {
				opening.current += 1;
				setInitial(void 0);
				if (refocus) cell.current?.focus();
			}
		}) : children
	});
}
EditableCell.displayName = "EditableCell";
function TableCaption({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("caption", {
		ref,
		"data-slot": "table-caption",
		className: cn(data_module_default.nativeTableCaption, className),
		...props
	});
}
TableCaption.displayName = "TableCaption";
function TableRowActions({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("div", {
		ref,
		...props,
		"data-slot": "table-row-actions",
		className: cn(data_module_default.tableRowActions, className)
	});
}
TableRowActions.displayName = "TableRowActions";
function TableRowIndicators({ className, ref, ...props }) {
	return /* @__PURE__ */ jsx("span", {
		ref,
		...props,
		"data-slot": "table-row-indicators",
		className: cn(data_module_default.tableRowIndicators, className)
	});
}
TableRowIndicators.displayName = "TableRowIndicators";
function TableActionsHead({ slots = 1, className, style, children = "Actions", ref, ...props }) {
	return /* @__PURE__ */ jsx("th", {
		ref,
		scope: "col",
		...props,
		"data-slot": "table-actions-head",
		"data-actions": true,
		className: cn(data_module_default.nativeTableHead, data_module_default.tableActions, className),
		style: {
			"--cipher-row-action-slots": slots,
			...style
		},
		children: /* @__PURE__ */ jsx("span", {
			className: data_module_default.sr,
			children
		})
	});
}
TableActionsHead.displayName = "TableActionsHead";
function TableActionsCell({ slots = 1, className, style, ref, ...props }) {
	return /* @__PURE__ */ jsx("td", {
		ref,
		...props,
		"data-slot": "table-actions-cell",
		"data-actions": true,
		"data-row-interactive": true,
		className: cn(data_module_default.nativeTableCell, data_module_default.tableActions, className),
		style: {
			"--cipher-row-action-slots": slots,
			...style
		}
	});
}
TableActionsCell.displayName = "TableActionsCell";
/** A full-width header row that names the rows under it. Put it first in its own TableBody, one body per group. */
function TableGroupRow({ label, meta, actions, checkbox, selectable = checkbox !== void 0, colSpan, actionSlots, className, ref, ...props }) {
	const cellRole = props.role === void 0 ? void 0 : "cell";
	return /* @__PURE__ */ jsxs("tr", {
		ref,
		"data-slot": "table-group-row",
		className: cn(data_module_default.tableGroupRow, className),
		...props,
		children: [
			selectable && /* @__PURE__ */ jsx(TableCell, {
				selection: true,
				role: cellRole,
				children: checkbox
			}),
			/* @__PURE__ */ jsx("th", {
				scope: "rowgroup",
				colSpan,
				className: data_module_default.tableGroupHead,
				role: props.role === void 0 ? void 0 : "rowheader",
				children: /* @__PURE__ */ jsxs("div", {
					className: data_module_default.tableGroupLabel,
					children: [label, meta !== void 0 && /* @__PURE__ */ jsx("span", {
						className: data_module_default.tableGroupMeta,
						children: meta
					})]
				})
			}),
			actionSlots !== void 0 && /* @__PURE__ */ jsx(TableActionsCell, {
				slots: actionSlots,
				"data-pin": "true",
				role: cellRole,
				children: actions
			})
		]
	});
}
TableGroupRow.displayName = "TableGroupRow";
/** Skeleton rows for a table on screen while its rows load: the same shapes, row height and data-loading marking as DataTable loading. */
function TableLoadingRows({ columns, rows = 5, selectable = false, actionSlots, label }) {
	const cells = typeof columns === "number" ? Array.from({ length: columns }, () => ({})) : columns;
	return Array.from({ length: Math.max(1, Math.floor(rows)) }, (_, index) => /* @__PURE__ */ jsxs(TableRow, {
		"aria-hidden": index > 0 || !label || void 0,
		"data-loading": true,
		children: [
			selectable && /* @__PURE__ */ jsx(TableCell, {
				selection: true,
				children: /* @__PURE__ */ jsx("div", {
					className: data_module_default.tableSelection,
					children: /* @__PURE__ */ jsx(Skeleton, {
						width: "var(--cipher-size-icon)",
						height: "var(--cipher-size-icon)"
					})
				})
			}),
			cells.map((column, cell) => /* @__PURE__ */ jsxs(TableCell, {
				className: column.actions ? data_module_default.tableActions : void 0,
				style: column.style,
				"data-actions": column.actions || void 0,
				"data-pin": column.pin ?? column.actions,
				children: [index === 0 && cell === 0 && label && /* @__PURE__ */ jsx("span", {
					className: data_module_default.sr,
					role: "status",
					children: label
				}), column.actions ? /* @__PURE__ */ jsx(TableRowActions, { children: /* @__PURE__ */ jsx(Skeleton, {
					width: "var(--cipher-size-glyph)",
					height: "var(--cipher-size-glyph)"
				}) }) : /* @__PURE__ */ jsx(Skeleton, {
					className: data_module_default.tableSkeleton,
					"data-primary": column.primary || void 0,
					style: { maxWidth: column.maxWidth }
				})]
			}, cell)),
			actionSlots !== void 0 && /* @__PURE__ */ jsx(TableActionsCell, {
				slots: actionSlots,
				"data-pin": "true",
				children: /* @__PURE__ */ jsx(TableRowActions, { children: Array.from({ length: actionSlots }, (__, slot) => /* @__PURE__ */ jsx("span", {
					className: data_module_default.tableRowActionSkeleton,
					children: /* @__PURE__ */ jsx(Skeleton, {
						width: "var(--cipher-size-glyph)",
						height: "var(--cipher-size-glyph)"
					})
				}, slot)) })
			})
		]
	}, `loading-${index}`));
}
var stop = (event) => event.stopPropagation();
var opensMenu = (action) => action.menu !== void 0 && !action.disabledReason && !action.loading;
function RowActionButton({ action, label, defaultOpen }) {
	const reason = action.disabledReason;
	const button = /* @__PURE__ */ jsxs(Button, {
		variant: "ghost",
		size: "icon-row",
		iconOnly: true,
		disabledReason: reason,
		loading: action.loading,
		onClick: (event) => {
			stop(event);
			action.onSelect?.();
		},
		children: [/* @__PURE__ */ jsx(Icon, { icon: action.icon }), /* @__PURE__ */ jsx("span", {
			className: "sr-only",
			children: `${action.label} for ${label}`
		})]
	});
	if (!opensMenu(action)) return /* @__PURE__ */ jsx(Tooltip, {
		content: reason ? void 0 : action.label,
		children: /* @__PURE__ */ jsx("span", {
			className: data_module_default.tableRowActionSlot,
			children: button
		})
	});
	return /* @__PURE__ */ jsxs(DropdownMenu, {
		defaultOpen,
		children: [/* @__PURE__ */ jsx(Tooltip, {
			content: action.label,
			children: /* @__PURE__ */ jsx("span", {
				className: data_module_default.tableRowActionSlot,
				children: /* @__PURE__ */ jsx(DropdownMenuTrigger, {
					asChild: true,
					children: button
				})
			})
		}), /* @__PURE__ */ jsx(DropdownMenuContent, {
			align: "end",
			children: action.menu
		})]
	});
}
function RowActionItem({ action }) {
	if (opensMenu(action)) return /* @__PURE__ */ jsxs(DropdownMenuSub, { children: [/* @__PURE__ */ jsxs(DropdownMenuSubTrigger, { children: [/* @__PURE__ */ jsx(Icon, { icon: action.icon }), action.label] }), /* @__PURE__ */ jsx(DropdownMenuSubContent, { children: action.menu })] });
	return /* @__PURE__ */ jsxs(DropdownMenuItem, {
		disabled: Boolean(action.disabledReason) || action.loading,
		description: action.disabledReason,
		onSelect: action.onSelect,
		children: [/* @__PURE__ */ jsx(Icon, { icon: action.icon }), action.label]
	});
}
var ROW_REST_MS = 120;
var MORE = -1;
var menuOpenKeys = /* @__PURE__ */ new Set([
	"Enter",
	" ",
	"ArrowDown"
]);
var groupButtons = (node) => Array.from(node?.querySelectorAll("button") ?? []);
function IdleRowButton({ disabledReason, children, ...props }) {
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		"data-slot": "button",
		"data-variant": "ghost",
		"data-size": "icon-row",
		"data-cipher-button": "",
		"data-disabled-reason": disabledReason ? "" : void 0,
		"aria-disabled": disabledReason || props.disabled ? true : void 0,
		"aria-description": disabledReason,
		className: cn(buttonVariants({
			variant: "ghost",
			size: "icon-row"
		}), button_geometry_module_default.iconOnly),
		...props,
		children: /* @__PURE__ */ jsx("span", {
			"data-press": "",
			children
		})
	});
}
function RowActions({ label, inline: inlineActions = [], menu: moreMenu, menuLabel = "More actions", menuDisabledReason: moreDisabledReason, lazy = false, folded = false, open, defaultOpen, onOpenChange, onMenuCloseAutoFocus, className, ref, ...props }) {
	const foldable = folded && inlineActions.length > 0;
	const showMore = moreMenu !== void 0 && !moreDisabledReason;
	const inline = foldable ? [] : inlineActions;
	const menu = foldable ? /* @__PURE__ */ jsxs(Fragment, { children: [
		inlineActions.map((action) => /* @__PURE__ */ jsx(RowActionItem, { action }, action.label)),
		showMore && /* @__PURE__ */ jsx(DropdownMenuSeparator, {}),
		showMore && moreMenu
	] }) : moreMenu;
	const menuDisabledReason = foldable ? void 0 : moreDisabledReason;
	const [live, setLive] = React.useState(!lazy || Boolean(open || defaultOpen));
	const [openOnMount, setOpenOnMount] = React.useState();
	const group = React.useRef(null);
	const restoreFocus = React.useRef(-1);
	if (!live && (!lazy || open || inline.some((action) => action.loading))) setLive(true);
	const setGroup = React.useCallback((node) => {
		group.current = node;
		if (typeof ref === "function") ref(node);
		else if (ref) ref.current = node;
	}, [ref]);
	React.useEffect(() => {
		const node = group.current;
		if (live || !node) return void 0;
		const row = node.closest("tr") ?? node;
		let rest;
		const wake = () => setLive(true);
		const settle = (event) => {
			if (event.pointerType === "touch") return;
			clearTimeout(rest);
			rest = setTimeout(wake, ROW_REST_MS);
		};
		const leave = () => clearTimeout(rest);
		const enterActions = (event) => {
			if (event.pointerType !== "touch") wake();
		};
		const focus = (event) => {
			restoreFocus.current = groupButtons(node).indexOf(event.target);
			wake();
		};
		row.addEventListener("pointerenter", settle);
		row.addEventListener("pointermove", settle);
		row.addEventListener("pointerleave", leave);
		row.addEventListener("focusin", focus);
		node.addEventListener("pointerenter", enterActions);
		return () => {
			clearTimeout(rest);
			row.removeEventListener("pointerenter", settle);
			row.removeEventListener("pointermove", settle);
			row.removeEventListener("pointerleave", leave);
			row.removeEventListener("focusin", focus);
			node.removeEventListener("pointerenter", enterActions);
		};
	}, [live]);
	React.useEffect(() => {
		if (live && openOnMount !== void 0) setOpenOnMount(void 0);
	}, [live, openOnMount]);
	React.useLayoutEffect(() => {
		const index = restoreFocus.current;
		restoreFocus.current = -1;
		const button = live && index >= 0 ? groupButtons(group.current)[index] : void 0;
		if (button) queueMicrotask(() => button.focus({ preventScroll: true }));
	}, [live]);
	if (!live) {
		const openMenu = (index) => {
			setOpenOnMount(index);
			setLive(true);
			if (index === MORE) onOpenChange?.(true);
		};
		const menuTrigger = (index) => ({
			"data-slot": "dropdown-menu-trigger",
			"aria-haspopup": "menu",
			"aria-expanded": false,
			onClick: stop,
			onPointerDown: (event) => {
				if (event.button !== 0 || event.ctrlKey) return;
				event.preventDefault();
				openMenu(index);
			},
			onKeyDown: (event) => {
				if (!menuOpenKeys.has(event.key)) return;
				event.preventDefault();
				restoreFocus.current = groupButtons(group.current).indexOf(event.currentTarget);
				openMenu(index);
			}
		});
		return /* @__PURE__ */ jsxs(TableRowActions, {
			ref: setGroup,
			className,
			...props,
			children: [inline.map((action, index) => /* @__PURE__ */ jsx("span", {
				className: data_module_default.tableRowActionSlot,
				children: /* @__PURE__ */ jsxs(IdleRowButton, {
					disabledReason: action.disabledReason,
					...opensMenu(action) ? menuTrigger(index) : {
						onMouseDown: (event) => event.preventDefault(),
						onClick: (event) => {
							stop(event);
							restoreFocus.current = groupButtons(group.current).indexOf(event.currentTarget);
							setLive(true);
							if (!action.disabledReason) action.onSelect?.();
						}
					},
					children: [/* @__PURE__ */ jsx(Icon, { icon: action.icon }), /* @__PURE__ */ jsx("span", {
						className: "sr-only",
						children: `${action.label} for ${label}`
					})]
				})
			}, action.label)), menu !== void 0 && /* @__PURE__ */ jsx("span", {
				className: data_module_default.tableRowActionSlot,
				children: /* @__PURE__ */ jsxs(IdleRowButton, {
					...menuTrigger(MORE),
					disabled: Boolean(menuDisabledReason),
					"data-disabled": menuDisabledReason ? "" : void 0,
					"aria-description": menuDisabledReason,
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "more",
						"data-button-icon": ""
					}), /* @__PURE__ */ jsx("span", {
						className: "sr-only",
						children: `${menuLabel} for ${label}`
					})]
				})
			})]
		});
	}
	return /* @__PURE__ */ jsxs(TableRowActions, {
		ref: setGroup,
		className,
		...props,
		children: [inline.map((action, index) => /* @__PURE__ */ jsx(RowActionButton, {
			action,
			label,
			defaultOpen: openOnMount === index
		}, action.label)), menu !== void 0 && /* @__PURE__ */ jsxs(DropdownMenu, {
			open,
			defaultOpen: defaultOpen || openOnMount === MORE,
			onOpenChange,
			children: [/* @__PURE__ */ jsx(Tooltip, {
				content: menuDisabledReason ?? menuLabel,
				children: /* @__PURE__ */ jsx("span", {
					className: data_module_default.tableRowActionSlot,
					children: /* @__PURE__ */ jsx(DropdownMenuTrigger, {
						asChild: true,
						disabled: Boolean(menuDisabledReason),
						children: /* @__PURE__ */ jsx(Button, {
							variant: "ghost",
							size: "icon-row",
							icon: "more",
							iconOnly: true,
							"aria-description": menuDisabledReason,
							onClick: stop,
							children: `${menuLabel} for ${label}`
						})
					})
				})
			}), /* @__PURE__ */ jsx(DropdownMenuContent, {
				align: "end",
				onCloseAutoFocus: onMenuCloseAutoFocus,
				children: menu
			})]
		})]
	});
}
RowActions.displayName = "RowActions";
var editableTarget = (target) => target instanceof Element && Boolean(target.closest("input, textarea, select, [contenteditable=\"\"], [contenteditable=\"true\"]"));
function MountSignal({ onChange }) {
	React.useEffect(() => {
		onChange(true);
		return () => onChange(false);
	}, [onChange]);
	return null;
}
/**
* Opens a row's actions as a right-click menu on the whole row: the inline actions first, then the
* More menu items after a separator, from the same nodes RowActions renders. Shift+F10 and the Menu key
* open it on a focused row; inputs and editable cells keep the browser's own menu.
*/
function RowContextMenu({ label, inline = [], menu, menuDisabledReason, children }) {
	const [open, setOpen] = React.useState(false);
	const [present, setPresent] = React.useState(false);
	const row = React.useRef(null);
	const showMenu = menu !== void 0 && !menuDisabledReason;
	const rowProps = children.props;
	if (rowProps["data-row-kind"] || rowProps["data-loading"] || rowProps["data-spacer"] || !inline.length && !showMenu) return children;
	const { onContextMenuCapture, tabIndex } = children.props;
	return /* @__PURE__ */ jsxs(ContextMenu, {
		onOpenChange: (next) => {
			setOpen(next);
			if (next) setPresent(true);
		},
		children: [/* @__PURE__ */ jsx(ContextMenuTrigger, {
			ref: row,
			asChild: true,
			className: "select-text",
			children: React.cloneElement(children, {
				tabIndex: tabIndex ?? -1,
				"data-menu-open": open || void 0,
				onContextMenuCapture: (event) => {
					onContextMenuCapture?.(event);
					if (editableTarget(event.target)) event.stopPropagation();
				}
			})
		}), present && /* @__PURE__ */ jsxs(ContextMenuContent, {
			"aria-label": `Actions for ${label}`,
			onCloseAutoFocus: (event) => {
				event.preventDefault();
				row.current?.focus({ preventScroll: true });
			},
			children: [
				inline.map((action) => /* @__PURE__ */ jsx(RowActionItem, { action }, action.label)),
				inline.length > 0 && showMenu && /* @__PURE__ */ jsx(DropdownMenuSeparator, {}),
				showMenu && menu,
				/* @__PURE__ */ jsx(MountSignal, { onChange: setPresent })
			]
		})]
	});
}
RowContextMenu.displayName = "RowContextMenu";
var rowActionSlots = (inline, menu) => Math.max(1, inline + (menu ? 1 : 0));
export { EditableCell, RowActions, RowContextMenu, Table, TableActionsCell, TableActionsHead, TableBody, TableCaption, TableCell, TableFooter, TableGroupRow, TableHead, TableHeadButton, TableHeader, TableLoadingRows, TableRow, TableRowActions, TableRowIndicators, TableRows, rowActionSlots };

//# sourceMappingURL=table.js.map