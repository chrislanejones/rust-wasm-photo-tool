// "What can I say?" (docs/19 2e). Said aloud ("help", "what can I say"), it
// opens this sheet. Every row is read from the tables the matcher uses —
// VOICE_PHRASES, the number patterns, the "again" phrases — so the sheet
// cannot promise a phrase the matcher refuses, and a phrase added there shows
// up here without a second edit.
import { Copy, Mic } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BetaBadge } from "@/components/ui/beta-badge";
import { Kbd } from "@/components/ui/kbd";
import { shortcutLabel } from "@/lib/platform";
import { VOICE_ACTION_LABEL, VOICE_HELP_GROUPS, VOICE_PHRASES, type VoiceAction } from "./matchVoiceCommand";
import { NUMBER_PATTERNS } from "./voiceNumbers";
import { COLOR_EXAMPLE } from "./voiceColors";
import { CANVAS_PATTERNS } from "./voiceCanvas";
import { SIZE_PATTERNS } from "./voiceSize";
import { LAYER_PATTERNS, PHOTO_PATTERNS } from "./voicePhoto";
import { useToolStore } from "@/stores/useToolStore";
import { setVoiceHelpOpen, useVoiceStore, type VoiceHeard } from "./voiceStore";
import { focusVoiceButton } from "./MicButton";
import { formatVoiceDiagnostics, useVoiceDiagnostics } from "./voiceDiagnostics";

/** Each action's name and its first two phrases. */
const actionRows = (actions: VoiceAction[]) =>
  actions.map((a) => ({ does: VOICE_ACTION_LABEL[a], say: VOICE_PHRASES[a].slice(0, 2) }));

/** A section's rows: its actions, then its number (and color) examples. */
function groupRows(id: (typeof VOICE_HELP_GROUPS)[number]["id"], actions: VoiceAction[]) {
  const numbers = NUMBER_PATTERNS.filter((p) => (id === "canvas" ? !p.tool : p.tool === id)).map((p) => ({
    say: [p.say],
    does: p.does,
  }));
  const color = id === "brush" ? [{ say: [COLOR_EXAMPLE.say], does: COLOR_EXAMPLE.does }] : [];
  return [...actionRows(actions), ...numbers, ...color];
}

/** The tool on now, for putting its section first. */
function useToolSection(): "brush" | "eraser" | null {
  return useToolStore((s) =>
    s.activeTool === "brush" ? "brush" : s.activeTool === "ai" && (s.eraserMode === "brush" || s.eraserMode === "magic") ? "eraser" : null,
  );
}

function Said({ children }: { children: string }) {
  return <span className="font-mono text-text-primary">“{children}”</span>;
}

function Rows({ rows }: { rows: { say: string[]; does: string }[] }) {
  return (
    <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
      {rows.map((r) => (
        <div key={r.does} className="contents">
          <dt className="min-w-0">
            {r.say.map((p, i) => (
              <span key={p}>
                {i > 0 && <span className="text-text-secondary"> or </span>}
                <Said>{p}</Said>
              </span>
            ))}
          </dt>
          <dd className="min-w-0 text-text-secondary">{r.does}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-mono text-xs font-semibold text-text-primary">{title}</h3>
      {children}
    </section>
  );
}

/** "heard → result", one per line, newest first: what Copy puts on the
 *  clipboard for a bug report. */
const historyText = (rows: VoiceHeard[]) => rows.map((r) => `${r.heard} → ${r.result}`).join("\n");

/** The last few things heard (12-07-2026): in memory only, for this session. */
function Recent() {
  const history = useVoiceStore((s) => s.history);
  if (history.length === 0) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(historyText(history));
      toast.success(t("toast.voice.historyCopied"));
    } catch {
      toast.info(t("toast.voice.historyCopyFailed"));
    }
  };
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <h3 className="font-mono text-xs font-semibold text-text-primary">Recently heard</h3>
        <Button type="button" variant="secondary" onClick={() => void copy()} className="ml-auto py-1.5">
          <Copy aria-hidden />
          Copy
        </Button>
      </div>
      <ul aria-label="Recently heard" className="flex flex-col gap-1 text-sm">
        {history.map((r, i) => (
          <li key={i} className="flex min-w-0 gap-2">
            <Said>{r.heard}</Said>
            <span className="text-text-secondary">→</span>
            <span className="min-w-0 truncate text-text-secondary">{r.result}</span>
          </li>
        ))}
      </ul>
      <p className="text-2xs text-text-muted">Kept for this session only — never saved or sent.</p>
    </section>
  );
}

/** Day 1: with `?voice-diagnostics` in the address, a copy of what the
 *  recognizer did, for a real-microphone report. Words are counted, not
 *  copied. Nothing here unless that was asked for. */
function Diagnostics() {
  const { enabled, events } = useVoiceDiagnostics();
  if (!enabled) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatVoiceDiagnostics(events));
      toast.success(t("toast.voice.diagnosticsCopied"));
    } catch {
      toast.info(t("toast.voice.diagnosticsCopyFailed"));
    }
  };
  return (
    <section className="flex items-center gap-2">
      <p className="text-2xs text-text-muted">Diagnostics on · {events.length} events, this tab only</p>
      <Button type="button" variant="secondary" onClick={() => void copy()} className="ml-auto py-1.5">
        <Copy aria-hidden />
        Copy diagnostics
      </Button>
    </section>
  );
}

export function VoiceHelpSheet() {
  const open = useVoiceStore((s) => s.helpOpen);
  const onNow = useToolSection();
  // The tool that's on comes first, and says so; the others keep their order.
  const groups = onNow ? [...VOICE_HELP_GROUPS.filter((g) => g.id === onNow), ...VOICE_HELP_GROUPS.filter((g) => g.id !== onNow)] : VOICE_HELP_GROUPS;
  return (
    <Dialog open={open} onOpenChange={setVoiceHelpOpen}>
      <DialogContent
        className="flex max-h-[80vh] flex-col"
        // Closed (Escape, its ✕, a click outside): back to the Voice button,
        // as every close of the voice tool does.
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          focusVoiceButton();
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-mono text-sm font-semibold text-text-primary">
            <Mic aria-hidden className="h-[18px] w-[18px] text-accent" />
            What you can say
            <BetaBadge />
          </DialogTitle>
          <DialogDescription>
            Press Voice or <Kbd>{shortcutLabel("Alt")}</Kbd> <Kbd>M</Kbd> and say one. Hold either to talk, and let go to run it.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex min-h-0 flex-col gap-4 overflow-y-auto">
          <Recent />
          <Diagnostics />
          <Section title="Draw and edit">
            <Rows rows={CANVAS_PATTERNS} />
          </Section>
          <Section title="The whole photo">
            <Rows rows={PHOTO_PATTERNS} />
          </Section>
          <Section title="Crop, resize and export">
            <Rows rows={SIZE_PATTERNS} />
          </Section>
          <Section title="Layers">
            <Rows rows={LAYER_PATTERNS} />
          </Section>
          {groups.map((g) => (
            <Section key={g.id} title={g.id === onNow ? `${g.title} (on now)` : g.title}>
              <Rows rows={groupRows(g.id, g.actions)} />
            </Section>
          ))}
          <Section title="Once more">
            <Rows rows={[{ say: VOICE_PHRASES.again.slice(0, 2), does: "The last command again (never a delete)" }]} />
          </Section>
          <Section title="Anything in the command palette">
            <p className="text-sm text-text-secondary">
              Say a tool or a Settings page by its name, the way the palette (<Kbd>{shortcutLabel("Alt")}</Kbd> <Kbd>,</Kbd>) lists it.
            </p>
          </Section>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
