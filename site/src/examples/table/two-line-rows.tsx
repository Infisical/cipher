import { Badge } from "@infisical/cipher/ui/badge";
import { DataTable, type DataTableColumn } from "@infisical/cipher/ui/data-table";
import { DropdownMenuItem } from "@infisical/cipher/ui/dropdown-menu";
import { Icon, type IconName } from "@infisical/cipher/ui/icon";

type Service = { id: string; name: string; note?: string; icon: IconName; kind: string; status: string };
const services: Service[] = [
  { id: "api", name: "payments-api", note: "Charges and refunds", icon: "server", kind: "API", status: "Active" },
  { id: "db", name: "orders-db", icon: "vault", kind: "Database", status: "Active" },
  {
    id: "audit",
    name: "github-enterprise-cloud-read-only-audit-log-streaming-and-repository-metadata",
    note: "Read-only access to repositories, pull requests, audit log streams and organization metadata for the compliance agents",
    icon: "key",
    kind: "API",
    status: "Paused"
  },
  { id: "admin", name: "internal-admin", icon: "lock", kind: "SSH", status: "Active" }
];

const status = (row: Service) => (
  <Badge tone={row.status === "Active" ? "ok" : "soft"}>{row.status}</Badge>
);

const fixed: DataTableColumn<Service>[] = [
  {
    id: "name",
    header: "Name",
    primary: true,
    grow: true,
    text: (row) => row.name,
    media: (row) => <Icon name={row.icon} />,
    secondary: (row) => row.note
  },
  { id: "kind", header: "Type", width: 120, text: (row) => row.kind },
  { id: "status", header: "Status", width: 112, render: status }
];

const wrapping: DataTableColumn<Service>[] = [
  {
    id: "name",
    header: "Name",
    primary: true,
    grow: true,
    wrap: true,
    minWidth: 200,
    text: (row) => row.name,
    media: (row) => <Icon name={row.icon} />,
    secondary: (row) => row.note
  },
  { id: "kind", header: "Type", width: 120, text: (row) => row.kind },
  { id: "status", header: "Status", width: 112, render: status }
];

const actions = { renderMenu: () => <DropdownMenuItem>Copy ID</DropdownMenuItem> };

export default function Example() {
  return (
    <div className="grid w-full min-w-0 grid-cols-1 items-start gap-x-6 gap-y-8">
      <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
        <div className="flex min-h-8 w-full min-w-0 flex-col items-stretch gap-3">
          <DataTable
            label="Services"
            rows={services}
            columns={fixed}
            getRowId={(row) => row.id}
            rowLabel={(row) => row.name}
            selectable
            defaultSelectedIds={["db"]}
            rowActions={actions}
          />
        </div>
        <figcaption className="text-muted-foreground text-xs">
          {"A secondary line gives every row the two-line height, and media centers on the row"}
        </figcaption>
      </figure>
      <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
        <div className="flex min-h-8 w-full min-w-0 flex-col items-stretch gap-3">
          <DataTable
            label="Services with wrapping names"
            rows={services}
            columns={wrapping}
            getRowId={(row) => row.id}
            rowLabel={(row) => row.name}
            selectable
            rowActions={actions}
          />
        </div>
        <figcaption className="text-muted-foreground text-xs">
          {"In a wrapping column the row grows, and media stays on the first line with the checkbox and actions"}
        </figcaption>
      </figure>
    </div>
  );
}
