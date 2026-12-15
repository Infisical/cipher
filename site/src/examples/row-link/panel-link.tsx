import { DataTable, type DataTableColumn } from "@infisical/cipher/ui/data-table";
import { RowLink } from "@infisical/cipher/ui/row-link";

type Request = { id: string; requester: string; resource: string; requested: string };
const requests: Request[] = [
  {
    id: "req-1",
    requester: "Maya Chen",
    resource: "prod-postgres-primary",
    requested: "2 hours ago"
  },
  {
    id: "req-2",
    requester: "Oluwaseun Adebayo-Williamson",
    resource: "payments-gateway-service-production-eu-west-1",
    requested: "5 hours ago"
  },
  { id: "req-3", requester: "Diego Ramos", resource: "billing-mysql", requested: "1 day ago" }
];

const columns: DataTableColumn<Request>[] = [
  {
    id: "requester",
    header: "Requester",
    primary: true,
    grow: true,
    text: (row) => row.requester,
    render: (row) => (
      <RowLink
        opens="panel"
        link={{ href: `/design-system/components/navigation/row-link?request=${row.id}` }}
      >
        {row.requester}
      </RowLink>
    )
  },
  { id: "resource", header: "Resource", grow: true, mono: true, render: (row) => row.resource },
  { id: "requested", header: "Requested", width: 136, render: (row) => row.requested }
];

export default function Example() {
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <DataTable
        label="Access requests"
        rows={requests}
        columns={columns}
        getRowId={(row) => row.id}
        rowLabel={(row) => row.requester}
      />
      <figcaption className="text-muted-foreground text-xs">
        {
          "Each row is a link whose URL opens a sheet over this page. It keeps link behavior, such as opening in a new tab, with the default cursor and the panel glyph"
        }
      </figcaption>
    </figure>
  );
}
