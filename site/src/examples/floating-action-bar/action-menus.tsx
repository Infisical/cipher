import { useState } from "react";

import { ActionBarScroller } from "@infisical/cipher/lib/action-bar-host";
import { FloatingActionBar } from "@infisical/cipher/ui/floating-action-bar";
import { List, ListRow } from "@infisical/cipher/ui/list";
import { toast } from "@infisical/cipher/ui/sonner";

const rows = [
  { key: "billing", kind: "Folder" },
  { key: "stripe_api_key", kind: "Secret" },
  { key: "database_url", kind: "Secret" },
  { key: "sentry_dsn", kind: "Secret" }
];

export default function Example() {
  const [selected, setSelected] = useState<string[]>(["billing", "stripe_api_key", "database_url"]);
  const folders = rows.filter((row) => row.kind === "Folder" && selected.includes(row.key));
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <div className="flex min-h-8 w-full min-w-0 flex-col items-stretch gap-3">
        <ActionBarScroller className="flex h-[600px] w-full min-w-0 flex-col overflow-auto">
          <List
            label="Resources"
            title="Resources"
            selection="multiple"
            selectedIds={selected}
            onSelectionChange={setSelected}
          >
            {rows.map((row) => (
              <ListRow
                key={row.key}
                value={row.key}
                label={row.key}
                title={<code>{row.key}</code>}
                meta={row.kind}
              />
            ))}
          </List>
          <FloatingActionBar
            count={selected.length}
            onClear={() => setSelected([])}
            actions={[
              {
                label: "Copy",
                icon: "copy",
                items: [
                  {
                    label: "To clipboard",
                    icon: "clipboard-list",
                    disabledReason: folders.length
                      ? "Folders can't be copied to the clipboard"
                      : undefined,
                    disabledFix: {
                      label: "Deselect folders",
                      onClick: () =>
                        setSelected(
                          selected.filter((key) => !folders.some((row) => row.key === key))
                        )
                    },
                    onClick: () => toast(`Copied ${selected.length} secrets.`)
                  },
                  {
                    label: "To another folder",
                    icon: "folder",
                    onClick: () => toast(`Ready to copy ${selected.length} resources.`)
                  }
                ]
              },
              {
                label: "Move",
                icon: "arrow-right",
                onClick: () => toast(`Ready to move ${selected.length} resources.`)
              },
              {
                label: "Delete",
                icon: "trash",
                danger: true,
                onClick: () => toast(`Ready to delete ${selected.length} resources.`)
              }
            ]}
          />
        </ActionBarScroller>
      </div>
      <figcaption className="text-muted-foreground text-xs">
        {
          "Copy opens a menu; its blocked item, the reason and the action that lifts the block sit in one tinted group"
        }
      </figcaption>
    </figure>
  );
}
