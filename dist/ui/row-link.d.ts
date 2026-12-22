import type * as React from "react";
import { type CipherLinkProps } from "../lib/link";
declare function RowLink({ className, disabled, chevron, opens, title, children, ref, ...props }: CipherLinkProps & {
    disabled?: boolean;
    chevron?: boolean;
    /** What following the link shows. "panel" is for a link whose URL opens a sheet or dialog over the current page, such as a search param the page reads: it stays a link, so it opens in a new tab and can be copied, but the row keeps the default cursor and shows the expand glyph in place of the chevron, as a RowButton does. */
    opens?: "page" | "panel";
}): React.JSX.Element;
/** A link that covers its own table cell rather than the row, such as one plan's price in a matrix. Other cells and a RowLink keep working around it. */
declare function CellLink({ className, disabled, title, children, ref, ...props }: CipherLinkProps & {
    disabled?: boolean;
}): React.JSX.Element;
/**
 * The named button of a row that opens a sheet or dialog over the page. Its click target covers the
 * table row, as a RowLink's does, with the default cursor and an expand glyph after the label on row hover
 * and keyboard focus, so it never reads as navigation. Use RowLink for a row that opens a page.
 */
declare function RowButton({ className, disabled, glyph, children, ref, ...props }: Omit<React.ComponentProps<"button">, "type"> & {
    /** Renders the label as plain text: the row has nothing to open for this viewer. */
    disabled?: boolean;
    glyph?: boolean;
}): React.JSX.Element;
export { CellLink, RowButton, RowLink };
