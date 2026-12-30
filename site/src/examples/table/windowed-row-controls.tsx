import * as React from "react";

import { Button } from "@infisical/cipher/ui/button";
import {
  DataTable,
  type DataTableColumn,
  type DataTableRowActions
} from "@infisical/cipher/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@infisical/cipher/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@infisical/cipher/ui/popover";
import { ScrollArea } from "@infisical/cipher/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableRows
} from "@infisical/cipher/ui/table";

type Account = { id: string; name: string; host: string };

const accounts: Account[] = Array.from({ length: 600 }, (_, index) => ({
  id: `account-${index + 1}`,
  name: `svc-account-${String(index + 1).padStart(3, "0")}`,
  host: `db-${(index % 12) + 1}.internal.example`
}));

const columns: DataTableColumn<Account>[] = [
  { id: "name", header: "Account", primary: true, grow: true, text: (row) => row.name },
  { id: "host", header: "Host", width: 220, text: (row) => row.host }
];

const actions: DataTableRowActions<Account> = {
  menuLabel: "Account options",
  renderMenu: (row) => (
    <>
      <DropdownMenuItem>Rotate {row.name}</DropdownMenuItem>
      <DropdownMenuItem variant="destructive">Remove {row.name}</DropdownMenuItem>
    </>
  )
};

export default function WindowedRowControls() {
  const [picked, setPicked] = React.useState<string>();
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-6">
      <div data-windowed-page="" className="h-[320px] w-full min-w-0 overflow-auto">
        <DataTable
          label="Fabricated service accounts"
          rows={accounts}
          columns={columns}
          getRowId={(row) => row.id}
          rowLabel={(row) => row.name}
          rowActions={actions}
        />
      </div>
      <ScrollArea className="h-[320px] w-full">
        <Table stickyHeader aria-label="Fabricated service accounts, hand-built">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Account</TableHead>
              <TableHead scope="col">Host</TableHead>
              <TableHead scope="col" className="w-56">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRows
              count={accounts.length}
              getKey={(index) => accounts[index].id}
              renderRow={(index) => {
                const account = accounts[index];
                return (
                  <TableRow>
                    <TableCell>{account.name}</TableCell>
                    <TableCell>{account.host}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" size="sm">
                              Details
                              <span className="sr-only"> for {account.name}</span>
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent>{account.host}</PopoverContent>
                        </Popover>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                              Options
                              <span className="sr-only"> for {account.name}</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setPicked(account.name)}>
                              Rotate {account.name}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              }}
            />
          </TableBody>
        </Table>
      </ScrollArea>
      <figcaption className="text-muted-foreground text-xs">
        600 rows each, windowed. A row's menu, popover and dropdown open on a pointer press as they
        do in a short table.{picked ? ` Last picked: ${picked}.` : ""}
      </figcaption>
    </figure>
  );
}
