"use client";
import { cn } from "../lib/utils.js";
import page_end_marks_module_default from "./page-end-marks.module.js";
import "react";
import { jsx } from "react/jsx-runtime";
// src/ui/page-end-marks.tsx
/** Registration crosses under the end of a page, fading upward. Decorative only. Render it as the last child of `AppInset`, after the `PageGutter`: it takes a fixed band below the content, so it scrolls with the page, sits under pagination and never under text, and a floating action bar passes over it without moving it. Marks are whole at every width and draw in the neutral line color in both themes. */
function PageEndMarks({ className, ...props }) {
	return /* @__PURE__ */ jsx("span", {
		"aria-hidden": "true",
		"data-slot": "page-end-marks",
		className: cn(page_end_marks_module_default.marks, className),
		...props
	});
}
PageEndMarks.displayName = "PageEndMarks";
export { PageEndMarks };

//# sourceMappingURL=page-end-marks.js.map