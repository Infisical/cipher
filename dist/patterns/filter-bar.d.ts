import * as React from "react";
import { type DateRangePickerProps } from "../ui/date-range-picker";
export type FilterBarOption = {
    value: string;
    label: string;
    group?: string;
    /** A logo or image before the label, sized like an icon, in the option row and in the applied chip. It never shrinks; the value truncates first. */
    media?: React.ReactNode;
};
type FilterBarChoiceField = {
    key: string;
    label: string;
    options: readonly FilterBarOption[];
    searchable?: boolean;
    /** Searches on the server: called with each query (and with "" when the picker closes), while options holds the results as they arrive. Options are not filtered locally. Applied values keep the labels of options seen earlier, so include them in options on first render. */
    onSearch?: (query: string) => void;
    /** While onSearch is in flight: a spinner in the search field, and Searching… in place of the empty text. */
    loading?: boolean;
};
export type FilterBarField = (FilterBarChoiceField & {
    type: "select";
}) | (FilterBarChoiceField & {
    type: "multi-select";
}) | {
    key: string;
    label: string;
    type: "date";
    defaultMonth?: Date;
} | ({
    key: string;
    label: string;
    type: "date-range";
    defaultMonth?: Date;
} & Pick<DateRangePickerProps, "presets" | "numberOfMonths">) | {
    key: string;
    label: string;
    type: "text";
    placeholder?: string;
    /** How the chip reads the value, such as "is" for an exact match. Defaults to "contains". */
    verb?: string;
} | {
    key: string;
    label: string;
    type: "key-value";
    keyPlaceholder?: string;
    valuePlaceholder?: string;
    /** The most pairs a person can add. */
    max?: number;
    /** How the chip reads the pairs. Defaults to "has". */
    verb?: string;
};
export type FilterBarFilter = {
    field: string;
    operator?: "before" | "after";
    /** ISO dates for date fields: one for date, [from, to] for date-range. Key-value fields alternate key and value: [key, value, key, value]. */
    values: string[];
};
export type FilterBarProps = {
    label: string;
    /** Leave out for a bar that is only a search box. */
    fields?: readonly FilterBarField[];
    /** Applied filters. Only filters with values arrive here: one just added stays in the bar until its picker closes, and leaves without a change if none was picked. */
    value?: readonly FilterBarFilter[];
    onChange?: (value: FilterBarFilter[]) => void;
    /** Your own search control. Leave out and pass searchValue and onSearchChange for the built-in one. Pass searchValue with it too, so a ListQueryScope knows the list is searched. */
    search?: React.ReactNode;
    searchValue?: string;
    onSearchChange?: (value: string) => void;
    /** A request for the applied search is in flight. The built-in search shows progress in place of its search icon once it has lasted a moment; a search control of your own takes its own pending. */
    pending?: boolean;
    /** The built-in search's accessible name, and its placeholder unless searchPlaceholder is set. */
    searchLabel?: string;
    searchPlaceholder?: string;
    /** "/" focuses the built-in search from anywhere on the page. Turn it off on a second FilterBar so only the main search answers "/". */
    slashShortcut?: boolean;
    /** The search stops at size-search-max; fill stretches it across the row up to the filters and actions. */
    width?: "fill";
    actions?: React.ReactNode;
    /** A saved-view picker or view tabs, first in the page row. */
    view?: React.ReactNode;
    /** chips: each chip opens its own picker and every pick applies at once. batched: chips are read only, and one editor changes every filter and applies them together with Apply. Clicking a chip opens the editor on its row. Defaults to chips. */
    editor?: "chips" | "batched";
    /** The filters of the view on screen. Chips that differ from it get the changed outline, and while value differs from it the band shows Revert and saveAction, even with no filters left. */
    baseline?: readonly FilterBarFilter[];
    /** Puts value back to baseline. Shown as Revert while value differs from baseline. */
    onRevert?: () => void;
    /** Shown at the end of the band while value differs from baseline, such as a Save view button. */
    saveAction?: React.ReactNode;
    /** Takes the chips' place in the band, such as a QueryInput, and keeps the band shown. The add filter controls hide while it is set. */
    query?: React.ReactNode;
    /** For editor batched: called with the editor's filters each time a row changes, before Apply, and with null when the editor closes. Rows without a field or values are left out. Use it to build fields from the draft, such as the options of one field that depend on another field's pick. */
    onDraftChange?: (draft: FilterBarFilter[] | null) => void;
    /** A message per field key for a filter that applies but needs attention, such as one the server ignores until another filter is set. Its chip takes the warn tone with a warning glyph and shows the message in a tooltip and as its description, and its row in the batched editor shows the message. Pass the same warnings to a QueryInput in query. */
    warnings?: Readonly<Partial<Record<string, string>>>;
};
export declare const describeFilter: (field: FilterBarField, filter: FilterBarFilter, remembered?: readonly FilterBarOption[]) => {
    verb: string;
    value: string;
    first?: undefined;
    more?: undefined;
} | {
    verb: string;
    value: string;
    first: string;
    more: string;
};
export declare const FilterBar: ({ label, fields, value: valueProp, onChange, search, searchValue, onSearchChange, pending, searchLabel, searchPlaceholder, slashShortcut, width, actions, view, editor, baseline, onRevert, saveAction, query, onDraftChange, warnings }: FilterBarProps) => React.JSX.Element;
export {};
