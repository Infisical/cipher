"use client";
import { assignRef, useDescendantFlags } from "../lib/descendant-flags.js";
import { useFieldControlAttributes, useFieldEdit } from "../lib/field-context.js";
import { cn } from "../lib/utils.js";
import { fieldBoxFlags, fieldBoxWatch } from "./input.js";
import controls_module_default from "./controls.module.js";
import time_input_module_default from "./time-input.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/ui/time-input.tsx
var pastedTime = /^\s*(\d{1,2})[:.h]?(\d{2})(?::\d{2}(?:\.\d+)?)?\s*(?:([ap])\.?m?\.?)?\s*$/i;
var pad = (value) => String(value).padStart(2, "0");
var parse = (value) => {
	const match = /^(\d{1,2}):(\d{2})/.exec(value);
	const hour = Number(match?.[1]);
	const minute = Number(match?.[2]);
	if (!match || hour > 23 || minute > 59) return { pm: false };
	return {
		hour,
		minute,
		pm: hour >= 12
	};
};
var format = ({ hour, minute }) => hour === void 0 || minute === void 0 ? "" : `${pad(hour)}:${pad(minute)}`;
var localeTime = (locale, hourCycle) => {
	const formatter = new Intl.DateTimeFormat(locale, {
		hour: "numeric",
		minute: "2-digit",
		hourCycle: hourCycle && (hourCycle === 12 ? "h12" : "h23")
	});
	const parts = (hour) => formatter.formatToParts(new Date(2e3, 0, 1, hour));
	const dayPeriod = (hour) => parts(hour).find((part) => part.type === "dayPeriod")?.value ?? (hour < 12 ? "AM" : "PM");
	const order = parts(13).map((part) => part.type);
	const cycle = formatter.resolvedOptions().hourCycle;
	return {
		twelve: cycle === "h11" || cycle === "h12",
		periodFirst: order.indexOf("dayPeriod") > -1 && order.indexOf("dayPeriod") < order.indexOf("hour"),
		periods: [dayPeriod(1), dayPeriod(13)]
	};
};
function TimeInput({ value, onChange, hourCycle, locale, size = "sm", width, invalid, disabled, readOnly, className, id, "aria-labelledby": labelledBy, "aria-describedby": describedBy, "aria-invalid": ariaInvalid, ref, ...props }) {
	const field = useFieldControlAttributes({
		id,
		"aria-labelledby": labelledBy,
		"aria-describedby": describedBy,
		"aria-invalid": ariaInvalid
	});
	const fieldEdit = useFieldEdit();
	const clock = React.useMemo(() => localeTime(locale, hourCycle), [locale, hourCycle]);
	const { twelve } = clock;
	const [parts, setParts] = React.useState(() => parse(value));
	const [synced, setSynced] = React.useState(value);
	if (value !== synced) {
		setSynced(value);
		setParts(parse(value));
	}
	const typed = React.useRef({ text: "" });
	const refs = React.useRef({});
	const boxRef = useDescendantFlags(fieldBoxFlags, fieldBoxWatch);
	const order = twelve ? clock.periodFirst ? [
		"period",
		"hour",
		"minute"
	] : [
		"hour",
		"minute",
		"period"
	] : ["hour", "minute"];
	const locked = disabled || readOnly;
	const longestPeriod = clock.periods.reduce((longest, label) => label.length > longest.length ? label : longest);
	const commit = (next) => {
		setParts(next);
		fieldEdit();
		const text = format(next);
		if (text === synced) return;
		setSynced(text);
		onChange(text);
	};
	const focus = (segment) => {
		typed.current = { text: "" };
		if (segment) refs.current[segment]?.focus();
	};
	const step = (segment) => order[order.indexOf(segment) + 1];
	const back = (segment) => order[order.indexOf(segment) - 1];
	const withHour = (next) => {
		const pm = next.pm ?? parts.pm;
		const hour = next.hour ?? parts.hour;
		return {
			...parts,
			...next,
			pm,
			hour: hour === void 0 ? void 0 : hour % 12 + (pm ? 12 : 0)
		};
	};
	const shift = (segment, delta) => {
		if (segment === "period") return commit(withHour({ pm: !parts.pm }));
		if (segment === "minute") return commit({
			...parts,
			minute: ((parts.minute ?? (delta > 0 ? -1 : 0)) + delta + 60) % 60
		});
		const hour = ((parts.hour ?? (delta > 0 ? -1 : 0)) + delta + 24) % 24;
		commit({
			...parts,
			hour,
			pm: hour >= 12
		});
	};
	const type = (segment, digit) => {
		if (segment === "period") return;
		const max = segment === "minute" ? 59 : twelve ? 12 : 23;
		const previous = typed.current.segment === segment ? typed.current.text : "";
		const text = Number(previous + digit) > max ? digit : previous + digit;
		typed.current = {
			segment,
			text
		};
		const amount = Number(text);
		if (segment === "minute") commit({
			...parts,
			minute: amount
		});
		else if (twelve) commit(withHour({ hour: amount }));
		else commit({
			...parts,
			hour: amount,
			pm: amount >= 12
		});
		if (text.length === 2 || amount * 10 > max) focus(step(segment));
	};
	const clear = (segment) => {
		typed.current = { text: "" };
		if (segment === "period") return;
		commit({
			...parts,
			[segment]: void 0
		});
	};
	const display = (segment) => {
		if (segment === "period") return clock.periods[parts.pm ? 1 : 0];
		const amount = parts[segment];
		if (amount === void 0) return "";
		return pad(segment === "hour" && twelve ? amount % 12 || 12 : amount);
	};
	const labels = {
		hour: "Hours",
		minute: "Minutes",
		period: "AM/PM"
	};
	return /* @__PURE__ */ jsx("div", {
		ref: boxRef,
		role: "group",
		"data-slot": "time-input",
		"data-size": size,
		"data-width": width,
		"data-field-box": "",
		className: cn(controls_module_default.field, controls_module_default.fieldBox, time_input_module_default.timeInput, className),
		"aria-labelledby": field["aria-labelledby"],
		...props,
		onPointerDown: (event) => {
			props.onPointerDown?.(event);
			if (event.target !== event.currentTarget) return;
			event.preventDefault();
			focus(order.find((segment) => segment !== "period" && parts[segment] === void 0) ?? order[0]);
		},
		onPaste: (event) => {
			props.onPaste?.(event);
			if (locked) return;
			const match = pastedTime.exec(event.clipboardData.getData("text"));
			if (!match) return;
			event.preventDefault();
			const hour = Number(match[1]);
			const minute = Number(match[2]);
			if (hour > 23 || minute > 59) return;
			typed.current = { text: "" };
			const pm = match[3] ? match[3].toLowerCase() === "p" : void 0;
			commit(pm === void 0 || hour > 12 ? {
				hour,
				minute,
				pm: hour >= 12
			} : {
				hour: hour % 12 + (pm ? 12 : 0),
				minute,
				pm
			});
		},
		children: order.map((segment, index) => /* @__PURE__ */ jsxs(React.Fragment, { children: [index > 0 && /* @__PURE__ */ jsx("span", {
			"aria-hidden": "true",
			className: time_input_module_default.separator,
			"data-period": segment === "period" || order[index - 1] === "period" || void 0,
			children: segment === "minute" ? ":" : ""
		}), /* @__PURE__ */ jsxs("span", {
			className: time_input_module_default.slot,
			children: [/* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				className: time_input_module_default.sizer,
				children: segment === "period" ? longestPeriod : "00"
			}), /* @__PURE__ */ jsx("input", {
				ref: (element) => {
					refs.current[segment] = element;
					if (segment === "hour") assignRef(ref, element);
				},
				id: segment === "hour" ? field.id : void 0,
				type: "text",
				inputMode: segment === "period" ? "text" : "numeric",
				autoComplete: "off",
				spellCheck: false,
				"data-field-control": "",
				"data-segment": segment,
				"data-placeholder": segment === "period" && parts.hour === void 0 || void 0,
				className: cn(controls_module_default.bare, time_input_module_default.segment),
				value: display(segment),
				placeholder: segment === "period" ? void 0 : "--",
				disabled,
				readOnly,
				"aria-label": labels[segment],
				"aria-invalid": invalid || field["aria-invalid"] || void 0,
				"aria-describedby": field["aria-describedby"],
				onFocus: () => {
					typed.current = { text: "" };
				},
				onChange: (event) => {
					if (locked) return;
					const native = event.nativeEvent;
					if (native.inputType?.startsWith("delete")) return clear(segment);
					const key = native.data?.slice(-1) ?? "";
					if (event.target.value === key) typed.current = { text: "" };
					if (/\d/.test(key)) return type(segment, key);
					if (segment === "period" && /[ap]/i.test(key)) return commit(withHour({ pm: key.toLowerCase() === "p" }));
					if (/[:.\s]/.test(key)) focus(step(segment));
				},
				onKeyDown: (event) => {
					if (event.key === "ArrowRight" && step(segment)) {
						event.preventDefault();
						focus(step(segment));
					} else if (event.key === "ArrowLeft" && back(segment)) {
						event.preventDefault();
						focus(back(segment));
					} else if ((event.key === "ArrowUp" || event.key === "ArrowDown") && !locked) {
						event.preventDefault();
						typed.current = { text: "" };
						shift(segment, event.key === "ArrowUp" ? 1 : -1);
					} else if ((event.key === "Backspace" || event.key === "Delete") && !locked) {
						event.preventDefault();
						typed.current = { text: "" };
						if (segment !== "period" && parts[segment] !== void 0) clear(segment);
						else if (event.key === "Backspace") focus(back(segment));
					}
				}
			})]
		})] }, segment))
	});
}
TimeInput.displayName = "TimeInput";
export { TimeInput };

//# sourceMappingURL=time-input.js.map