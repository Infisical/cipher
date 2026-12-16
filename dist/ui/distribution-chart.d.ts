import * as React from "react";
import type { CipherLinkTarget } from "../lib/link";
export type DistributionChartItem = {
    id: string;
    label: string;
    value: number;
    /** Any CSS colour. Defaults to the chart series in order, chart-1 to chart-8. */
    color?: string;
    /** Renders the label as a link, such as to a list filtered to this segment. */
    link?: CipherLinkTarget;
};
export type DistributionChartProps = Omit<React.ComponentProps<"div">, "children"> & {
    items: readonly DistributionChartItem[];
    /** Heads the label column and names the table, as in "Issuing CA". */
    label: string;
    /** Formats every count. Defaults to grouped digits below one million and compact notation (48.2B) from there up; a count the format shortens keeps its exact value in the cell title. */
    format?: (value: number) => string;
    /** Segments shown before the smallest items fold into one Other segment. Defaults to 8, the number of chart series, so no two segments share a colour. */
    max?: number;
    otherLabel?: string;
    /** Adds a Total row under the table. */
    showTotal?: boolean;
    empty?: React.ReactNode;
};
export declare function DistributionChart({ items, label, format, max, otherLabel, showTotal, empty, className, ...props }: DistributionChartProps): React.JSX.Element;
export declare namespace DistributionChart {
    var displayName: string;
}
