"use client";
import { hueScope } from "./lib/hue.js";
import { usePresenceCount } from "./lib/presence-count.js";
import { watchScrollEdges } from "./lib/scroll-edges.js";
import { defaultTheme, themeScheme, toTheme } from "./lib/theme-registry.js";
import { cn } from "./lib/utils.js";
import * as React from "react";
import { createPortal } from "react-dom";
import { MotionConfig } from "motion/react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/scope.tsx
var PortalContainerContext = React.createContext(void 0);
var ThemeContext = React.createContext(void 0);
var AppearanceContext = React.createContext({});
var CollisionBoundaryContext = React.createContext(void 0);
var ToastLayerContext = React.createContext(null);
var ActionBarReserveContext = React.createContext(null);
var subscribeNever = () => () => {};
var usePortalContainer = () => React.useContext(PortalContainerContext);
var useCollisionBoundary = () => React.useContext(CollisionBoundaryContext);
/** How close a floating panel may come to the viewport or collision boundary: the space-16 gutter Dialog and Sheet keep on a phone. */
var overlayCollisionPadding = 16;
var useTheme = () => React.useContext(ThemeContext);
var useScheme = () => {
	const theme = useTheme();
	return theme ? themeScheme(theme) : void 0;
};
var useToastLayer = () => React.useContext(ToastLayerContext);
/** A shown FloatingActionBar reports here, so every node of the scope, toast layer included, lifts its toasts clear of the bar. */
var useActionBarReport = () => React.useContext(ActionBarReserveContext);
function inheritedTheme(node, fallback) {
	let ancestor = node.parentElement;
	while (ancestor) {
		const value = toTheme(ancestor.getAttribute("data-theme"));
		if (value) return value;
		ancestor = ancestor.parentElement;
	}
	return fallback ?? defaultTheme.light;
}
function CipherScope({ children, className, theme, corners, cursor, portalContainer, ref: forwardedRef, ...props }) {
	const parentTheme = useTheme();
	const parentAppearance = React.useContext(AppearanceContext);
	const resolvedCorners = corners ?? parentAppearance.corners;
	const resolvedCursor = cursor ?? parentAppearance.cursor;
	const appearance = React.useMemo(() => ({
		corners: resolvedCorners,
		cursor: resolvedCursor
	}), [resolvedCorners, resolvedCursor]);
	const appearanceAttributes = {
		"data-corners": resolvedCorners === "round" ? "round" : void 0,
		"data-cursor": resolvedCursor === "controls" ? "controls" : void 0
	};
	const onClient = React.useSyncExternalStore(subscribeNever, () => true, () => false);
	const [wrapper, setWrapper] = React.useState(null);
	const [container, setContainer] = React.useState(null);
	const [toastLayer, setToastLayer] = React.useState(null);
	const [inherited, setInherited] = React.useState();
	const [actionBarReserve, reportActionBar] = usePresenceCount();
	const reserve = actionBarReserve || void 0;
	const resolvedTheme = toTheme(theme) ?? inherited ?? parentTheme ?? defaultTheme.light;
	const scheme = themeScheme(resolvedTheme);
	const assignWrapper = React.useCallback((node) => {
		setWrapper(node);
		if (typeof forwardedRef === "function") forwardedRef(node);
		else {
			const targetRef = forwardedRef;
			if (targetRef) targetRef.current = node;
		}
	}, [forwardedRef]);
	React.useEffect(() => watchScrollEdges(), []);
	const appliedTheme = React.useRef(resolvedTheme);
	React.useLayoutEffect(() => {
		if (appliedTheme.current === resolvedTheme) return void 0;
		appliedTheme.current = resolvedTheme;
		const scopes = [
			wrapper,
			container,
			toastLayer
		].filter((node) => Boolean(node));
		scopes.forEach((node) => node.setAttribute("data-theme-switching", ""));
		scopes.forEach((node) => getComputedStyle(node).transitionProperty);
		const frame = requestAnimationFrame(() => scopes.forEach((node) => node.removeAttribute("data-theme-switching")));
		return () => {
			cancelAnimationFrame(frame);
			scopes.forEach((node) => node.removeAttribute("data-theme-switching"));
		};
	}, [
		resolvedTheme,
		wrapper,
		container,
		toastLayer
	]);
	React.useLayoutEffect(() => {
		if (!wrapper || theme !== void 0) return void 0;
		const update = () => setInherited(inheritedTheme(wrapper, parentTheme));
		update();
		const observer = new MutationObserver(update);
		let ancestor = wrapper.parentElement;
		while (ancestor) {
			observer.observe(ancestor, {
				attributes: true,
				attributeFilter: ["data-theme"]
			});
			ancestor = ancestor.parentElement;
		}
		return () => observer.disconnect();
	}, [
		wrapper,
		theme,
		parentTheme
	]);
	return /* @__PURE__ */ jsx(MotionConfig, {
		reducedMotion: "user",
		children: /* @__PURE__ */ jsx(ThemeContext, {
			value: resolvedTheme,
			children: /* @__PURE__ */ jsx(AppearanceContext, {
				value: appearance,
				children: /* @__PURE__ */ jsx(PortalContainerContext, {
					value: container,
					children: /* @__PURE__ */ jsx(ToastLayerContext, {
						value: toastLayer,
						children: /* @__PURE__ */ jsx(ActionBarReserveContext, {
							value: reportActionBar,
							children: /* @__PURE__ */ jsxs(CollisionBoundaryContext, {
								value: portalContainer ?? void 0,
								children: [/* @__PURE__ */ jsx("div", {
									...props,
									ref: assignWrapper,
									className: cn("cipher", className),
									"data-theme": resolvedTheme,
									"data-scheme": scheme,
									...appearanceAttributes,
									"data-action-bar-reserve": reserve,
									children
								}), portalContainer !== null && onClient && createPortal(/* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
									ref: setContainer,
									className: "cipher",
									"data-theme": resolvedTheme,
									"data-scheme": scheme,
									...appearanceAttributes,
									"data-action-bar-reserve": reserve
								}), /* @__PURE__ */ jsx("div", {
									ref: setToastLayer,
									className: "cipher",
									"data-theme": resolvedTheme,
									"data-scheme": scheme,
									...appearanceAttributes,
									"data-action-bar-reserve": reserve,
									"data-slot": "cipher-toast-layer"
								})] }), portalContainer ?? document.body)]
							})
						})
					})
				})
			})
		})
	});
}
CipherScope.displayName = "CipherScope";
/** Carries a hue scope to overlays: sheets, dialogs, menus and popovers opened under it render outside the scoped element, so they portal into a container in the same hue and their accent matches the page. Put it around the element that spreads hueScope with the same hue. */
function HuePortal({ hue, level, lightness, children }) {
	const parent = usePortalContainer();
	const [container, setContainer] = React.useState(null);
	return /* @__PURE__ */ jsxs(Fragment, { children: [parent && createPortal(/* @__PURE__ */ jsx("div", {
		ref: setContainer,
		...hueScope(hue, level, { lightness })
	}), parent), /* @__PURE__ */ jsx(PortalContainerContext, {
		value: container ?? parent,
		children
	})] });
}
export { CipherScope, HuePortal, overlayCollisionPadding, useActionBarReport, useCollisionBoundary, usePortalContainer, useScheme, useTheme, useToastLayer };

//# sourceMappingURL=scope.js.map