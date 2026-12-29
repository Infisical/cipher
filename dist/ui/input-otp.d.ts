import * as React from "react";
import { OTPInput } from "input-otp";
type OTPInputProps<T = React.ComponentPropsWithoutRef<typeof OTPInput>> = T extends unknown ? Omit<T, "size" | "width"> : never;
declare const otpSizes: {
    sm: any;
    md: undefined;
    lg: any;
    xl: any;
};
declare function InputOTP({ className, containerClassName, size, width, value, defaultValue, onChange, ref, ...props }: OTPInputProps & {
    containerClassName?: string;
    /** Slot height: sm 32px, md 36px, lg 40px, xl 48px. Digits grow with lg and xl. */
    size?: keyof typeof otpSizes;
    /** full stretches the slots to share the row's width, keeping their height. */
    width?: "content" | "full";
} & {
    ref?: React.Ref<React.ComponentRef<typeof OTPInput>>;
}): React.JSX.Element;
declare namespace InputOTP {
    var displayName: string;
}
declare function InputOTPGroup({ className, ref, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare namespace InputOTPGroup {
    var displayName: string;
}
declare function InputOTPSlot({ index, className, ref, ...props }: React.ComponentPropsWithoutRef<"div"> & {
    index: number;
} & {
    ref?: React.Ref<React.ComponentRef<"div">>;
}): React.JSX.Element;
declare namespace InputOTPSlot {
    var displayName: string;
}
declare function InputOTPSeparator({ ref, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare namespace InputOTPSeparator {
    var displayName: string;
}
export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
