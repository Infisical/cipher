import * as React from "react";
export declare const LIST_HIGHLIGHT_ITEM = "[role=\"menuitem\"], [role=\"menuitemcheckbox\"], [role=\"menuitemradio\"], [role=\"option\"], [cmdk-item], [data-sidebar-target], [data-list-item]";
/**
 * Two translucent thumbs per list. The hover thumb follows the pointer and the keyboard's active
 * row and stays on the last row while the pointer is anywhere in the list. A row whose popover,
 * flyout or submenu is open (aria-haspopup with aria-expanded="true" or data-state="open"; a
 * wrapping Tooltip overwrites data-state, so aria-expanded is the reliable signal) pins the hover
 * thumb until it closes, even after the pointer leaves for the popover. The selection thumb
 * rests on the current row and shows only while the hover thumb is hidden, unless the list sits
 * inside data-list-highlight-current="keep": then the selection thumb stays on the current row and
 * the hover thumb never covers it, so the current row looks the same whatever the pointer does.
 * Arrow keys in a field outside the list that names it with aria-controls move the hover thumb
 * too. A row marked data-highlight-default shows the hover thumb while it is the active row,
 * before any key or pointer moves it, so a lone Create row reads as what Enter does. A plain button marked
 * data-list-item is a row too, highlighted while it has keyboard focus. Render it as the list's
 * last child; it measures its parent. While the hovered or keyboard-active row's label is cut off
 * with an ellipsis, tip renders its full text in a pass-through tooltip anchored to that label. A
 * row with data-highlight-hue (degrees) gives the hover thumb that hue's scope while it rests
 * there, so a list can tint one row's hover in its own hue; data-highlight-scope does the same for
 * the selection thumb, so a current row can keep a scope other than the list's.
 */
export declare function ListHighlight({ tip: Tip }: {
    tip?: React.ComponentType<{
        anchor: HTMLElement;
    }>;
}): React.JSX.Element;
