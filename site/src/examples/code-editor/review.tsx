import { useState } from "react";

import { Button } from "@infisical/cipher/ui/button";
import { CodeEditor } from "@infisical/cipher/ui/code-editor";
import { Field } from "@infisical/cipher/ui/field";

const ORIGINAL = "SELECT id, customer, total\nFROM orders\nWHERE status = 'paid'\nORDER BY total DESC;";
const FIXED =
  "SELECT id, customer_id, total\nFROM orders\nWHERE status = 'paid'\nORDER BY total DESC\nLIMIT 100;";

export default function Example() {
  const [query, setQuery] = useState(FIXED);
  const [original, setOriginal] = useState<string | undefined>(ORIGINAL);

  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-6">
      <Field label="Query">
        <CodeEditor value={query} onChange={setQuery} diffAgainst={original} rows={7} />
      </Field>
      {original === undefined ? (
        <Button
          variant="outline"
          onClick={() => {
            setQuery(FIXED);
            setOriginal(ORIGINAL);
          }}
        >
          Show the change again
        </Button>
      ) : (
        <div className="flex gap-3">
          <Button onClick={() => setOriginal(undefined)}>Accept</Button>
          <Button
            variant="outline"
            onClick={() => {
              setQuery(original);
              setOriginal(undefined);
            }}
          >
            Reject
          </Button>
        </div>
      )}
    </div>
  );
}
