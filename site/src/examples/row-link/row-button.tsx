import * as React from "react";

import { Badge } from "@infisical/cipher/ui/badge";
import { DataTable, type DataTableColumn } from "@infisical/cipher/ui/data-table";
import { DropdownMenuItem } from "@infisical/cipher/ui/dropdown-menu";
import { RowButton } from "@infisical/cipher/ui/row-link";
import * as UI from "@infisical/cipher/ui/sheet";

type Finding = {
  id: string;
  resource: string;
  rule: string;
  seen: string;
  locked?: boolean;
};
const findings: Finding[] = [
  {
    id: "1",
    resource: "acme/web",
    rule: "stripe-access-token",
    seen: "8 days ago"
  },
  {
    id: "2",
    resource: "acme/payments-gateway-service-production-eu-west-1-primary-cluster",
    rule: "private-key",
    seen: "9 days ago"
  },
  {
    id: "3",
    resource: "acme/billing",
    rule: "generic-password",
    seen: "11 days ago"
  },
  {
    id: "4",
    resource: "acme/archive",
    rule: "pkcs12-file",
    seen: "14 days ago",
    locked: true
  }
];

export default function Example() {
  const [selected, setSelected] = React.useState<string[]>(["3"]);
  const [opened, setOpened] = React.useState<Finding | null>(null);
  const columns: DataTableColumn<Finding>[] = [
    {
      id: "resource",
      header: "Resource",
      primary: true,
      grow: true,
      text: (row) => row.resource,
      render: (row) => (
        <RowButton disabled={row.locked} onClick={() => setOpened(row)}>
          {row.resource}
        </RowButton>
      )
    },
    {
      id: "rule",
      header: "Rule",
      width: 184,
      mono: true,
      render: (row) => row.rule
    },
    {
      id: "seen",
      header: "Last detected",
      width: 136,
      render: (row) => row.seen
    },
    {
      id: "status",
      header: "Status",
      width: 120,
      render: () => <Badge tone="warn">Unresolved</Badge>
    }
  ];
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <DataTable
        label="Findings"
        rows={findings}
        columns={columns}
        getRowId={(row) => row.id}
        rowLabel={(row) => row.resource}
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        rowActions={{
          renderMenu: () => <DropdownMenuItem>Resolve</DropdownMenuItem>
        }}
      />
      <figcaption className="text-muted-foreground text-xs">
        {
          "Rows open a sheet over the page: default cursor, and an expand glyph after the name on hover or keyboard focus. The last row has nothing to open"
        }
      </figcaption>
      <UI.Sheet open={opened !== null} onOpenChange={(open) => !open && setOpened(null)}>
        <UI.SheetContent>
          <UI.SheetHeader>
            <UI.SheetTitle>{opened?.resource}</UI.SheetTitle>
          </UI.SheetHeader>
          <UI.SheetBody>{opened?.rule}</UI.SheetBody>
        </UI.SheetContent>
      </UI.Sheet>
    </figure>
  );
}
