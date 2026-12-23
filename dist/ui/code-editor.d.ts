import * as React from "react";
export type CodeEditorDialect = "postgres" | "cockroachdb" | "mysql" | "mssql" | "snowflake" | "clickhouse";
export type CodeEditorLanguage = "sql" | "markdown" | "yaml" | "json" | "shell" | "python" | "javascript" | "typescript" | "text";
export type CodeEditorSelection = {
    from: number;
    to: number;
    /** Empty when the selection is a cursor. */
    text: string;
};
export type CodeEditorHandle = {
    focus: () => void;
    /** The main selection, or the cursor position when from equals to. */
    getSelection: () => CodeEditorSelection;
    /** One undoable edit that selects what it inserted; false when read-only or past maxLength. */
    replaceRange: (from: number, to: number, text: string) => boolean;
    /** Where a position is drawn, relative to the viewport, or null while it isn't on screen. */
    coordsAt: (position: number) => {
        top: number;
        bottom: number;
        left: number;
    } | null;
};
export type CodeEditorProps = Omit<React.ComponentPropsWithoutRef<"div">, "children" | "defaultValue" | "onChange"> & {
    value: string;
    onChange?: (value: string) => void;
    /** text, like any language CodeEditor doesn't recognise, applies no highlighting. */
    language?: CodeEditorLanguage;
    /** With language sql, the engine whose keywords, types, quoting and comments are highlighted. */
    dialect?: CodeEditorDialect;
    lineNumbers?: boolean;
    /** Mod+Enter. Receives the selected text, or the whole query when nothing is selected. */
    onRun?: (query: string) => void;
    /** The selected text after every selection change, empty when nothing is selected. */
    onSelectionChange?: (selected: string) => void;
    /** Extra bindings in CodeMirror key syntax (Mod-i), ahead of the editor's own; Mod-Enter stays onRun's. */
    shortcuts?: Record<string, () => void>;
    placeholder?: string;
    readOnly?: boolean;
    invalid?: boolean;
    /** Edits that would make the query longer than this many characters are refused. */
    maxLength?: number;
    /** Shows how value differs from this text as an inline diff, until it's undefined again. */
    diffAgainst?: string;
    /** Lines shown before the editor grows. Set a height with className to scroll instead. */
    rows?: number;
    ref?: React.Ref<CodeEditorHandle>;
};
export declare function CodeEditor({ value, onChange, language, dialect, lineNumbers, onRun, onSelectionChange, shortcuts, placeholder, readOnly, invalid, maxLength, diffAgainst, rows, className, style, ref, id, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, "aria-describedby": ariaDescribedby, "aria-invalid": ariaInvalidProp, ...props }: CodeEditorProps): React.JSX.Element;
export declare namespace CodeEditor {
    var displayName: string;
}
