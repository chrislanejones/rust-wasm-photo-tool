// Pins panel: where the next pin goes, and Renumber. The sequence and the
// action come from useAnnotationStore (published by hooks/usePinSteps); the
// rules are lib/pinSteps.ts.
import { useState } from "react";
import { ListOrdered, MapPin, MessageSquareText, MoveUpRight, Slash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { TextField } from "@/components/ui/number-field";
import { pinLabelKind, pinLabelText, type PinLabelStyle } from "@/lib/pinLabel";
import { nextPinNumber, parsePinLabel } from "@/lib/pinSteps";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { t, useT } from "@/lib/i18n";

// Smart Callout v1 rides the Pins tab rather than being its own sub-tool:
// the Shapes sub-mode reaches useDrawingTools through AppShell, which gains
// nothing new. Callout = pin + label + leader (lib/callouts.ts).
const DROP = [
  { id: "pin", get label() { return t("tools.pins.drop.pin"); }, icon: MapPin },
  { id: "callout", get label() { return t("tools.pins.drop.callout"); }, icon: MessageSquareText },
] as const;

// What a new callout's leader is drawn as (lib/callouts `LEADER_KIND`). Line
// is the default; callouts made before keep their arrow.
const LEADER = [
  { id: "line", get label() { return t("tools.pins.leader.line"); }, icon: Slash },
  { id: "arrow", get label() { return t("tools.pins.leader.arrow"); }, icon: MoveUpRight },
] as const;

export function PinStepsControls({ style }: { style: PinLabelStyle }) {
  const t = useT();
  const { max, gaps } = useAnnotationStore((s) => s.pinSequence);
  const pinNext = useAnnotationStore((s) => s.pinNext);
  const setPinNext = useAnnotationStore((s) => s.setPinNext);
  const renumber = useAnnotationStore((s) => s.renumberPins);
  const callout = useAnnotationStore((s) => s.calloutMode);
  const setCallout = useAnnotationStore((s) => s.setCalloutMode);
  const leader = useAnnotationStore((s) => s.calloutLeader);
  const setLeader = useAnnotationStore((s) => s.setCalloutLeader);
  const next = nextPinNumber(max, pinNext);
  const shown = pinLabelText(next, pinLabelKind(style));
  // What is being typed; the field shows the live Next value otherwise.
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const n = parsePinLabel(draft, style);
    // "After the last" is the default, not a fixed number that goes stale.
    if (n !== null) setPinNext(n > max ? null : n);
    setDraft(null);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <SectionHeader
        title={t("tools.pins.steps")}
        info={t("tools.pins.steps.info")}
      />
      <ToolButtonGroup
        aria-label={t("tools.pins.drop")}
        options={DROP}
        value={callout ? "callout" : "pin"}
        onChange={(id) => setCallout(id === "callout")}
      />
      {callout && (
        <ToolButtonGroup aria-label={t("tools.pins.leader")} options={LEADER} value={leader} onChange={setLeader} />
      )}
      <div className="flex items-end gap-2">
        <TextField
          label={t("tools.pins.next")}
          className="max-w-20"
          inputMode={style === "numbers" ? "numeric" : "text"}
          value={draft ?? shown}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setDraft(null);
          }}
        />
        <Button
          variant="secondary"
          className="flex-1"
          disabled={!gaps || !renumber}
          onClick={() => renumber?.()}
          title={t("tools.pins.renumber.title")}
        >
          <ListOrdered aria-hidden /> {t("tools.pins.renumber")}
        </Button>
      </div>
    </div>
  );
}
