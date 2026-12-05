import * as React from "react";

import { Button } from "@infisical/cipher/ui/button";
import * as UI from "@infisical/cipher/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@infisical/cipher/ui/tabs";

import { OverlayStage } from "../overlay-stage";

const EditSkill = ({ name, tabbed }: { name: string; tabbed?: boolean }) => {
  const [tab, setTab] = React.useState("instructions");
  return (
    <>
      <UI.SheetHeader
        tabs={
          tabbed ? (
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList aria-label="Skill">
                <TabsTrigger value="instructions">Instructions</TabsTrigger>
                <TabsTrigger value="files">Files</TabsTrigger>
              </TabsList>
            </Tabs>
          ) : undefined
        }
      >
        <UI.SheetTitle>Edit {name}</UI.SheetTitle>
      </UI.SheetHeader>
      <UI.SheetBody>
        <p>Instructions the agent follows when it runs this skill.</p>
      </UI.SheetBody>
      <UI.SheetFooter>
        <UI.SheetClose asChild>
          <Button variant="outline">Cancel</Button>
        </UI.SheetClose>
        <Button>Save</Button>
      </UI.SheetFooter>
    </>
  );
};

export default function Example() {
  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {[false, true].map((tabbed) => (
        <OverlayStage key={String(tabbed)} height={360}>
          <UI.Sheet open modal={false}>
            <UI.SheetContent>
              <EditSkill name="rotate-credentials" tabbed={tabbed} />
            </UI.SheetContent>
          </UI.Sheet>
        </OverlayStage>
      ))}
    </div>
  );
}
