// "What can I say?" (docs/19 2e). Said aloud ("help", "what can I say"), it
// opens this sheet. Every row is read from the tables the matcher uses —
// VOICE_PHRASES, the number patterns, the "again" phrases — so the sheet
// cannot promise a phrase the matcher refuses, and a phrase added there shows
// up here without a second edit.
import { Copy, Mic } from "lucide-react";
import { toast } from "sonner";
import { RichText } from "@/components/ui/rich-text";
import { BETA_LOCALES } from "../../../../shared/i18n/locales";
import { activeLocale, spokenWords, t, useT, type HelpId } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BetaBadge } from "@/components/ui/beta-badge";
import { Kbd } from "@/components/ui/kbd";
import { shortcutLabel } from "@/lib/platform";
import { VOICE_ACTION_LABEL, VOICE_HELP_GROUPS, VOICE_PHRASES, type SpokenLanguage, type VoiceAction } from "./matchVoiceCommand";
import { NUMBER_PATTERNS } from "./voiceNumbers";
import { COLOR_EXAMPLE } from "./voiceColors";
import { CANVAS_PATTERNS } from "./voiceCanvas";
import { SIZE_PATTERNS } from "./voiceSize";
import { LAYER_PATTERNS, PHOTO_PATTERNS } from "./voicePhoto";
import { spokenLanguage } from "./voiceSpoken";
import { useToolStore } from "@/stores/useToolStore";
import { setVoiceHelpOpen, useVoiceStore, type VoiceHeard } from "./voiceStore";
import { focusVoiceButton } from "./MicButton";
import { formatVoiceDiagnostics, useVoiceDiagnostics, type VoiceDiagPhrase } from "./voiceDiagnostics";

interface Row {
  say: string[];
  does: string;
}

/** The language on screen beside English (ADR-126), or null in English. */
const spokenHere = (): SpokenLanguage | null => {
  const s = spokenWords();
  return s && spokenLanguage(s.source, s.words, []);
};

/** Each action's name and its first two phrases. */
const actionRows = (actions: VoiceAction[], spoken: SpokenLanguage | null): Row[] =>
  actions.map((action) => {
    const label = VOICE_ACTION_LABEL[action];
    if (!spoken) return { does: label, say: VOICE_PHRASES[action].slice(0, 2) };
    return { does: spoken.relabel({ kind: "action", action, label }).label, say: spoken.ways(label).slice(0, 2) };
  });

/** The examples of a table the matcher reads, in the language on screen. */
const exampleRows = (rows: readonly { id: HelpId; say: string | string[] }[], spoken: SpokenLanguage | null): Row[] =>
  rows.map((r) => ({ does: t(`voice.does.${r.id}`), say: spoken?.examples(r.id) ?? [r.say].flat() }));

