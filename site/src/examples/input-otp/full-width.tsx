import { Button } from "@infisical/cipher/ui/button";
import { Field } from "@infisical/cipher/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@infisical/cipher/ui/input-otp";

export default function Example() {
  return (
    <div className="flex w-full max-w-100 min-w-0 flex-col gap-4">
      <Field label="Verification code">
        <InputOTP size="xl" width="full" maxLength={6} pattern="^[0-9]+$">
          <InputOTPGroup>
            {Array.from({ length: 6 }, (_, index) => (
              <InputOTPSlot key={index} index={index} />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </Field>
      <Button variant="accent" size="lg" className="w-full">
        Continue
      </Button>
    </div>
  );
}
