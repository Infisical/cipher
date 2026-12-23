import { useState } from "react";

import type { FilterBarField, FilterBarFilter } from "@infisical/cipher/patterns/filter-bar";
import { FilterBar } from "@infisical/cipher/patterns/filter-bar";
import { QueryInput } from "@infisical/cipher/patterns/query-input";

const fields: FilterBarField[] = [
  {
    key: "event",
    label: "Event",
    type: "multi-select",
    options: ["secret.read", "secret.create", "secret.delete", "member.invite"].map((event) => ({
      value: event,
      label: event
    }))
  },
  {
    key: "source",
    label: "Source",
    type: "select",
    options: ["web", "cli", "api"].map((source) => ({ value: source, label: source }))
  },
  { key: "path", label: "Secret path", type: "text" }
];

const merge = (current: FilterBarFilter[], added: FilterBarFilter[]) => [
  ...current.filter(({ field }) => !added.some((filter) => filter.field === field)),
  ...added
];

export default function Example() {
  const [filters, setFilters] = useState<FilterBarFilter[]>([]);
  const [pending, setPending] = useState(false);
  const [answered, setAnswered] = useState("");
  const [round, setRound] = useState(0);
  const apply = (added: FilterBarFilter[]) => {
    setFilters((current) => merge(current, added));
    setRound((current) => current + 1);
  };
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <FilterBar
        label="Audit log filters"
        editor="batched"
        width="fill"
        fields={fields}
        value={filters}
        onChange={setFilters}
        search={
          <QueryInput
            key={round}
            label="Search or ask"
            fields={fields}
            value={[]}
            onChange={apply}
            pending={pending}
            onText={(text) => {
              setPending(true);
              window.setTimeout(() => {
                setPending(false);
                setAnswered(text);
                apply([{ field: "event", values: ["secret.delete"] }]);
              }, 800);
            }}
            placeholder="event:secret.read, or ask a question"
          />
        }
      />
      <figcaption className="text-muted-foreground text-xs">
        {answered
          ? `Answered "${answered}" with filters`
          : "Type field:value terms to add filters, or a question in plain words"}
      </figcaption>
    </figure>
  );
}
