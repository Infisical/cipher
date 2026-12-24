import { useState } from "react";

import { Button } from "@infisical/cipher/ui/button";
import * as UI from "@infisical/cipher/ui/hover-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@infisical/cipher/ui/table";

import { OverlayStage } from "../overlay-stage";

const tags = [
  { key: "team", value: "payments" },
  { key: "env", value: "production" },
  { key: "cost-center", value: "4410" }
];

export default function Example() {
  const [open, setOpen] = useState(true);
  return (
    <OverlayStage height={320}>
      <UI.HoverCard mobile="drawer" mobileTitle="Resource Tags" open={open} onOpenChange={setOpen}>
        <UI.HoverCardTrigger asChild>
          <Button variant="outline" size="sm">
            3 tags
          </Button>
        </UI.HoverCardTrigger>
        <UI.HoverCardContent aria-label="Resource Tags" align="start">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tags.map((tag) => (
                <TableRow key={tag.key}>
                  <TableCell>{tag.key}</TableCell>
                  <TableCell>{tag.value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </UI.HoverCardContent>
      </UI.HoverCard>
    </OverlayStage>
  );
}
