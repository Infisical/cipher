import type * as React from "react";

import { CipherLink, type CipherLinkProps } from "../lib/link";
import { useCellLink, useRowButton, useStretchedLink } from "../lib/stretched-link";
import { cn } from "../lib/utils";
import { Icon } from "./icon";

import styles from "./row-link.module.css";

function RowLink({
  className,
  disabled,
  chevron = true,
  opens = "page",
  title,
  children,
  ref,
  ...props
}: CipherLinkProps & {
  disabled?: boolean;
  chevron?: boolean;
  /** What following the link shows. "panel" is for a link whose URL opens a sheet or dialog over the current page, such as a search param the page reads: it stays a link, so it opens in a new tab and can be copied, but the row keeps the default cursor and shows the panel glyph in place of the chevron, as a RowButton does. */
  opens?: "page" | "panel";
}) {
  const off = disabled ?? (props.link as { disabled?: boolean }).disabled;
  const panel = opens === "panel";
  const stretched = useStretchedLink(!off);
  useRowButton(panel && !off);
  const labelled = children != null && children !== false && children !== "";
  const content = chevron ? (
    <>
      {labelled && <span className={styles.label}>{children}</span>}
      {panel ? (
        <Icon name="panel-right" className={styles.chevron} data-row-button-glyph="" />
      ) : (
        <Icon name="chev-right" className={styles.chevron} data-row-link-chevron="" />
      )}
    </>
  ) : (
    children
  );
  if (off)
    return (
      <span
        role="link"
        aria-disabled="true"
        title={title}
        data-slot="row-link"
        data-disabled=""
        data-chevron={chevron || undefined}
        className={cn(styles.rowLink, className)}
      >
        {content}
      </span>
    );
  return (
    <CipherLink
      ref={ref}
      title={title}
      data-slot="row-link"
      data-row-link=""
      data-chevron={chevron || undefined}
      data-opens={panel ? "panel" : undefined}
      className={cn(styles.rowLink, stretched && styles.stretched, className)}
      {...props}
    >
      {content}
    </CipherLink>
  );
}

/** A link that covers its own table cell rather than the row, such as one plan's price in a matrix. Other cells and a RowLink keep working around it. */
function CellLink({
  className,
  disabled,
  title,
  children,
  ref,
  ...props
}: CipherLinkProps & {
  disabled?: boolean;
}) {
  const off = disabled ?? (props.link as { disabled?: boolean }).disabled;
  useCellLink(!off);
  if (off)
    return (
      <span
        role="link"
        aria-disabled="true"
        title={title}
        data-slot="cell-link"
        data-disabled=""
        className={cn(styles.rowLink, className)}
      >
        {children}
      </span>
    );
  return (
    <CipherLink
      ref={ref}
      title={title}
      data-slot="cell-link"
      data-cell-link=""
      className={cn(styles.rowLink, styles.cellLink, className)}
      {...props}
    >
      {children}
    </CipherLink>
  );
}

/**
 * The named button of a row that opens a sheet or dialog over the page. Its click target covers the
 * table row, as a RowLink's does, with the default cursor and a panel glyph after the label on row hover
 * and keyboard focus, so it never reads as navigation. Use RowLink for a row that opens a page.
 */
function RowButton({
  className,
  disabled,
  glyph = true,
  children,
  ref,
  ...props
}: Omit<React.ComponentProps<"button">, "type"> & {
  /** Renders the label as plain text: the row has nothing to open for this viewer. */
  disabled?: boolean;
  glyph?: boolean;
}) {
  const stretched = useStretchedLink(!disabled);
  useRowButton(!disabled);
  if (disabled)
    return (
      <span data-slot="row-button" className={cn(styles.rowLink, className)}>
        {children}
      </span>
    );
  return (
    <button
      ref={ref}
      type="button"
      data-slot="row-button"
      data-row-button=""
      className={cn(styles.rowLink, styles.rowButton, stretched && styles.stretched, className)}
      {...props}
    >
      <span className={styles.label}>{children}</span>
      {glyph && <Icon name="panel-right" className={styles.chevron} data-row-button-glyph="" />}
    </button>
  );
}

export { CellLink, RowButton, RowLink };
