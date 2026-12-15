"use client";
import { cn } from "../lib/utils.js";
import { useScheme, useToastLayer } from "../scope.js";
import { Icon } from "./icon.js";
import { Spinner } from "./spinner.js";
import sonner_module_default from "./sonner.module.js";
import { ToastStack } from "./toast-stack.js";
import * as React from "react";
import { createPortal } from "react-dom";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Toaster as Toaster$1, toast as toast$1, useSonner } from "sonner";
// src/ui/sonner.tsx
var TOASTER_ID = "cipher";
var ERROR_TOAST_DURATION = 1e4;
var errorTimeouts = /* @__PURE__ */ new Map();
var errorGeneration = 0;
var routed = (data) => ({
	...data,
	toasterId: data?.toasterId ?? "cipher"
});
var toast = Object.assign((message, data) => toast$1(message, routed(data)), {
	success: (message, data) => toast$1.success(message, routed(data)),
	error: (message, data) => {
		const options = routed({
			...data,
			duration: Infinity
		});
		const id = toast$1.error(message, options);
		if (data?.action || data?.cancel || data?.duration === Infinity) errorTimeouts.delete(id);
		else errorTimeouts.set(id, {
			left: data?.duration || ERROR_TOAST_DURATION,
			generation: errorGeneration += 1,
			toasterId: options.toasterId ?? "cipher"
		});
		return id;
	},
	info: (message, data) => toast$1.info(message, routed(data)),
	warning: (message, data) => toast$1.warning(message, routed(data)),
	loading: (message, data) => toast$1.loading(message, routed(data)),
	message: (message, data) => toast$1.message(message, routed(data)),
	promise: (promise, data) => toast$1.promise(promise, {
		...data,
		toasterId: data?.toasterId ?? "cipher"
	}),
	custom: (jsx, data) => toast$1.custom(jsx, routed(data)),
	dismiss: (id) => {
		if (id !== void 0) return toast$1.dismiss(id);
		toast$1.getToasts().filter((item) => "toasterId" in item && item.toasterId === "cipher").forEach((item) => toast$1.dismiss(item.id));
	}
});
var mountedToasters = /* @__PURE__ */ new Map();
var toasterListeners = /* @__PURE__ */ new Set();
var subscribeToasters = (listener) => {
	toasterListeners.add(listener);
	return () => {
		toasterListeners.delete(listener);
	};
};
var updateToasters = (id, change) => {
	mountedToasters.set(id, change(mountedToasters.get(id) ?? []));
	toasterListeners.forEach((listener) => listener());
};
var useOwnsToaster = (id) => {
	const [token] = React.useState(() => ({}));
	React.useLayoutEffect(() => {
		updateToasters(id, (tokens) => [...tokens, token]);
		return () => updateToasters(id, (tokens) => tokens.filter((item) => item !== token));
	}, [id, token]);
	return React.useSyncExternalStore(subscribeToasters, () => mountedToasters.get(id)?.[0] === token, () => false);
};
var announcementKey = (item) => `${item.id}:${item.type ?? "default"}:${spoken(item.title)}`;
var spoken = (value) => {
	if (typeof value === "string" || typeof value === "number") return String(value);
	if (!React.isValidElement(value)) return "";
	if (value.type !== React.Fragment && typeof value.type !== "string") return "";
	return React.Children.toArray(value.props.children).map(spoken).filter(Boolean).join(" ");
};
var announce = (fresh) => fresh.length ? {
	key: fresh.map(announcementKey).join("|"),
	text: fresh.map((item) => [spoken(item.title), spoken(item.description)].filter(Boolean).join(" ")).join(" ")
} : null;
var ToastAnnouncer = ({ toasterId }) => {
	const keys = useSonner().toasts.filter((item) => (item.toasterId ?? void 0) === toasterId).map((item) => ({
		item,
		key: announcementKey(item)
	}));
	const joined = keys.map(({ key }) => key).join("\n");
	const [previous, setPrevious] = React.useState(joined);
	const [polite, setPolite] = React.useState(null);
	const [assertive, setAssertive] = React.useState(null);
	if (previous !== joined) {
		setPrevious(joined);
		const known = new Set(previous.split("\n"));
		const fresh = keys.filter(({ key }) => !known.has(key)).map(({ item }) => item);
		const errors = announce(fresh.filter((item) => item.type === "error"));
		const others = announce(fresh.filter((item) => item.type !== "error"));
		if (errors) setAssertive(errors);
		if (others) setPolite(others);
	}
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
		role: "status",
		className: "sr-only",
		"data-slot": "toast-live-polite",
		children: polite && /* @__PURE__ */ jsx("p", { children: polite.text }, polite.key)
	}), /* @__PURE__ */ jsx("div", {
		role: "alert",
		className: "sr-only",
		"data-slot": "toast-live-assertive",
		children: assertive && /* @__PURE__ */ jsx("p", { children: assertive.text }, assertive.key)
	})] });
};
var interacting = () => document.hidden || document.querySelector("[data-sonner-toaster]:hover") !== null || document.activeElement?.closest("[data-sonner-toaster]") != null;
var ErrorTimeouts = ({ toasterId }) => {
	const toasts = useSonner().toasts.filter((item) => (item.toasterId ?? void 0) === toasterId);
	const present = toasts.map((item) => `${item.id}:${item.type}`).join("\n");
	React.useEffect(() => {
		errorTimeouts.forEach((entry, id) => {
			if (entry.toasterId !== toasterId) return;
			if (!toasts.some((item) => item.id === id && item.type === "error")) errorTimeouts.delete(id);
		});
	}, [present, toasterId]);
	const timed = toasts.flatMap((item) => {
		const entry = item.type === "error" ? errorTimeouts.get(item.id) : void 0;
		return entry ? [{
			id: item.id,
			generation: entry.generation
		}] : [];
	});
	const key = timed.map(({ id, generation }) => `${id}:${generation}`).join("\n");
	const [paused, setPaused] = React.useState(() => typeof document !== "undefined" && interacting());
	React.useEffect(() => {
		const update = () => queueMicrotask(() => setPaused(interacting()));
		const events = [
			"pointerover",
			"pointerout",
			"focusin",
			"focusout"
		];
		events.forEach((name) => document.addEventListener(name, update));
		document.addEventListener("visibilitychange", update);
		update();
		return () => {
			events.forEach((name) => document.removeEventListener(name, update));
			document.removeEventListener("visibilitychange", update);
		};
	}, []);
	React.useEffect(() => {
		if (paused || !key) return void 0;
		const started = Date.now();
		const timers = timed.map(({ id }) => window.setTimeout(() => {
			errorTimeouts.delete(id);
			toast$1.dismiss(id);
		}, errorTimeouts.get(id)?.left));
		return () => {
			timers.forEach((timer) => window.clearTimeout(timer));
			const elapsed = Date.now() - started;
			timed.forEach(({ id, generation }) => {
				const entry = errorTimeouts.get(id);
				if (entry?.generation === generation) entry.left = Math.max(0, entry.left - elapsed);
			});
		};
	}, [key, paused]);
	return null;
};
var Toaster = ({ ...props }) => {
	const resolvedTheme = useScheme();
	const layer = useToastLayer();
	const owns = useOwnsToaster(props.id ?? "cipher");
	const position = props.position ?? "bottom-center";
	React.useLayoutEffect(() => {
		if (!owns || !layer) return void 0;
		const positions = () => layer.getAttribute("data-toast-position")?.split(" ") ?? [];
		layer.setAttribute("data-toast-position", [...positions(), position].join(" "));
		return () => {
			const rest = positions();
			rest.splice(rest.indexOf(position), 1);
			if (rest.length) layer.setAttribute("data-toast-position", rest.join(" "));
			else layer.removeAttribute("data-toast-position");
		};
	}, [
		owns,
		layer,
		position
	]);
	if (!owns) return null;
	const toasterId = props.id ?? "cipher";
	const toaster = /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx(ToastAnnouncer, { toasterId }),
		/* @__PURE__ */ jsx(ErrorTimeouts, { toasterId }),
		/* @__PURE__ */ jsx(Toaster$1, {
			ref: (node) => node?.setAttribute("aria-live", "off"),
			theme: props.theme ?? resolvedTheme ?? "system",
			className: sonner_module_default.toaster,
			expand: true,
			closeButton: true,
			gap: 8,
			icons: {
				success: /* @__PURE__ */ jsx(Icon, {
					name: "check-c",
					className: "size-4"
				}),
				info: /* @__PURE__ */ jsx(Icon, {
					name: "info",
					className: "size-4"
				}),
				warning: /* @__PURE__ */ jsx(Icon, {
					name: "alert",
					className: "size-4"
				}),
				error: /* @__PURE__ */ jsx(Icon, {
					name: "alert-c",
					className: "size-4"
				}),
				loading: /* @__PURE__ */ jsx(Spinner, {}),
				close: /* @__PURE__ */ jsx(Icon, { name: "x" })
			},
			style: { "--width": "min(var(--cipher-size-toast), calc(100vw - 2 * var(--cipher-space-16)))" },
			toastOptions: {
				unstyled: true,
				closeButtonAriaLabel: "Dismiss notification",
				classNames: {
					toast: sonner_module_default.toast,
					icon: cn(sonner_module_default.icon, "cipher-lead-block"),
					content: sonner_module_default.content,
					title: sonner_module_default.title,
					description: sonner_module_default.description,
					actionButton: sonner_module_default.action,
					closeButton: sonner_module_default.close
				}
			},
			...props,
			position,
			id: toasterId
		})
	] });
	return layer ? createPortal(toaster, layer) : toaster;
};
export { TOASTER_ID, ToastStack, Toaster, toast };

//# sourceMappingURL=sonner.js.map