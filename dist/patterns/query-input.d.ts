import * as React from "react";
import type { FilterBarField, FilterBarFilter } from "./filter-bar";
export type QueryError = {
    start: number;
    end: number;
    message: string;
};
/** The query text for a filter value, in the syntax parseQuery reads. */
export declare const formatQuery: (fields: readonly FilterBarField[], value: readonly FilterBarFilter[]) => string;
/** Reads field:value terms separated by spaces. Lists take commas, dates take <date or >date, ranges take from..to and key-value fields take key=value. The first problem comes back with its place in the text. */
export declare const parseQuery: (fields: readonly FilterBarField[], text: string) => {
    value: FilterBarFilter[];
} | {
    error: QueryError;
};
export type QueryInputProps = {
    /** The accessible name of the query field. */
    label: string;
    /** Suggested while typing: field keys at the start of a term, then after key: the options of select and multi-select fields. A field with onSearch gets each partial value (and "" when the suggestions move to another field) and lists its options as they arrive, unfiltered, with Searching… while loading is set and nothing has arrived. */
    fields: readonly FilterBarField[];
    value: readonly FilterBarFilter[];
    /** Called once per Enter or Apply with the parsed filters, never while typing. */
    onChange: (value: FilterBarFilter[]) => void;
    placeholder?: string;
    /** A message per field key for a filter that applies but needs attention, such as the warnings passed to FilterBar. Its terms get a warn underline and the messages show below the field. */
    warnings?: Readonly<Partial<Record<string, string>>>;
    /** Called on Enter or Apply with text that names no field at all, such as a question in plain words, instead of showing a parse error. The text stays in the field until value changes, so remount the field (with a key) to clear it once the text is handled. */
    onText?: (text: string) => void;
    /** While onText's text is being handled: the Apply button shows a spinner. */
    pending?: boolean;
    ref?: React.Ref<HTMLTextAreaElement>;
};
export declare function QueryInput({ label, fields, value, onChange, placeholder, warnings, onText, pending, ref }: QueryInputProps): React.JSX.Element;
