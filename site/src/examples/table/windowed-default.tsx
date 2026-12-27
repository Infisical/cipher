import * as React from "react";

import { Badge } from "@infisical/cipher/ui/badge";
import {
  DataTable,
  type DataTableColumn,
  type DataTableGroup
} from "@infisical/cipher/ui/data-table";

type Member = { id: string; name: string; email: string; role: string; note: string };

const teams = ["Platform", "Payments", "Identity", "Data", "Support", "Security"];
const roles = ["Admin", "Member", "Viewer"];
const groups: DataTableGroup<Member>[] = teams.map((team, t) => ({
  id: team,
  label: team,
  meta: "200 members",
  rows: Array.from({ length: 200 }, (_, index) => {
    const n = t * 200 + index + 1;
    return {
      id: `member-${n}`,
      name: `Member ${String(n).padStart(4, "0")}`,
      email: `member${n}@example.com`,
      role: roles[n % roles.length],
      note:
        n % 5 === 0
          ? "Joined through the directory sync and still holds access from two earlier teams, pending a quarterly review."
          : "Invited by an admin."
    };
  })
}));

const columns: DataTableColumn<Member>[] = [
  {
    id: "name",
    header: "Name",
    primary: true,
    text: (row) => row.name,
    secondary: (row) => row.email
  },
  { id: "role", header: "Role", width: 120, render: (row) => <Badge>{row.role}</Badge> },
  { id: "note", header: "Note", wrap: true, minWidth: 320, grow: true, text: (row) => row.note }
];

export default function WindowedDefault() {
  const page = React.useRef<HTMLDivElement>(null);
  const [selected, setSelected] = React.useState<string[]>(["member-203", "member-204"]);
  React.useLayoutEffect(() => {
    if (page.current) page.current.scrollTop = 12000;
  }, []);
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <div ref={page} className="h-[520px] w-full min-w-0 overflow-auto">
        <DataTable
          label="Fabricated members by team"
          groups={groups}
          columns={columns}
          getRowId={(row) => row.id}
          rowLabel={(row) => row.name}
          selectable
          selectedIds={selected}
          onSelectionChange={setSelected}
          stickyHeader
        />
      </div>
      <figcaption className="text-muted-foreground text-xs">
        1,200 rows in six groups, scrolling with the page around the table. A DataTable of more than
        300 rows is windowed without a prop: rows keep their own heights, group selection still
        covers rows that are not mounted, and virtual=&#123;false&#125; renders every row.
      </figcaption>
    </figure>
  );
}
