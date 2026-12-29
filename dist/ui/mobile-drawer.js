"use client";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from "./sheet.js";
import overlay_module_default from "./overlay.module.js";
import "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/ui/mobile-drawer.tsx
/**
* The bottom drawer behind mobile="drawer" on Popover and HoverCard. Use a Sheet for a standalone
* drawer. The title always names it: an aria-labelledby on the anchored panel can point at a
* PopoverTitle that doesn't render here.
*/
function MobileDrawer({ title, open, onOpenChange, trigger, children, onOpenAutoFocus, onCloseAutoFocus, "aria-label": _label, "aria-labelledby": _labelledBy, ...props }) {
	return /* @__PURE__ */ jsx(Sheet, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ jsxs(SheetContent, {
			"aria-describedby": void 0,
			...props,
			side: "bottom",
			className: overlay_module_default.mobileDrawer,
			onOpenAutoFocus: (event) => {
				onOpenAutoFocus?.(event);
				if (event.defaultPrevented) return;
				event.preventDefault();
				event.currentTarget.focus({ preventScroll: true });
			},
			onCloseAutoFocus: (event) => {
				onCloseAutoFocus?.(event);
				if (event.defaultPrevented) return;
				event.preventDefault();
				trigger.current?.focus();
			},
			children: [/* @__PURE__ */ jsx(SheetHeader, { children: /* @__PURE__ */ jsx(SheetTitle, { children: title }) }), /* @__PURE__ */ jsx(SheetBody, { children })]
		})
	});
}
export { MobileDrawer };

//# sourceMappingURL=mobile-drawer.js.map