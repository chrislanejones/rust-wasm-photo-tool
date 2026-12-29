// Voice Lab: the real voice controller, mic button and bubble against a FAKE
// recognizer. No microphone, no speech service, no WASM: you type what the
// recognizer "heard" and press the buttons a real one would press for you
// (interim, final, a duplicate final, end, an error).
//
// What it is for: the states that are hard to reach by talking. A blocked
// microphone, a missing on-device pack, a browser with no recognizer, a
// recognizer that delivers its result after you cancelled.
//
// What is real: the matcher, the handlers, the bubble and its text field, the
// "This device only" switch. What is recorded instead of done: undo, redo,
// zoom, photo and compare (the palette's action bridge is a recorder here),
// and every recognizer call.
//
// Ported from claude/voice-phase-2 (fa3b7b6), whose capability policy this
// branch does not have: the fixtures set the two switches voice really reads
// (Settings › Voice commands, and This device only).
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/number-field";
import { SelectField } from "@/components/ui/select-field";
import { setPaletteActions } from "@/features/commandPalette";
import { showLanguage } from "@/lib/i18n";
import { MicButton, setVoiceLocalOnly, useVoiceStore } from "@/features/voice";
import { VoiceController } from "@/features/voice/VoiceHost";
import type { RecognitionCtor, RecognitionLike, RecognitionResultEvent } from "@/features/voice/speech";
import {
  clearVoiceDiagnostics,
  formatVoiceDiagnostics,
  setVoiceDiagnostics,
  useVoiceDiagnostics,
} from "@/features/voice/voiceDiagnostics";
import { VoicePhraseList } from "@/features/voice/VoiceHelpSheet";
import { CORPORA, phrasesOf, type CorpusLanguage } from "@/features/voice/corpus";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { VOICE_FIXTURES, type VoiceFixture } from "../fixtures";
import { settingsDiff, type Log } from "../model";

type Result = { transcript: string }[] & { isFinal: boolean };

interface LabRecognizer extends RecognitionLike {
  emit(text: string, final: boolean): void;
  repeatLast(): void;
  fail(error: string): void;
  finish(): void;
}

/** A recognizer class for one fixture. Every call it receives is logged. */
function makeRecognition(fx: VoiceFixture, log: Log, live: { current: LabRecognizer | null }): RecognitionCtor | null {
  if (fx.browser === "none") return null;
  let n = 0;
  class LabRecognition implements LabRecognizer {
    lang = "";
    continuous = false;
    interimResults = false;
    maxAlternatives = 1;
    processLocally?: boolean;
    onstart = null;
    onaudiostart: ((e: Event) => void) | null = null;
    onresult: ((e: RecognitionResultEvent) => void) | null = null;
    onerror: ((e: { error: string }) => void) | null = null;
    onend: ((e: Event) => void) | null = null;
    private id = ++n;
    private lastEvent: RecognitionResultEvent | null = null;
    constructor() {
      log(`recognizer #${this.id} constructed`);
      live.current = this;
    }
    start() {
      log(`recognizer #${this.id} start (${this.processLocally ? "on this device" : "MAY SEND AUDIO OUT"})`);
      const failWith = fx.failOnStart;
      if (failWith) queueMicrotask(() => this.fail(failWith));
      else this.onaudiostart?.(new Event("audiostart"));
    }
    stop() {
      log(`recognizer #${this.id} stop`);
      this.onend?.(new Event("end"));
    }
    abort() {
      log(`recognizer #${this.id} abort`);
      this.onend?.(new Event("end"));
    }
    emit(text: string, final: boolean) {
      // "|" between the guesses, best first, as a recognizer ranks them.
      const guesses = text.split("|").map((g) => ({ transcript: g.trim() }));
      const r: Result = Object.assign(guesses, { isFinal: final });
      this.lastEvent = { resultIndex: 0, results: [r] };
      log(`recognizer #${this.id} ${final ? "final" : "interim"} “${text}”`);
      this.onresult?.(this.lastEvent);
    }
    repeatLast() {
      if (!this.lastEvent) return;
      log(`recognizer #${this.id} duplicate event`);
      this.onresult?.(this.lastEvent);
    }
    fail(error: string) {
      log(`recognizer #${this.id} error ${error}`);
      this.onerror?.({ error });
      this.onend?.(new Event("end"));
    }
    finish() {
      log(`recognizer #${this.id} end`);
      this.onend?.(new Event("end"));
    }
  }
  if (fx.browser === "local-capable") {
    Object.assign(LabRecognition, {
      available: () => {
        log("on-device: available() called");
        return Promise.resolve(fx.pack);
      },
      install: () => {
        log("on-device: install() called");
        return Promise.resolve(true);
      },
    });
  }
  return LabRecognition;
}

