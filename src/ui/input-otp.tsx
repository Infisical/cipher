import * as React from "react";
import { OTPInput, OTPInputContext } from "input-otp";

import { useFieldControlAttributes } from "../lib/field-context";
import { useControllableState } from "../lib/use-controllable-state";
import { cn } from "../lib/utils";
import { Icon } from "./icon";

import controlStyles from "./controls.module.css";

type OTPInputProps<T = React.ComponentPropsWithoutRef<typeof OTPInput>> = T extends unknown
  ? Omit<T, "size" | "width">
  : never;

const otpSizes = {
  sm: controlStyles.otpSm,
  md: undefined,
  lg: controlStyles.otpLg,
  xl: controlStyles.otpXl
};

function InputOTP({
  className,
  containerClassName,
  size = "md",
  width = "content",
  value,
  defaultValue,
  onChange,
  ref,
  ...props
}: OTPInputProps & {
  containerClassName?: string;
  /** Slot height: sm 32px, md 36px, lg 40px, xl 48px. Digits grow with lg and xl. */
  size?: keyof typeof otpSizes;
  /** full stretches the slots to share the row's width, keeping their height. */
  width?: "content" | "full";
} & { ref?: React.Ref<React.ComponentRef<typeof OTPInput>> }) {
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue: typeof defaultValue === "string" ? defaultValue : "",
    onChange
  });
  const field = useFieldControlAttributes(props);
  const invalid = field["aria-invalid"] === true || field["aria-invalid"] === "true";
  return (
    <OTPInput
      ref={ref}
      data-slot="input-otp"
      containerClassName={cn(
        controlStyles.otp,
        otpSizes[size],
        width === "full" && controlStyles.otpFull,
        invalid && controlStyles.otpInvalid,
        props.disabled && controlStyles.otpDisabled,
        containerClassName
      )}
      spellCheck={false}
      value={current}
      onChange={setCurrent}
      className={cn("disabled:cursor-not-allowed", className)}
      {...props}
      {...field}
    />
  );
}
InputOTP.displayName = "InputOTP";

function InputOTPGroup({ className, ref, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      ref={ref}
      data-slot="input-otp-group"
      className={cn(controlStyles.otpGroup, className)}
      {...props}
    />
  );
}
InputOTPGroup.displayName = "InputOTPGroup";

function InputOTPSlot({
  index,
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & {
  index: number;
} & { ref?: React.Ref<React.ComponentRef<"div">> }) {
  const inputOTPContext = React.useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {};

  return (
    <div
      ref={ref}
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(controlStyles.otpSlot, controlStyles.technical, className)}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className={controlStyles.otpCaretBox}>
          <div className={controlStyles.otpCaret} />
        </div>
      )}
    </div>
  );
}
InputOTPSlot.displayName = "InputOTPSlot";

function InputOTPSeparator({ ref, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-slot="input-otp-separator"
      className={controlStyles.otpSeparator}
      role="separator"
      {...props}
    >
      <Icon name="minus" size={16} />
    </div>
  );
}
InputOTPSeparator.displayName = "InputOTPSeparator";

export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