/** A section's rows: its actions, then its number (and color) examples. */
function groupRows(id: (typeof VOICE_HELP_GROUPS)[number]["id"], actions: VoiceAction[], spoken: SpokenLanguage | null) {
  const numbers = NUMBER_PATTERNS.filter((p) => (id === "canvas" ? !p.tool : p.tool === id));
  return [...actionRows(actions, spoken), ...exampleRows(id === "brush" ? [...numbers, COLOR_EXAMPLE] : numbers, spoken)];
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

function Rows({ rows }: { rows: Row[] }) {
  const t = useT();
  return (
    <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
      {rows.map((r) => (
        <div key={r.does} className="contents">
          <dt className="min-w-0">
            {r.say.map((p, i) => (
              <span key={p}>
                {i > 0 && <span className="text-text-secondary"> {t("voice.help.or")} </span>}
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
  const t = useT();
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
        <h3 className="font-mono text-xs font-semibold text-text-primary">{t("voice.help.recent")}</h3>
        <Button type="button" variant="secondary" onClick={() => void copy()} className="ml-auto py-1.5">
          <Copy aria-hidden />
          {t("voice.help.copy")}
        </Button>
      </div>
      <ul aria-label={t("voice.help.recent")} className="flex flex-col gap-1 text-sm">
        {history.map((r, i) => (
          <li key={i} className="flex min-w-0 gap-2">
            <Said>{r.heard}</Said>
            <span className="text-text-secondary">→</span>
            <span className="min-w-0 truncate text-text-secondary">{r.result}</span>
          </li>
        ))}
      </ul>
      <p className="text-2xs text-text-muted">{t("voice.help.recent.note")}</p>
    </section>
  );
}

/** The last phrases with every guess the recognizer made, newest first. Shown,
 *  never copied: the copy counts words. */
export function VoicePhraseList({ phrases }: { phrases: readonly VoiceDiagPhrase[] }) {
  return (
    <ol className="font-mono text-2xs text-text-secondary">
      {[...phrases].reverse().map((p, i) => (
        <li key={phrases.length - i}>
          {p.language} · {p.guesses.map((g) => `“${g}”`).join(" / ")} → {p.result}
        </li>
      ))}
    </ol>
  );
}

/** Day 1: with `?voice-diagnostics` in the address, a copy of what the
 *  recognizer did, for a real-microphone report. Words are counted, not
 *  copied. Nothing here unless that was asked for. */
function Diagnostics() {
  const t = useT();
  const { enabled, events, phrases } = useVoiceDiagnostics();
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
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <p className="text-2xs text-text-muted">{t("voice.help.diagnostics", { count: events.length })}</p>
        <Button type="button" variant="secondary" onClick={() => void copy()} className="ml-auto py-1.5">
          <Copy aria-hidden />
          {t("voice.help.diagnostics.copy")}
        </Button>
      </div>
      <VoicePhraseList phrases={phrases} />
    </section>
  );
}

/** Whose words these are, for a language no native speaker has read. */
function LanguageNote() {
  const t = useT();
  if (!BETA_LOCALES.includes(activeLocale())) return null;
  return (
    <p data-testid="voice-language-beta" className="text-xs leading-relaxed text-text-muted">
      <BetaBadge />{" "}
      <RichText
        text={t("settings.general.language.beta")}
        tags={{
          contact: (words) => (
            <a href={t("settings.general.language.contactUrl")} target="_blank" rel="noreferrer noopener" className="underline hover:text-text-primary">
              {words}
            </a>
          ),
        }}
      />
      {" · "}
      {t("voice.help.englishToo")}
    </p>
  );
}

const KEYS = {
  alt: () => <Kbd>{shortcutLabel("Alt")}</Kbd>,
  key: (key: string) => <Kbd>{key}</Kbd>,
};

export function VoiceHelpSheet() {
  const t = useT();
  const spoken = spokenHere();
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
            {t("voice.help.title")}
            <BetaBadge />
          </DialogTitle>
          <DialogDescription>
            <RichText text={t("voice.help.body")} tags={KEYS} />
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex min-h-0 flex-col gap-4 overflow-y-auto">
          <LanguageNote />
          <Recent />
          <Diagnostics />
          <Section title={t("voice.help.draw")}>
            <Rows rows={exampleRows(CANVAS_PATTERNS, spoken)} />
          </Section>
          <Section title={t("voice.help.photo")}>
            <Rows rows={exampleRows(PHOTO_PATTERNS, spoken)} />
          </Section>
          <Section title={t("voice.help.size")}>
            <Rows rows={exampleRows(SIZE_PATTERNS, spoken)} />
          </Section>
          <Section title={t("voice.help.layers")}>
            <Rows rows={exampleRows(LAYER_PATTERNS, spoken)} />
          </Section>
          {groups.map((g) => (
            <Section key={g.id} title={g.id === onNow ? t("voice.help.onNow", { title: g.title }) : g.title}>
              <Rows rows={groupRows(g.id, g.actions, spoken)} />
            </Section>
          ))}
          <Section title={t("voice.help.again")}>
            <Rows rows={[{ say: actionRows(["again"], spoken)[0]!.say, does: t("voice.does.again") }]} />
          </Section>
          <Section title={t("voice.help.palette")}>
            <p className="text-sm text-text-secondary">
              <RichText text={t("voice.help.palette.body")} tags={KEYS} />
            </p>
          </Section>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