/** Put every store the voice feature reads into the fixture's state. */
function applyFixture(fx: VoiceFixture): void {
  setVoiceLocalOnly(fx.localOnly);
  useVoiceStore.setState({
    enabled: true,
    status: "idle",
    bubble: { kind: "hidden" },
    helpOpen: false,
    onDevice: "unknown",
    install: { state: "idle" },
  });
  useUIStore.setState({ onlineFeaturesEnabled: fx.online });
  useToolStore.setState({
    toolSettings: { ...defaultToolSettings },
    ...(fx.brush ? { activeTool: "brush" as const, brushMode: "paint" as const } : { activeTool: "compress" as const }),
  });
}

const PHRASES = [
  "zoom in",
  "could you zoom in please",
  "go to the crop tool",
  "turn opacity down to fifty",
  "don't undo",
  "again",
  "brush size 40",
  "brush size 400",
  "opacity 50 percent",
  "theme",
  "zoom to 100",
  "brush",
  "what can I say",
];
const ERRORS = ["no-speech", "not-allowed", "audio-capture", "network", "language-not-supported", "aborted"];

export function VoiceLab({ fixture, log }: { fixture: string; log: Log }) {
  const fx = VOICE_FIXTURES[fixture]!;
  // Before the first render of the controller, so it mounts into the fixture.
  useState(() => applyFixture(fx));
  const live = useRef<LabRecognizer | null>(null);
  const Recognition = useMemo(() => makeRecognition(fx, log, live), [fx, log]);
  const [text, setText] = useState(PHRASES[0]!);
  const [language, setLanguage] = useState<CorpusLanguage>("en-US");
  const phrases = useMemo(() => phrasesOf(CORPORA[language]), [language]);

  useEffect(() => () => void showLanguage("en-US"), []);
  const [error, setError] = useState(ERRORS[0]!);
  const [compact, setCompact] = useState(false);
  const localOnly = useVoiceStore((s) => s.localOnly);
  const enableOnDevice = useVoiceStore((s) => s.enableOnDevice);
  const bubbleKind = useVoiceStore((s) => s.bubble.kind);

  // The action bridge, as recorders.
  useEffect(() => {
    const rec = (id: string) => () => log(`action ${id}`);
    setPaletteActions({
      undo: rec("undo"),
      redo: rec("redo"),
      zoomIn: rec("zoomIn"),
      zoomOut: rec("zoomOut"),
      zoomReset: rec("zoomReset"),
      rotateCw: rec("rotateCw"),
    });
    return () => setPaletteActions(null);
  }, [log]);

  // What the handlers changed, read back from the stores they wrote.
  useEffect(() => {
    const offTool = useToolStore.subscribe((s, prev) => {
      for (const line of settingsDiff(prev.toolSettings, s.toolSettings)) log(`toolSettings ${line}`);
    });
    const offUi = useUIStore.subscribe((s, prev) => {
      if (s.showGallery !== prev.showGallery) log(`gallery panel → ${s.showGallery ? "shown" : "hidden"}`);
    });
    const offVoice = useVoiceStore.subscribe((s, prev) => {
      if (s.bubble.kind !== prev.bubble.kind && s.bubble.kind !== "hidden") log(`bubble ${s.bubble.kind}`);
    });
    return () => {
      offTool();
      offUi();
      offVoice();
    };
  }, [log]);

  // Day 1 diagnostics: on while the lab is open, labeled simulated.
  useEffect(() => {
    setVoiceDiagnostics(true, "simulated");
    return () => setVoiceDiagnostics(false);
  }, []);

  const rec = () => live.current;
  return (
    <div className="space-y-4" data-testid="voice-lab">
      <p className="text-xs text-text-secondary">{fx.note}</p>
      <div className="flex flex-wrap items-center gap-3">
        <MicButton />
        <span data-testid="voice-lab-where" className="text-xs text-text-secondary">
          {Recognition ? (localOnly ? "This device only" : "Browser's speech service") : "No recognizer: the field"}
        </span>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={localOnly} onChange={(e) => setVoiceLocalOnly(e.target.checked)} />
          This device only (set directly)
        </label>
        <Button variant="secondary" disabled={!enableOnDevice} onClick={() => void enableOnDevice?.()}>
          Set up on this device (the Settings click)
        </Button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} />
          Compact layout
        </label>
      </div>

      <div className="space-y-2 rounded-lg bg-bg-secondary p-3">
        <h3 className="text-sm font-semibold">The fake recognizer</h3>
        <div className="flex flex-wrap items-end gap-2">
          <TextField label="It heard" value={text} onChange={(e) => setText(e.target.value)} />
          <Button onClick={() => rec()?.emit(text, false)}>Interim</Button>
          <Button onClick={() => rec()?.emit(text, true)}>Final</Button>
          <Button variant="secondary" onClick={() => rec()?.repeatLast()}>
            Duplicate event
          </Button>
          <Button variant="secondary" onClick={() => rec()?.finish()}>
            End
          </Button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-0.5">
            <span id="voice-lab-language" className="text-xs text-text-secondary">
              App language
            </span>
            <SelectField
              aria-labelledby="voice-lab-language"
              value={language}
              onChange={(e) => {
                const next = e.target.value as CorpusLanguage;
                setLanguage(next);
                void showLanguage(next);
              }}
            >
              {Object.keys(CORPORA).map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span id="voice-lab-phrase" className="text-xs text-text-secondary">
              A phrase from the corpus ({phrases.length})
            </span>
            <SelectField aria-labelledby="voice-lab-phrase" value={text} onChange={(e) => setText(e.target.value)}>
              {!phrases.some((p) => p.say === text) && <option value={text}>{text}</option>}
              {phrases.map((p) => (
                <option key={p.say} value={p.say}>
                  {p.say} ({p.want})
                </option>
              ))}
            </SelectField>
          </div>
        </div>
        <p className="text-xs text-text-secondary">Several guesses: put | between them, best first.</p>
        <div className="flex flex-wrap gap-1">
          {PHRASES.map((p) => (
            <Button key={p} variant="ghost" onClick={() => setText(p)}>
              {p}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-0.5">
            <span id="voice-lab-error" className="text-xs text-text-secondary">
              Error
            </span>
            <SelectField aria-labelledby="voice-lab-error" value={error} onChange={(e) => setError(e.target.value)}>
              {ERRORS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </SelectField>
          </div>
          <Button variant="secondary" onClick={() => rec()?.fail(error)}>
            Fail
          </Button>
          <Button
            variant="secondary"
            onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))}
          >
            Escape
          </Button>
        </div>
      </div>

      <p className="text-xs text-text-secondary" data-testid="voice-lab-bubble">
        Bubble: {bubbleKind}
      </p>
      <VoiceController compact={compact} recognition={Recognition} />
      <SessionLog />
    </div>
  );
}

/** The controller's own diagnostics (voiceDiagnostics.ts), newest last:
 *  every recognizer event, the match and what ran, per press. */
function SessionLog() {
  const events = useVoiceDiagnostics((s) => s.events);
  const phrases = useVoiceDiagnostics((s) => s.phrases);
  const [copied, setCopied] = useState<string | null>(null);
  // Say whether it worked, as the help sheet's Copy does: a rejected write or
  // no clipboard API at all must not look like a copy.
  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(formatVoiceDiagnostics(events));
      setCopied("Copied");
    } catch {
      setCopied("Couldn't copy");
    }
  };
  return (
    <div className="space-y-2 rounded-lg bg-bg-secondary p-3" data-testid="voice-lab-diagnostics">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold">Session log · simulated recognizer</h3>
        {copied && (
          <span className="ml-auto text-xs text-text-secondary" role="status">
            {copied}
          </span>
        )}
        <Button variant="secondary" className={copied ? undefined : "ml-auto"} onClick={() => void copy()}>
          Copy (words redacted)
        </Button>
        <Button variant="ghost" onClick={clearVoiceDiagnostics}>
          Clear
        </Button>
      </div>
      <VoicePhraseList phrases={phrases} />
      <ol className="max-h-48 overflow-y-auto font-mono text-2xs text-text-secondary">
        {events.slice(-40).map((e, i) => (
          <li key={i}>
            #{e.session} +{e.at}ms {e.type}
            {e.detail ? ` · ${e.detail}` : ""}
          </li>
        ))}
      </ol>
    </div>
  );
}
