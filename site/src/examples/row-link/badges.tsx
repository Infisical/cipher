import { Badge } from "@infisical/cipher/ui/badge";
import { DataTable, type DataTableColumn } from "@infisical/cipher/ui/data-table";
import { RowButton, RowLink } from "@infisical/cipher/ui/row-link";

type Stack = { id: string; name: string; badge?: string; ready: boolean; panel?: boolean };
const stacks: Stack[] = [
  { id: "payments", name: "payments-core", badge: "Locked", ready: true },
  { id: "network", name: "networking", ready: true },
  { id: "preview", name: "preview-environments", badge: "Locked", ready: true, panel: true },
  {
    id: "settlement",
    name: "settlement-reconciliation-workers-eu-central-production-cluster",
    badge: "Locked",
    ready: true
  },
  { id: "draft", name: "staging-sandbox", badge: "Draft", ready: false }
];

type Run = { id: string; message: string; kind?: string };
const runs: Run[] = [
  { id: "1", message: "Preview change", kind: "Speculative plan" },
  { id: "2", message: "Apply" },
  { id: "3", message: "Tear down", kind: "Destroy" }
];

export default function Example() {
  const stackColumns: DataTableColumn<Stack>[] = [
    {
      id: "name",
      header: "Stack",
      primary: true,
      grow: true,
      text: (row) => row.name,
      badges: (row) =>
        row.badge ? <Badge tone={row.ready ? "warn" : "outline"}>{row.badge}</Badge> : undefined,
      render: (row) => (
        <RowLink
          link={{ href: `#stacks/${row.id}` }}
          disabled={!row.ready}
          opens={row.panel ? "panel" : undefined}
        >
          {row.name}
        </RowLink>
      )
    },
    { id: "engine", header: "Engine", width: 160, render: () => "Terraform 1.9.0" }
  ];
  const runColumns: DataTableColumn<Run>[] = [
    {
      id: "message",
      header: "Run",
      primary: true,
      grow: true,
      text: (row) => row.message,
      badges: (row) =>
        row.kind ? (
          <Badge tone={row.kind === "Destroy" ? "bad" : "outline"}>{row.kind}</Badge>
        ) : undefined,
      render: (row) => <RowButton onClick={() => undefined}>{row.message}</RowButton>
    },
    { id: "status", header: "Status", width: 160, render: () => "Planned" }
  ];
  return (
    <div className="grid w-full min-w-0 grid-cols-1 items-start gap-x-6 gap-y-8">
      <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
        <div className="flex min-h-8 w-full min-w-0 flex-col items-stretch gap-3">
          <DataTable
            label="Stacks"
            rows={stacks}
            columns={stackColumns}
            getRowId={(row) => row.id}
            rowLabel={(row) => row.name}
          />
        </div>
        <figcaption className="text-muted-foreground text-xs">
          {"RowLink rows with badges: the hover chevron, or a panel link's expand glyph, follows the badges, so no gap shows between the name and them at rest"}
        </figcaption>
      </figure>
      <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
        <div className="flex min-h-8 w-full min-w-0 flex-col items-stretch gap-3">
          <DataTable
            label="Runs"
            rows={runs}
            columns={runColumns}
            getRowId={(row) => row.id}
            rowLabel={(row) => row.message}
          />
        </div>
        <figcaption className="text-muted-foreground text-xs">
          {"RowButton rows with badges: the expand glyph follows the badges"}
        </figcaption>
      </figure>
    </div>
  );
}
