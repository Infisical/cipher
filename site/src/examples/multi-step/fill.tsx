import { useState } from "react";

import { Field } from "@infisical/cipher/ui/field";
import { Input } from "@infisical/cipher/ui/input";
import { List, ListRow } from "@infisical/cipher/ui/list";
import { MultiStep } from "@infisical/cipher/ui/multi-step";
import { Textarea } from "@infisical/cipher/ui/textarea";

import { OverlayStage } from "../overlay-stage";

const initial: Record<string, string> = {
  "SKILL.md":
    "# Rotate credentials\n\nRotate the named credential and confirm the new value works.",
  "scripts/rotate.sh": "#!/bin/sh\nset -eu\n",
  "references/runbook.md": "# Runbook\n"
};

export default function Example() {
  const [name, setName] = useState("rotate-credentials");
  const [contents, setContents] = useState(initial);
  const [file, setFile] = useState("SKILL.md");
  return (
    <OverlayStage height={560}>
      <MultiStep
        variant="sheet"
        size="lg"
        title="New skill"
        open
        modal={false}
        defaultStep={1}
        completeLabel="Create skill"
        onComplete={() => undefined}
        steps={[
          {
            title: "Details",
            content: (
              <Field label="Name" name="name">
                <Input value={name} onChange={(event) => setName(event.target.value)} />
              </Field>
            )
          },
          {
            title: "Files",
            fill: true,
            content: (
              <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-4">
                <List label="Files" variant="plain">
                  {Object.keys(contents).map((entry) => (
                    <ListRow
                      key={entry}
                      value={entry}
                      label={entry}
                      title={entry}
                      current={file === entry}
                      onClick={() => setFile(entry)}
                    />
                  ))}
                </List>
                <Textarea
                  aria-label={file}
                  className="h-full resize-none"
                  value={contents[file]}
                  onChange={(event) =>
                    setContents((previous) => ({ ...previous, [file]: event.target.value }))
                  }
                />
              </div>
            )
          }
        ]}
      />
    </OverlayStage>
  );
}
