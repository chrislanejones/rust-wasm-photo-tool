// Example Panel. Built from the panels' own parts: ControlRow for the label and
// the reason a control is unavailable, ToolButtonGroup for a set of choices.
// Open it in the playground's Panel Lab: pnpm dev:playground.
//
// The choice lives in component state until the panel needs it elsewhere. A
// setting other code reads belongs in ToolSettings (lib/types.ts) with its
// default in lib/defaultToolSettings.ts, not in a new store.
import { useState } from "react";
import { ControlRow } from "@/components/ui/control-row";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { labelFor } from "@/features/registry/defineFeature";
import { examplePanelFeature } from "./example-panel.feature";

/** The panel's choices. Ids are what gets stored: keep them once shipped. */
const CHOICES = [
  { id: "first", label: "First" },
  { id: "second", label: "Second" },
] as const;
type Choice = (typeof CHOICES)[number]["id"];

export function ExamplePanel({ disabled = false }: { disabled?: boolean }) {
  const [choice, setChoice] = useState<Choice>("first");
  return (
    <ControlRow label={labelFor(examplePanelFeature, "panel")} reason={disabled ? "Open a photo first" : undefined}>
      {({ labelId, reasonId }) => (
        <ToolButtonGroup
          aria-labelledby={labelId}
          aria-describedby={reasonId}
          options={CHOICES}
          value={choice}
          onChange={(id) => setChoice(id as Choice)}
          disabled={disabled}
        />
      )}
    </ControlRow>
  );
}
