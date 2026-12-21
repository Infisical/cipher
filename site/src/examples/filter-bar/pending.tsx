import { useEffect, useRef, useState } from "react";

import { FilterBar, type FilterBarFilter } from "@infisical/cipher/patterns/filter-bar";
import { DataTable, type DataTableColumn } from "@infisical/cipher/ui/data-table";
import { NoResultsState } from "@infisical/cipher/ui/no-results";

type Secret = { id: string; key: string; environment: string; updated: string };
const secrets: Secret[] = [
  { id: "1", key: "DATABASE_URL", environment: "Production", updated: "2 min ago" },
  { id: "2", key: "DATABASE_POOL_SIZE", environment: "Production", updated: "1 h ago" },
  { id: "3", key: "STRIPE_SECRET_KEY", environment: "Staging", updated: "3 h ago" },
  { id: "4", key: "STRIPE_WEBHOOK_SECRET", environment: "Staging", updated: "Yesterday" },
  { id: "5", key: "REDIS_URL", environment: "Development", updated: "2 days ago" },
  {
    id: "6",
    key: "PAYMENTS_PLATFORM_LEGACY_CHECKOUT_MIGRATION_SIGNING_KEY",
    environment: "Production",
    updated: "Last week"
  }
];
const columns: DataTableColumn<Secret>[] = [
  { id: "key", header: "Key", primary: true, mono: true, grow: true, render: (row) => row.key },
  { id: "environment", header: "Environment", width: 160, render: (row) => row.environment },
  { id: "updated", header: "Updated", width: 140, render: (row) => row.updated }
];
const fields = [
  {
    key: "environment",
    label: "Environment",
    type: "multi-select" as const,
    options: ["Production", "Staging", "Development"].map((name) => ({ value: name, label: name }))
  }
];
const latency = 1200;

const match = (search: string, filters: readonly FilterBarFilter[]) => {
  const environments = filters.find((filter) => filter.field === "environment")?.values ?? [];
  return secrets.filter(
    (secret) =>
      secret.key.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!environments.length || environments.includes(secret.environment))
  );
};

const useDebounced = (value: string, ms: number) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    if (!value) {
      setDebounced(value);
      return undefined;
    }
    const timer = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return debounced;
};

const useServerRows = (search: string, filters: readonly FilterBarFilter[]) => {
  const key = JSON.stringify([search, filters]);
  const [settled, setSettled] = useState({ key, rows: match(search, filters) });
  const latest = useRef(key);
  latest.current = key;
  useEffect(() => {
    if (settled.key === key) return undefined;
    const timer = window.setTimeout(() => {
      if (latest.current === key) setSettled({ key, rows: match(search, filters) });
    }, latency);
    return () => window.clearTimeout(timer);
  }, [key]);
  return { rows: settled.rows, placeholder: settled.key !== key };
};

function Live() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterBarFilter[]>([]);
  const debounced = useDebounced(search, 300);
  const { rows, placeholder } = useServerRows(debounced, filters);
  const pending = placeholder;
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <div className="flex w-full min-w-0 flex-col items-stretch gap-(--cipher-space-toolbar-gap)">
        <FilterBar
          label="Secret filters"
          searchLabel="Search secrets"
          searchValue={search}
          onSearchChange={setSearch}
          fields={fields}
          value={filters}
          onChange={setFilters}
          pending={pending}
          slashShortcut={false}
        />
        <DataTable
          label="Secrets"
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          rowLabel={(row) => row.key}
          refreshing={pending}
          empty={
            <NoResultsState
              onClear={() => {
                setSearch("");
                setFilters([]);
              }}
            />
          }
        />
      </div>
      <figcaption className="text-muted-foreground text-xs">
        {`Each search or filter answers after ${latency / 1000} s. Rows stay until the new ones arrive`}
      </figcaption>
    </figure>
  );
}

export default function Example() {
  return (
    <div className="grid w-full min-w-0 grid-cols-1 items-start gap-x-6 gap-y-8">
      <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-(--cipher-space-toolbar-gap)">
          <FilterBar
            label="Secret filters, waiting on results"
            searchLabel="Search secrets"
            searchValue="stripe"
            onSearchChange={() => undefined}
            fields={fields}
            value={[]}
            pending
            slashShortcut={false}
          />
          <DataTable
            label="Secrets, waiting on results"
            rows={secrets}
            columns={columns}
            getRowId={(row) => row.id}
            rowLabel={(row) => row.key}
            refreshing
          />
        </div>
        <figcaption className="text-muted-foreground text-xs">
          {"Waiting on results: the last rows stay while the field and table show the request"}
        </figcaption>
      </figure>
      <Live />
    </div>
  );
}
