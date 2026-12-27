import * as React from "react";
export type PageEndMarksProps = Omit<React.ComponentPropsWithoutRef<"span">, "children">;
/** Registration crosses under the end of a page, fading upward. Decorative only. Render it as the last child of `AppInset`, after the `PageGutter`: it takes a fixed band below the content, so it scrolls with the page, sits under pagination and never under text, and a floating action bar passes over it without moving it. Marks are whole at every width and draw in the neutral line color in both themes. */
export declare function PageEndMarks({ className, ...props }: PageEndMarksProps): React.JSX.Element;
export declare namespace PageEndMarks {
    var displayName: string;
}
