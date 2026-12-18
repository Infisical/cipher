import * as React from "react";
import { type FieldWidth } from "./input";
export type TimeInputProps = Omit<React.ComponentPropsWithoutRef<"div">, "onChange" | "defaultValue" | "children"> & {
    /** The time of day as 24-hour "HH:mm", the value a native time input carries, or "" when empty. */
    value: string;
    /** Called with "HH:mm" once the hour and minute are both set, and with "" when either is cleared. */
    onChange: (value: string) => void;
    /** 12 shows an hour from 1 to 12 and a day period, 24 an hour from 00 to 23. Defaults to the locale's clock. */
    hourCycle?: 12 | 24;
    /** A BCP 47 locale for the hour cycle, the day period labels and the segment order. Defaults to the browser's. */
    locale?: string;
    size?: "xs" | "sm" | "md" | "lg";
    /** A fixed token width that doesn't shrink: xs fits a 24-hour time, sm a 12-hour one. Unset fills the row. */
    width?: FieldWidth;
    invalid?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    ref?: React.Ref<HTMLInputElement>;
};
export declare function TimeInput({ value, onChange, hourCycle, locale, size, width, invalid, disabled, readOnly, className, id, "aria-labelledby": labelledBy, "aria-describedby": describedBy, "aria-invalid": ariaInvalid, ref, ...props }: TimeInputProps): React.JSX.Element;
export declare namespace TimeInput {
    var displayName: string;
}
