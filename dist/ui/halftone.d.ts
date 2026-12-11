import * as React from "react";
export type HalftoneAnchor = "top-left" | "top-right" | "bottom-left" | "bottom-right";
export type HalftoneProps = Omit<React.ComponentPropsWithoutRef<"span">, "children"> & {
    anchor?: HalftoneAnchor;
    reach?: number;
    depth?: number;
    density?: number;
    intensity?: number;
    tone?: "hue" | "accent" | "ink";
    /** Warps the falloff and the dither thresholds with coherent noise, so each seed gets its own texture. The same seed always draws the same pattern. */
    seed?: string | number;
    /** Where the wash may reach. header keeps a top-anchored wash inside the card's header, clear of its body and footer. */
    bounds?: "surface" | "header";
    /** Caps the corner at this many halftone cells across and down, at rest and on hover. */
    size?: number;
    /** Caps the corner at this many pixels across, at rest and on hover, such as 160 for a 160x96 box. Rounds down to whole cells. */
    width?: number;
    /** Caps the corner at this many pixels down, at rest and on hover. Rounds down to whole cells. */
    height?: number;
    /** Cells shimmer in a slow wave travelling out from the anchor. Off under reduced motion. */
    ambient?: boolean;
};
/** Ordered-dither corner wash. Place it as the first child of the surface it decorates; it sizes itself to that parent and sits under its content. Inside a Card, hovering the card grows the wash outward from its anchor at the same cell size and raises its strength. */
export declare function Halftone({ anchor, reach, depth, density, intensity, tone, seed, bounds, size, width, height, ambient, className, style, ref, ...props }: HalftoneProps & {
    ref?: React.Ref<HTMLSpanElement>;
}): React.JSX.Element;
export declare namespace Halftone {
    var displayName: string;
}
export type HalftoneFillProps = Omit<React.ComponentPropsWithoutRef<"span">, "children"> & {
    /** The shape to fill, as SVG path data in viewBox coordinates. */
    d: string;
    /** The coordinate space of d, as in SVG, such as "0 0 100 40". It stretches to the fill's box; the cells stay square at the cell size. */
    viewBox: string;
    /** The direction the cells thin out in, across the shape from its dense edge to the opposite one. down thins toward the bottom edge, as under a chart line. */
    fade?: "down" | "up" | "left" | "right";
    tone?: "hue" | "ok" | "warn" | "bad" | "neutral";
    /** Edge of one cell in pixels. Each cell draws a square one pixel smaller, so neighbors keep a 1px gap. */
    cell?: number;
};
/** Ordered-dither fill inside a shape. It takes the size of its container and stretches the shape to that box. A cell is drawn whole when its center falls inside the shape, so every cell stays square, and cells thin out along one direction. Only whole cells fit the box: the grid starts at the dense edge and is centered across the fade. Static and decorative. */
export declare function HalftoneFill({ d, viewBox, fade, tone, cell: cellSize, className, ref, ...props }: HalftoneFillProps & {
    ref?: React.Ref<HTMLSpanElement>;
}): React.JSX.Element;
export declare namespace HalftoneFill {
    var displayName: string;
}
