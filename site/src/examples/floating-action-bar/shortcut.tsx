import { useEffect, useState } from "react";

import { ActionBarScroller } from "@infisical/cipher/lib/action-bar-host";
import { FloatingActionBar } from "@infisical/cipher/ui/floating-action-bar";
import { List, ListRow } from "@infisical/cipher/ui/list";
import { toast } from "@infisical/cipher/ui/sonner";

const changes = ["stripe_api_key", "database_url", "sentry_dsn"];

export default function Example() {
  const [pending, setPending] = useState(changes);
  const save = () => {
    toast(`Saved ${pending.length} changes.`);
    setPending([]);
  };
  useEffect(() => {
    if (!pending.length) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "s" || !(event.metaKey || event.ctrlKey))
        return;
      event.preventDefault();
      save();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pending]);
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      <div className="flex min-h-8 w-full min-w-0 flex-col items-stretch gap-3">
        <ActionBarScroller className="flex h-[600px] w-full min-w-0 flex-col overflow-auto">
          <List label="Edited secrets" title="Edited secrets">
            {changes.map((key) => (
              <ListRow
                key={key}
                value={key}
                label={key}
                title={<code>{key}</code>}
              />
            ))}
          </List>
          <FloatingActionBar
            label="Pending change actions"
            count={pending.length}
            noun={pending.length === 1 ? "pending change" : "pending changes"}
            clearLabel="Discard changes"
            onClear={() => setPending([])}
            actions={[
              {
                label: "Save changes",
                icon: "check",
                shortcut: "mod+S",
                onClick: save,
              },
            ]}
          />
        </ActionBarScroller>
      </div>
      <figcaption className="text-muted-foreground text-xs">
        {"Hover Save changes to see its shortcut"}
      </figcaption>
    </figure>
  );
}
