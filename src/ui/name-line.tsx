"use client";

import * as React from "react";

import { cn, titleIfClamped } from "../lib/utils";

import { Icon } from "./icon";

import styles from "./name-line.module.css";

/** One line of media, name, badges and trailing content. Under pressure the badges give way first (use Badge collapse), then the name truncates to 12ch, or its full width when shorter, then each badge that no longer fits hides whole, and only then does the name shrink further; the trailing content always stays whole. The full name shows on hover, or title when given, such as an unabbreviated value. A RowLink or RowButton name with badges shows its hover glyph after the badges. */
export function NameLine({
  media,
  badges,
  trailing,
  children,
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & {
  /** A leading icon, logo or avatar. */
  media?: React.ReactNode;
  /** Badges after the name; give each one collapse so they shrink before the name does. */
  badges?: React.ReactNode;
  /** Short content held whole at the line's end, such as a time or a count. */
  trailing?: React.ReactNode;
} & { ref?: React.Ref<HTMLDivElement> }) {
  const nameRef = React.useRef<HTMLSpanElement>(null);
  const mainRef = React.useRef<HTMLSpanElement>(null);
  const badgesRef = React.useRef<HTMLSpanElement>(null);
  const glyphRef = React.useRef<SVGSVGElement>(null);
  const hasBadges = Boolean(badges);
  const [glyph, setGlyph] = React.useState<"chev-right" | "expand">();
  React.useLayoutEffect(() => {
    const name = nameRef.current;
    if (!hasBadges || !name) return setGlyph(undefined);
    const detect = () => {
      const own = name.querySelector(
        "[data-row-link]:not([data-disabled]) > :is([data-row-link-chevron], [data-row-button-glyph]), [data-row-button] > [data-row-button-glyph]"
      );
      setGlyph(own ? (own.hasAttribute("data-row-button-glyph") ? "expand" : "chev-right") : undefined);
    };
    detect();
    const mutation = new MutationObserver(detect);
    mutation.observe(name, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-disabled"] });
    return () => mutation.disconnect();
  }, [hasBadges]);
  React.useLayoutEffect(() => {
    const main = mainRef.current;
    const group = badgesRef.current;
    const name = nameRef.current;
    if (!main || !group || !name) return;
    const fit = () => {
      const edge = main.getBoundingClientRect();
      const reserve = glyphRef.current
        ? glyphRef.current.getBoundingClientRect().width + parseFloat(getComputedStyle(main).columnGap)
        : 0;
      for (const badge of Array.from(group.children)) {
        const box = badge.getBoundingClientRect();
        badge.toggleAttribute(
          "data-clipped",
          box.right > edge.right - reserve + 0.5 || box.left < edge.left - 0.5
        );
      }
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(main);
    resize.observe(name);
    const mutation = new MutationObserver(fit);
    mutation.observe(main, { subtree: true, childList: true, characterData: true });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, [hasBadges, glyph]);
  return (
    <div
      ref={ref}
      data-slot="name-line"
      data-glyph={glyph ? "" : undefined}
      className={cn(styles.line, className)}
      {...props}
    >
      {media && (
        <span data-slot="name-line-media" className={styles.media}>
          {media}
        </span>
      )}
      <span ref={mainRef} data-slot="name-line-main" className={styles.main}>
        <span
          data-slot="name-line-name"
          ref={nameRef}
          className={styles.name}
          onPointerEnter={
            props.title === undefined
              ? (event) => {
                  const name = event.currentTarget;
                  if (!(name.querySelector("[data-row-link], [data-row-button]") && name.closest("[data-stretched-link]")))
                    titleIfClamped(name);
                }
              : undefined
          }
        >
          {children}
        </span>
        {badges && (
          <span ref={badgesRef} data-slot="name-line-badges" className={styles.badges}>
            {badges}
          </span>
        )}
        {glyph && (
          <Icon
            ref={glyphRef}
            name={glyph}
            aria-hidden
            data-slot="name-line-glyph"
            className={styles.glyph}
          />
        )}
      </span>
      {trailing && (
        <span data-slot="name-line-trailing" className={styles.trailing}>
          {trailing}
        </span>
      )}
    </div>
  );
}
NameLine.displayName = "NameLine";
