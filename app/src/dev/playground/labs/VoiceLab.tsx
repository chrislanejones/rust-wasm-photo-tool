// Voice Lab: the real voice controller, mic button and bubble against a FAKE
// recognizer. No microphone, no speech service, no WASM: you type what the
// recognizer "heard" and press the buttons a real one would press for you
// (interim, final, a duplicate final, end, an error).
//
// What it is for: the states that are hard to reach by talking. A blocked
// microphone, a missing language pack, a switch that moves mid-sentence, a
// recognizer that delivers its result after you cancelled.
//
// What is real: the capability policy, the matcher, the handlers, the bubble.
// What is recorded instead of done: undo, redo, zoom, photo and compare (the
// palette's action bridge is a recorder here), and every recognizer call.
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/number-field";
import { SelectField } from "@/components/ui/select-field";
import { setPaletteActions } from "@/features/commandPalette";
import { MicButton, setVoicePreference, useVoiceCapability, useVoiceStore, voiceReasonMessage, type VoicePreference } from "@/features/voice";
import { VoiceController } from "@/features/voice/VoiceHost";
import type { RecognitionCtor, RecognitionLike, RecognitionResultEvent } from "@/features/voice/speech";
import { useVoiceAliasStore } from "@/features/voice/voiceAliases";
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
      if (fx.micDenied) queueMicrotask(() => this.fail("not-allowed"));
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
      const r: Result = Object.assign([{ transcript: text }], { isFinal: final });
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
      available: () => Promise.resolve(fx.pack),
      install: () => {
        log("language pack: install() called");
        return Promise.resolve(true);
      },
    });
  }
  return LabRecognition;
}

/** Put every store the voice feature reads into the fixture's state. */
function applyFixture(fx: VoiceFixture): void {
  if (fx.preference === "unset") useVoiceStore.setState({ preference: "unset", enabled: true });
  else setVoicePreference(fx.preference);
  useVoiceStore.setState({
    status: "idle",
    bubble: { kind: "hidden" },
    localPack: fx.browser !== "local-capable" ? "unsupported" : fx.pack === "unavailable" ? "unsupported" : fx.pack,
  });
  useVoiceAliasStore.setState({ aliases: [], unsaved: false });
  useUIStore.setState({ onlineFeaturesEnabled: fx.online, aiComposerOpen: false });
  useToolStore.setState({
    toolSettings: { ...defaultToolSettings },
    ...(fx.brush ? { activeTool: "brush" as const, brushMode: "paint" as const } : { activeTool: "compress" as const }),
  });
}

const PHRASES = [
  "zoom in",
  "undo twice",
  "brush size 40 pixels",
  "brush size 400",
  "opacity 50 percent",
  "theme",
  "reset zoom",
  "OCR",
  "disable AI",
  "what can I say",
];
const ERRORS = ["no-speech", "not-allowed", "audio-capture", "network", "language-not-supported", "aborted"];
const PREFERENCES: Exclude<VoicePreference, "unset">[] = ["off", "local", "browser"];

export function VoiceLab({ fixture, log }: { fixture: string; log: Log }) {
  const fx = VOICE_FIXTURES[fixture]!;
  // Before the first render of the controller, so it mounts into the fixture.
  useState(() => applyFixture(fx));
  const live = useRef<LabRecognizer | null>(null);
  const Recognition = useMemo(() => makeRecognition(fx, log, live), [fx, log]);
  const [text, setText] = useState(PHRASES[0]!);
  const [error, setError] = useState(ERRORS[0]!);
  const [compact, setCompact] = useState(false);
  const capability = useVoiceCapability();
  const preference = useVoiceStore((s) => s.preference);
  const online = useUIStore((s) => s.onlineFeaturesEnabled);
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
      nextPhoto: rec("nextPhoto"),
      prevPhoto: rec("prevPhoto"),
      toggleCompare: rec("toggleCompare"),
    });
    return () => setPaletteActions(null);
  }, [log]);

  // What the handlers changed, read back from the stores they wrote.
  useEffect(() => {
    const offTool = useToolStore.subscribe((s, prev) => {
      for (const line of settingsDiff(prev.toolSettings, s.toolSettings)) log(`toolSettings ${line}`);
    });
    const offUi = useUIStore.subscribe((s, prev) => {
      if (s.onlineFeaturesEnabled !== prev.onlineFeaturesEnabled) log(`online features → ${s.onlineFeaturesEnabled ? "on" : "off"}`);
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

  const rec = () => live.current;
  return (
    <div className="space-y-4" data-testid="voice-lab">
      <p className="text-xs text-text-secondary">{fx.note}</p>
      <div className="flex flex-wrap items-center gap-3">
        <MicButton />
        <span data-testid="voice-lab-capability" className="text-xs text-text-secondary">
          {capability.canListen
            ? `may listen · ${capability.processLocally ? "on this device" : "browser recognition"} · AI commands ${capability.aiCommands ? "allowed" : "refused"}`
            : `blocked · ${capability.reason} · ${voiceReasonMessage(capability.reason)}`}
        </span>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-0.5">
          <span id="voice-lab-preference" className="text-xs text-text-secondary">
            Voice preference
          </span>
          <SelectField
            aria-labelledby="voice-lab-preference"
            value={preference}
            onChange={(e) => setVoicePreference(e.target.value as Exclude<VoicePreference, "unset">)}
          >
            {preference === "unset" && <option value="unset">unset</option>}
            {PREFERENCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </SelectField>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={online} onChange={(e) => useUIStore.setState({ onlineFeaturesEnabled: e.target.checked })} />
          Online features
        </label>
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
          <Button
            variant="secondary"
            onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))}
          >
            Enter
          </Button>
        </div>
      </div>

      <p className="text-xs text-text-secondary" data-testid="voice-lab-bubble">
        Bubble: {bubbleKind}
      </p>
      <VoiceController
        compact={compact}
        recognition={Recognition}
        confirmFor={(m) => (fx.confirm && m.label === fx.confirm ? "destructive" : undefined)}
      />
    </div>
  );
}
