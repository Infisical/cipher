import { Field } from "@infisical/cipher/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@infisical/cipher/ui/input-otp";

export default function Example() {
  return (
    <div aria-label="Input OTP sizes" className="flex w-full min-w-0 flex-col gap-8">
      {(["sm", "md", "lg", "xl"] as const).map((size) => (
        <figure key={size} className="m-0 flex min-w-0 flex-col gap-3">
          <Field label="Verification code">
            <InputOTP size={size} maxLength={6} pattern="^[0-9]+$" defaultValue="482">
              <InputOTPGroup>
                {Array.from({ length: 6 }, (_, index) => (
                  <InputOTPSlot key={index} index={index} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </Field>
          <figcaption className="text-muted-foreground text-xs">{size}</figcaption>
        </figure>
      ))}
    </div>
  );
}
