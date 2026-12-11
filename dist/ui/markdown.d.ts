import * as React from "react";
import type { CipherLinkTarget } from "../lib/link";
/** What a link in the document opens: a link target the app's router renders, or an action for a link with no href, such as opening a sibling file in an editor. */
export type MarkdownLink = CipherLinkTarget | {
    onSelect: () => void;
};
export type MarkdownProps = Omit<React.ComponentPropsWithoutRef<"div">, "children"> & {
    /** The Markdown source: CommonMark with GFM tables, task lists, strikethrough and bare URLs. Raw HTML is dropped. */
    children: string;
    /** Maps each link's href to what it opens. Return undefined to keep the default: an anchor with that href, and a new tab with a safe rel for an absolute http(s) URL. A javascript: or data: URL never renders as a link. */
    resolveLink?: (href: string) => MarkdownLink | undefined;
    ref?: React.Ref<HTMLDivElement>;
};
/**
 * Renders a Markdown document, such as a README or a skill file, in Cipher type: CommonMark plus GFM tables and
 * task lists. Raw HTML is dropped and images show as links to their source, so the document can't run script or
 * load anything. Fenced code renders in a CodeBlock in its language, and a wide table or a long code line scrolls
 * inside its own frame.
 */
declare function Markdown({ children, resolveLink, className, ref, ...props }: MarkdownProps): React.JSX.Element;
declare namespace Markdown {
    var displayName: string;
}
export { Markdown };
