import * as React from "react";

import { FileTree, type FileTreeNode } from "@infisical/cipher/ui/file-tree";

const services = ["api", "billing", "gateway", "notifications", "reporting", "search"];
const keys = [
  "DATABASE_URL",
  "DATABASE_POOL_SIZE",
  "REDIS_URL",
  "SENTRY_DSN",
  "SMTP_PASSWORD",
  "STRIPE_SECRET_KEY",
  "JWT_SIGNING_KEY",
  "FEATURE_FLAGS_TOKEN"
];
const items: FileTreeNode[] = services.map((service) => ({
  id: service,
  name: service,
  meta: `${keys.length * 40} secrets`,
  children: Array.from({ length: 40 }, (_, region) => ({
    id: `${service}/region-${region + 1}`,
    name: `region-${String(region + 1).padStart(2, "0")}`,
    children: keys.map((key, index) => ({
      id: `${service}/region-${region + 1}/${key}`,
      name: key,
      icon: "key" as const,
      disabled: index === keys.length - 1 && region % 5 === 0
    }))
  }))
}));
const allFolders = items.flatMap((service) => [
  service.id,
  ...(service.children ?? []).map((region) => region.id)
]);

export default function Example() {
  const [checked, setChecked] = React.useState<string[]>(["api/region-1/REDIS_URL"]);
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <FileTree
        label="Secrets by service and region"
        items={items}
        defaultExpanded={allFolders}
        checkable
        checkedIds={checked}
        onCheckedChange={setChecked}
        maxHeight={360}
      />
      <p className="text-muted-foreground text-xs" aria-live="polite">
        {checked.length} checked
      </p>
    </div>
  );
}
