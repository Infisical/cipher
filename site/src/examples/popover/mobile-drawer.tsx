import { useState } from "react";

import { Badge } from "@infisical/cipher/ui/badge";
import { Button } from "@infisical/cipher/ui/button";
import { DataTable, type DataTableColumn } from "@infisical/cipher/ui/data-table";
import * as UI from "@infisical/cipher/ui/popover";

import { OverlayStage } from "../overlay-stage";

type Rotation = { id: string; name: string; environment: string; failed?: boolean };

const rotations: Rotation[] = [
  { id: "orders", name: "orders-db", environment: "Production", failed: true },
  { id: "billing", name: "billing-api", environment: "Staging" },
  {
    id: "analytics",
    name: "analytics-warehouse-readonly-credentials-eu-central",
    environment: "Production"
  }
];

const columns: DataTableColumn<Rotation>[] = [
  {
    id: "name",
    header: "Name",
    primary: true,
    grow: true,
    minWidth: 120,
    wrap: true,
    text: (rotation) => rotation.name,
    secondary: (rotation) => rotation.environment
  },
  {
    id: "status",
    header: "Status",
    width: 104,
    render: (rotation) => (
      <Badge tone={rotation.failed ? "bad" : "info"}>{rotation.failed ? "Failed" : "Due"}</Badge>
    )
  }
];

export default function Example() {
  const [open, setOpen] = useState(true);
  return (
    <OverlayStage height={480}>
      <UI.Popover mobile="drawer" mobileTitle="Upcoming Rotations" open={open} onOpenChange={setOpen}>
        <UI.PopoverTrigger asChild>
          <Button variant="outline" size="sm">
            View
          </Button>
        </UI.PopoverTrigger>
        <UI.PopoverContent
          aria-label="Upcoming Rotations"
          align="start"
          style={{ width: "var(--cipher-size-sheet-sm)" }}
          onFocusOutside={(event) => event.preventDefault()}
        >
          <DataTable
            label="Upcoming rotations"
            rows={rotations}
            columns={columns}
            getRowId={(rotation) => rotation.id}
            rowLabel={(rotation) => rotation.name}
          />
        </UI.PopoverContent>
      </UI.Popover>
    </OverlayStage>
  );
}
