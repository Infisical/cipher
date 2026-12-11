import * as React from "react";
export type FieldControlAttributes = Pick<React.AriaAttributes, "aria-describedby" | "aria-invalid" | "aria-labelledby"> & {
    id?: string;
};
export declare const FieldControlContext: React.Context<FieldControlAttributes>;
export type FieldErrorMap = Readonly<Record<string, string | undefined>>;
export declare const FieldErrorsContext: React.Context<{
    errors: FieldErrorMap;
    clear: (name: string) => void;
} | null>;
export declare const FieldEditProvider: React.Provider<() => void>;
/** Returns a callback that clears the surrounding Field's validate error. A control whose value changes without an input or change event inside the Field, such as a pick in a portal, calls it on every value change. */
export declare function useFieldEdit(): () => void;
export declare function useFieldControlAttributes(props: FieldControlAttributes): FieldControlAttributes;
