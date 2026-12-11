import * as React from "react";
export interface ResizablePanelsProps extends Omit<React.ComponentPropsWithoutRef<"div">, "children" | "defaultValue"> {
    /** horizontal puts the panels side by side; vertical puts start above end. Below a 40rem container a horizontal split stacks and stops resizing. */
    direction?: "horizontal" | "vertical";
    start: React.ReactNode;
    end: React.ReactNode;
    /** Share of the container the start panel takes, in percent. Double-clicking the separator returns to it. */
    defaultSize?: number;
    size?: number;
    onSizeChange?: (size: number) => void;
    /** Smallest share of the container, in percent, for the start and end panels. */
    minSizes?: readonly [start: number, end: number];
    /** Names the separator for assistive technology. */
    separatorLabel?: string;
}
declare function ResizablePanels({ direction, start, end, defaultSize, size, onSizeChange, minSizes, separatorLabel, className, style, ref, ...props }: ResizablePanelsProps & {
    ref?: React.Ref<HTMLDivElement>;
}): React.JSX.Element;
declare namespace ResizablePanels {
    var displayName: string;
}
export { ResizablePanels };
