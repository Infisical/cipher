import { useState } from "react";

import { Input } from "@infisical/cipher/ui/input";

const Field = ({
  initial,
  caption,
  ...props
}: { initial: string; caption: string } & Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange" | "onClear"
>) => {
  const [value, setValue] = useState(initial);
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <Input
        type="search"
        icon="search"
        clearLabel="Clear search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onClear={() => setValue("")}
        {...props}
      />
      <figcaption className="text-muted-foreground text-xs">{caption}</figcaption>
    </figure>
  );
};

export default function Example() {
  return (
    <div className="grid w-full min-w-0 grid-cols-1 items-start gap-x-6 gap-y-8 md:grid-cols-2">
      <Field
        initial=""
        aria-label="Search secrets"
        placeholder="Search secrets"
        caption="Empty: no clear button"
      />
      <Field initial="stripe" aria-label="Search secrets, with a value" caption="With a value" />
      <Field
        initial="stripe_webhook"
        aria-label="Search secrets, loading"
        pending
        caption="Loading: progress takes the search icon's place, and clear still works"
      />
      <Field
        initial="PAYMENTS_PLATFORM_LEGACY_CHECKOUT_MIGRATION_SIGNING_KEY"
        aria-label="Search secrets, long value"
        caption="A long value scrolls under the clear button"
      />
      <Field
        initial="stripe"
        aria-label="Search secrets, read only"
        readOnly
        caption="Read only: no clear button"
      />
      <Field
        initial="stripe"
        aria-label="Search secrets, blocked"
        disabledReason="Search is locked to this folder"
        caption="Blocked with a reason: no clear button"
      />
    </div>
  );
}
