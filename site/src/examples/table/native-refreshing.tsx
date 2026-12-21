import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@infisical/cipher/ui/table";

const rows = [
  { key: "DATABASE_URL", production: "postgres://prod", staging: "postgres://staging" },
  { key: "STRIPE_SECRET_KEY", production: "sk_live_…", staging: "sk_test_…" },
  {
    key: "PAYMENTS_PLATFORM_LEGACY_CHECKOUT_MIGRATION_SIGNING_KEY",
    production: "Set",
    staging: "Not set"
  }
];

export default function NativeRefreshing() {
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <Table aria-label="Secrets, refreshing" refreshing>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Key</TableHead>
            <TableHead scope="col" style={{ width: 200 }}>
              Production
            </TableHead>
            <TableHead scope="col" style={{ width: 200 }}>
              Staging
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key}>
              <TableCell className="font-mono">{row.key}</TableCell>
              <TableCell>{row.production}</TableCell>
              <TableCell>{row.staging}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <figcaption className="text-muted-foreground text-xs">
        {"Native Table with refreshing: the rows stay while a new search or filter loads"}
      </figcaption>
    </figure>
  );
}
