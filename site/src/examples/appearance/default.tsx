import { Badge } from "@infisical/cipher/ui/badge";
import { Button } from "@infisical/cipher/ui/button";
import { ButtonGroup, ButtonGroupText } from "@infisical/cipher/ui/button-group";
import { Card } from "@infisical/cipher/ui/card";
import { Checkbox } from "@infisical/cipher/ui/checkbox";
import { Field } from "@infisical/cipher/ui/field";
import { Input } from "@infisical/cipher/ui/input";
import { Stack } from "@infisical/cipher/ui/layout";
import { Switch } from "@infisical/cipher/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@infisical/cipher/ui/toggle-group";
import { CipherScope, type Corners, type CursorMode } from "@infisical/cipher/scope";

const scopes: { caption: string; corners?: Corners; cursor?: CursorMode }[] = [
  { caption: "default: square, pointer on links" },
  { caption: 'corners="round" cursor="controls"', corners: "round", cursor: "controls" }
];

export default function Example() {
  return (
    <div className="grid w-full min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] items-start gap-x-6 gap-y-8">
      {scopes.map((scope) => (
        <figure key={scope.caption} className="m-0 flex w-full min-w-0 flex-col gap-3">
          <CipherScope corners={scope.corners} cursor={scope.cursor}>
            <Card variant="framed" title="Rotation" action={<a href="#appearance">History</a>}>
              <Stack gap={16}>
                <Field label="Interval">
                  <Input defaultValue="30 days" />
                </Field>
                <ToggleGroup type="single" defaultValue="auto" aria-label="Mode">
                  <ToggleGroupItem value="auto">Automatic</ToggleGroupItem>
                  <ToggleGroupItem value="manual">Manual</ToggleGroupItem>
                </ToggleGroup>
                <Switch layout="row" label="Notify owners" defaultChecked />
                <Checkbox label="Rotate now" />
                <div className="flex flex-wrap items-center gap-3">
                  <ButtonGroup label="Version history">
                    <Button variant="outline" icon="chev-left" disabledReason="No older versions">
                      Older
                    </Button>
                    <ButtonGroupText>v1</ButtonGroupText>
                    <Button variant="outline" iconRight="chev-right">
                      Newer
                    </Button>
                  </ButtonGroup>
                  <Badge>Due</Badge>
                  <Button variant="accent">Save</Button>
                </div>
              </Stack>
            </Card>
          </CipherScope>
          <figcaption className="text-muted-foreground text-xs">{scope.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
