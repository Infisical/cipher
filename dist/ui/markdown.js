"use client";
import { cn } from "../lib/utils.js";
import { Checkbox } from "./checkbox.js";
import { Code } from "./code.js";
import { CodeBlock } from "./code-block.js";
import { Link } from "./link.js";
import { Separator } from "./separator.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table.js";
import { Heading } from "./text.js";
import markdown_module_default from "./markdown.module.js";
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmAutolinkLiteralFromMarkdown } from "mdast-util-gfm-autolink-literal";
import { gfmStrikethroughFromMarkdown } from "mdast-util-gfm-strikethrough";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { gfmTaskListItemFromMarkdown } from "mdast-util-gfm-task-list-item";
import { gfmAutolinkLiteral } from "micromark-extension-gfm-autolink-literal";
import { gfmStrikethrough } from "micromark-extension-gfm-strikethrough";
import { gfmTable } from "micromark-extension-gfm-table";
import { gfmTaskListItem } from "micromark-extension-gfm-task-list-item";
// src/ui/markdown.tsx
var parse = (source) => fromMarkdown(source, {
	extensions: [
		gfmTable(),
		gfmTaskListItem(),
		gfmStrikethrough(),
		gfmAutolinkLiteral()
	],
	mdastExtensions: [
		gfmTableFromMarkdown(),
		gfmTaskListItemFromMarkdown(),
		gfmStrikethroughFromMarkdown(),
		gfmAutolinkLiteralFromMarkdown()
	]
});
var safeHref = (href) => !/^(javascript|vbscript|data|file):/i.test(href.replace(/[\u0000-\u0020\u007f]/g, ""));
var externalHref = (href) => /^https?:\/\//i.test(href);
var decodeFragment = (fragment) => {
	try {
		return decodeURIComponent(fragment);
	} catch {
		return fragment;
	}
};
var textOf = (node) => node.type === "html" ? "" : node.type === "image" || node.type === "imageReference" ? node.alt ?? "" : node.value ?? (node.children ?? []).map(textOf).join("");
var slug = (text) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
function renderLink(href, children, key, context) {
	if (!safeHref(href)) return /* @__PURE__ */ jsx(React.Fragment, { children }, key);
	const resolved = context.resolveLink?.(href);
	if (resolved && "onSelect" in resolved) return /* @__PURE__ */ jsx("button", {
		type: "button",
		"data-slot": "markdown-link",
		className: markdown_module_default.action,
		onClick: resolved.onSelect,
		children
	}, key);
	if (resolved) return /* @__PURE__ */ jsx(Link, {
		link: resolved,
		underline: "always",
		children
	}, key);
	const target = href.startsWith("#") && context.fragments.get(decodeFragment(href.slice(1)));
	if (target) return /* @__PURE__ */ jsx(Link, {
		href: `#${target}`,
		underline: "always",
		onClick: (event) => {
			event.preventDefault();
			document.getElementById(target)?.scrollIntoView();
		},
		children
	}, key);
	return /* @__PURE__ */ jsx(Link, {
		href,
		underline: "always",
		...externalHref(href) && {
			target: "_blank",
			rel: "noopener noreferrer"
		},
		children
	}, key);
}
function render(nodes, context) {
	return (nodes ?? []).map((node, key) => {
		const children = () => render(node.children, context);
		switch (node.type) {
			case "paragraph": return /* @__PURE__ */ jsx("p", {
				className: markdown_module_default.paragraph,
				children: children()
			}, key);
			case "heading": return /* @__PURE__ */ jsx(Heading, {
				id: context.headingIds.get(node),
				level: node.depth,
				size: node.depth === 1 ? "section" : "subsection",
				className: cn(markdown_module_default.heading, (node.depth ?? 1) > 2 && markdown_module_default.minorHeading),
				children: children()
			}, key);
			case "thematicBreak": return /* @__PURE__ */ jsx(Separator, { className: markdown_module_default.rule }, key);
			case "blockquote": return /* @__PURE__ */ jsx("blockquote", {
				className: markdown_module_default.quote,
				children: children()
			}, key);
			case "list": {
				const List = node.ordered ? "ol" : "ul";
				return /* @__PURE__ */ jsx(List, {
					start: node.ordered && node.start !== 1 ? node.start ?? void 0 : void 0,
					className: markdown_module_default.list,
					"data-task": node.children?.some((item) => typeof item.checked === "boolean") || void 0,
					children: children()
				}, key);
			}
			case "listItem": {
				if (typeof node.checked !== "boolean") return /* @__PURE__ */ jsx("li", { children: children() }, key);
				const [first, ...rest] = node.children ?? [];
				return /* @__PURE__ */ jsxs("li", {
					"data-task": "",
					children: [/* @__PURE__ */ jsx(Checkbox, {
						checked: node.checked,
						disabled: true,
						label: first?.type === "paragraph" ? render(first.children, context) : null,
						className: markdown_module_default.task
					}), render(first?.type === "paragraph" ? rest : node.children, context)]
				}, key);
			}
			case "code": return /* @__PURE__ */ jsx(CodeBlock, {
				className: markdown_module_default.block,
				label: node.lang ?? void 0,
				language: node.lang ?? void 0,
				code: node.value ?? ""
			}, key);
			case "table": {
				const [head, ...body] = node.children ?? [];
				const align = (index) => node.align?.[index] ?? void 0;
				return /* @__PURE__ */ jsx("div", {
					className: markdown_module_default.block,
					children: /* @__PURE__ */ jsxs(Table, { children: [/* @__PURE__ */ jsx(TableHeader, { children: /* @__PURE__ */ jsx(TableRow, { children: head?.children?.map((cell, index) => /* @__PURE__ */ jsx(TableHead, {
						style: { textAlign: align(index) },
						children: render(cell.children, context)
					}, index)) }) }), /* @__PURE__ */ jsx(TableBody, { children: body.map((row, rowIndex) => /* @__PURE__ */ jsx(TableRow, { children: row.children?.map((cell, index) => /* @__PURE__ */ jsx(TableCell, {
						style: { textAlign: align(index) },
						children: render(cell.children, context)
					}, index)) }, rowIndex)) })] })
				}, key);
			}
			case "text": return node.value;
			case "emphasis": return /* @__PURE__ */ jsx("em", { children: children() }, key);
			case "strong": return /* @__PURE__ */ jsx("strong", { children: children() }, key);
			case "delete": return /* @__PURE__ */ jsx("del", { children: children() }, key);
			case "inlineCode": return /* @__PURE__ */ jsx(Code, {
				className: markdown_module_default.inlineCode,
				children: node.value
			}, key);
			case "break": return /* @__PURE__ */ jsx("br", {}, key);
			case "link": return renderLink(node.url ?? "", render(node.children, {
				...context,
				inLink: true
			}), key, context);
			case "linkReference": {
				const url = context.definitions.get(node.identifier ?? "");
				return url === void 0 ? /* @__PURE__ */ jsx(React.Fragment, { children: children() }, key) : renderLink(url, render(node.children, {
					...context,
					inLink: true
				}), key, context);
			}
			case "image":
			case "imageReference": {
				const url = node.type === "image" ? node.url : context.definitions.get(node.identifier ?? "");
				const label = node.alt || url || "";
				return url === void 0 || context.inLink ? label : renderLink(url, label, key, context);
			}
			default: return null;
		}
	});
}
/**
* Renders a Markdown document, such as a README or a skill file, in Cipher type: CommonMark plus GFM tables and
* task lists. Raw HTML is dropped and images show as links to their source, so the document can't run script or
* load anything. Fenced code renders in a CodeBlock in its language, and a wide table or a long code line scrolls
* inside its own frame.
*/
function Markdown({ children, resolveLink, className, ref, ...props }) {
	const tree = React.useMemo(() => parse(children), [children]);
	const baseId = React.useId();
	const index = React.useMemo(() => {
		const definitions = /* @__PURE__ */ new Map();
		const headingIds = /* @__PURE__ */ new Map();
		const fragments = /* @__PURE__ */ new Map();
		const visit = (node) => {
			if (node.type === "definition" && node.identifier && !definitions.has(node.identifier)) definitions.set(node.identifier, node.url ?? "");
			if (node.type === "heading") {
				const base = slug(textOf(node));
				let fragment = base;
				for (let count = 1; fragments.has(fragment); count += 1) fragment = `${base}-${count}`;
				const id = `${baseId}-${fragment}`;
				fragments.set(fragment, id);
				headingIds.set(node, id);
			}
			node.children?.forEach(visit);
		};
		visit(tree);
		return {
			definitions,
			headingIds,
			fragments
		};
	}, [tree, baseId]);
	return /* @__PURE__ */ jsx("div", {
		ref,
		"data-slot": "markdown",
		className: cn(markdown_module_default.markdown, className),
		...props,
		children: render(tree.children, {
			...index,
			resolveLink
		})
	});
}
Markdown.displayName = "Markdown";
export { Markdown };

//# sourceMappingURL=markdown.js.map