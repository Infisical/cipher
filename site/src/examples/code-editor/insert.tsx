import { useRef, useState } from "react";

import { Button } from "@infisical/cipher/ui/button";
import { CodeEditor, type CodeEditorHandle } from "@infisical/cipher/ui/code-editor";
import { Field } from "@infisical/cipher/ui/field";

const SNIPPET = "SELECT id, email FROM users WHERE created_at > now() - interval '7 days';";

export default function Example() {
  const editorRef = useRef<CodeEditorHandle>(null);
  const [query, setQuery] = useState("-- Recent signups\n");
  const [status, setStatus] = useState("Select text to replace it, or place the cursor to insert.");

  const insert = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const { from, to, text } = editor.getSelection();
    if (editor.replaceRange(from, to, SNIPPET)) {
      setStatus(
        text
          ? `Replaced ${text.length} characters. Mod+Z undoes it.`
          : "Inserted at the cursor. Mod+Z undoes it."
      );
      editor.focus();
    } else {
      setStatus("The editor refused the edit.");
    }
  };

  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-6">
      <Field label="Query">
        <CodeEditor
          ref={editorRef}
          value={query}
          onChange={setQuery}
          shortcuts={{ "Mod-i": insert }}
          placeholder="Write a query"
          rows={6}
        />
      </Field>
      <Button onClick={insert}>Insert snippet</Button>
      <p role="status" className="text-sm">
        {status} Mod+I also inserts it.
      </p>
    </div>
  );
}
