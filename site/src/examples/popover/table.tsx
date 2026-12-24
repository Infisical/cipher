import { Badge } from "@infisical/cipher/ui/badge";
import { Button } from "@infisical/cipher/ui/button";
import { DataTable, type DataTableColumn } from "@infisical/cipher/ui/data-table";
import * as UI from "@infisical/cipher/ui/popover";

import { OverlayStage } from "../overlay-stage";

type Sync = { id: string; name: string; environment: string; failed?: boolean };

const syncs: Sync[] = [
  { id: "aws", name: "aws-parameter-store-payments", environment: "Development" },
  { id: "github", name: "github-payments-api", environment: "Staging", failed: true },
  { id: "vercel", name: "vercel-payments-web", environment: "Production" }
];

const columns: DataTableColumn<Sync>[] = [
  {
    id: "name",
    header: "Name",
    primary: true,
    grow: true,
    minWidth: 120,
    text: (sync) => sync.name,
    secondary: (sync) => sync.environment
  },
  {
    id: "status",
    header: "Status",
    width: 104,
    render: (sync) => (
      <Badge tone={sync.failed ? "bad" : "ok"}>{sync.failed ? "Failed" : "Synced"}</Badge>
    )
  }
];

export default function Example() {
  return (
    <div className="grid w-full min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-6">
      {[undefined, false].map((flush) => (
        <OverlayStage key={String(flush)} height={300}>
          <UI.Popover open>
            <UI.PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                {flush === undefined ? "Secret syncs" : "With padding"}
              </Button>
            </UI.PopoverTrigger>
            <UI.PopoverContent
              aria-label="Secret syncs"
              align="start"
              flush={flush}
              style={{ maxHeight: "none" }}
            >
              <DataTable
                label="Secret syncs"
                rows={syncs}
                columns={columns}
                getRowId={(sync) => sync.id}
                rowLabel={(sync) => sync.name}
              />
            </UI.PopoverContent>
          </UI.Popover>
        </OverlayStage>
      ))}
    </div>
  );
}
