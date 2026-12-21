import * as React from "react";
export type StatCardChartProps = {
    /** One number per point, oldest first. The last point sits on the card's right edge. */
    data: readonly number[];
    /** Names the series for assistive tech, such as Secret reads. */
    label: string;
    /** step holds each value until the next point, for counts that change in jumps. */
    curve?: "linear" | "step";
    /** What the trend shows, read in place of the chart, such as "Up from 8,120 to 12,480 over 7 days". Defaults to the first, last, low and highest values. */
    summary?: string;
    /** The line's color. hue follows the nearest hue scope; ok, warn and bad match the status a StatCard's tone shows. */
    tone?: "hue" | "ok" | "warn" | "bad" | "neutral";
    /** What fills the area under the line. halftone draws ordered-dither squares that thin out toward the baseline. */
    fill?: "solid" | "halftone" | "none";
    /** zero keeps 0 on the y range, so the line shows the size of each value. fit centres the data on a range at least 20% of the highest value (and at least 1) wide, kept at or above 0 when no value is negative, so a small change shows as a gentle slope and a flat series sits mid-band. */
    domain?: "zero" | "fit";
};
/** An area chart for a StatCard's chart slot. Its fill reaches the band's bottom edge, the line keeps 12px of headroom and stays 6px above the bottom, and it takes the band's height. Inside hueScope it draws in the product's hue. */
export declare function StatCardChart({ data, label, curve, summary, tone, fill, domain }: StatCardChartProps): React.JSX.Element;
