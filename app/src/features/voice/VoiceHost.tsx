// ===== FILE: app/src/features/voice/VoiceHost.tsx =====
// The one voice controller. Mounted once, in App.tsx (both editor layouts). It:
//   • owns the browser's speech recognizer (speech.ts),
//   • registers `toggle` in the voice store, which the mic buttons and Alt+M call,
//   • matches what was heard (matchVoiceCommand.ts — word matching, no AI),
//   • runs the command straight away — click, speak, done; no confirm step,
//   • shows the floating bubble: a live voice meter + your words as you speak,
//     then what it did.
//
// Commands go through the SAME roads as the rest of the app: palette entries
// run their own `run()` (commands.ts), undo/redo/zoom go through the palette's
// action bridge (registered by useKeyboardShortcuts), and the panels go
// through the UI store — the master-bar tab in the compact layout, the
// floating panel otherwise.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { buildPaletteCommands, usePaletteActionsStore } from "@/features/commandPalette";
import { useUIStore } from "@/stores/useUIStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { matchVoiceCommand, type VoiceAction, type VoiceMatch } from "./matchVoiceCommand";
import {
  getRecognitionCtor,
  listenOnce,
  recognitionLang,
  type RecognitionCtor,
} from "./speech";
import { useVoiceStore, type VoiceBubble } from "./voiceStore";

/** localStorage: the one-time "your audio goes to the browser's speech
 *  service" note has been shown. */
const NOTE_KEY = "image-horse-voice-online-note";

const BAR_SHAPE = [0.55, 0.8, 1, 0.8, 0.55];

function setBubble(bubble: VoiceBubble) {
  useVoiceStore.setState({ bubble });
}

function showOnlineNoteOnce() {
  try {
    if (localStorage.getItem(NOTE_KEY)) return;
    localStorage.setItem(NOTE_KEY, "1");
  } catch {
    // Storage blocked: show it every time rather than never.
  }
  toast.info("Voice uses your browser's speech service", {
    description:
      "To turn speech into text, your browser sends the audio of what you say to its maker (Google, Microsoft or Apple). Only the spoken command — your photos never leave the tab.",
    duration: 9000,
  });
}

interface Props {
  /** Test seam: the recognizer constructor. Defaults to the browser's. */
  recognition?: RecognitionCtor | null;
}

/**
 * Mounted at the composition root (App.tsx), beside the command palette —
 * AppShell gains nothing. Off on the phone surface, which has no bar to put
 * a mic in; there Alt+M finds no toggle and does nothing.
 */
export function VoiceHost({ recognition }: Props) {
  const bp = useBreakpoint();
  if (bp.mobile) return null;
  return <VoiceController compact={bp.dock} recognition={recognition} />;
}

interface ControllerProps extends Props {
  /** The compact (≤1000px) layout: "gallery" means the master-bar tab. */
  compact: boolean;
}

export function VoiceController({ compact, recognition }: ControllerProps) {
  const Ctor = useMemo(
    () => (recognition !== undefined ? recognition : getRecognitionCtor()),
    [recognition],
  );
  const reduceMotion = useReducedMotion();

  // Everything a command needs, read at RUN time through refs so the
  // registered toggle never goes stale and never re-registers per render.
  const photoCount = useGalleryStore((s) => s.photos.length);
  const onlineFeatures = useUIStore((s) => s.onlineFeaturesEnabled);
  const [prefs, applyPrefs] = usePreferences();
  const actions = usePaletteActionsStore((s) => s.actions);
  const live = useRef({ compact, photoCount, onlineFeatures, prefs, applyPrefs, actions });
  live.current = { compact, photoCount, onlineFeatures, prefs, applyPrefs, actions };

  const session = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const hideTimer = useRef<number | null>(null);
  const meter = useRef<{ stream: MediaStream; ctx: AudioContext; raf: number } | null>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);

  const stopMeter = useCallback(() => {
    const m = meter.current;
    meter.current = null;
    if (!m) return;
    cancelAnimationFrame(m.raf);
    m.stream.getTracks().forEach((t) => t.stop());
    void m.ctx.close().catch(() => {});
    bars.current.forEach((b) => b && (b.style.transform = ""));
  }, []);

  /** The live voice meter. Runs only once the recognizer reports audio, i.e.
   *  after the user allowed the mic, so this second request never prompts.
   *  If it fails, the bars just pulse — the meter is decoration. */
  const startMeter = useCallback(async () => {
    if (reduceMotion || meter.current || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!session.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += ((v - 128) / 128) ** 2;
        const level = Math.min(1, Math.sqrt(sum / data.length) * 4);
        bars.current.forEach((b, i) => {
          if (b) b.style.transform = `scaleY(${0.25 + level * BAR_SHAPE[i]! * 0.75})`;
        });
        if (meter.current) meter.current.raf = requestAnimationFrame(tick);
      };
      meter.current = { stream, ctx, raf: requestAnimationFrame(tick) };
    } catch {
      // No meter; the pulsing bars stand in.
    }
  }, [reduceMotion]);

  const hideLater = useCallback((ms: number) => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setBubble({ kind: "hidden" }), ms);
  }, []);

  /** Run a match. Returns the label shown, or null when it can't run now. */
  const run = useCallback((m: VoiceMatch): string | null => {
    const l = live.current;
    const ui = useUIStore.getState();
    const palette = buildPaletteCommands({
      photoCount: l.photoCount,
      onlineFeatures: l.onlineFeatures,
      prefs: {
        rulers: l.prefs.rulers,
        grid: l.prefs.grid,
        theme: l.prefs.theme,
        set: (patch) => l.applyPrefs({ ...l.prefs, ...patch }),
      },
      actions: l.actions,
    });
    const runPalette = (id: string) => {
      const c = palette.find((p) => p.id === id);
      if (!c || c.disabled) return false;
      c.run();
      return true;
    };
    const setPref = (patch: Partial<{ grid: boolean; rulers: boolean }>) =>
      l.applyPrefs({ ...l.prefs, ...patch });

    if (m.kind === "palette") return runPalette(m.id) ? m.label : null;

    const panel = (tab: "tools" | "gallery" | "review") => {
      if (l.compact) ui.setMasterTab(tab);
      else if (tab === "tools") ui.setShowTools(true);
      else if (tab === "gallery") ui.setShowGallery(true);
      else ui.setShowHistory(true);
      return true;
    };
    const byAction: Record<VoiceAction, () => boolean> = {
      undo: () => runPalette("action.undo"),
      redo: () => runPalette("action.redo"),
      "zoom-in": () => (l.actions?.zoomIn ? (l.actions.zoomIn(), true) : false),
      "zoom-out": () => (l.actions?.zoomOut ? (l.actions.zoomOut(), true) : false),
      "panel-tools": () => panel("tools"),
      "panel-gallery": () => panel("gallery"),
      "panel-review": () => panel("review"),
      new: () => runPalette("action.new"),
      export: () => runPalette("action.export"),
      settings: () => runPalette("settings.open"),
      "theme-dark": () => runPalette("settings.theme-dark"),
      "theme-light": () => runPalette("settings.theme-light"),
      "grid-show": () => (setPref({ grid: true }), true),
      "grid-hide": () => (setPref({ grid: false }), true),
      "rulers-show": () => (setPref({ rulers: true }), true),
      "rulers-hide": () => (setPref({ rulers: false }), true),
    };
    return byAction[m.action]() ? m.label : null;
  }, []);

  const start = useCallback(() => {
    if (!Ctor) {
      toast.info("Voice commands aren't supported in this browser", {
        description: "Try Chrome, Edge or Safari.",
      });
      return;
    }
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    showOnlineNoteOnce();
    useVoiceStore.setState({ status: "listening" });
    setBubble({ kind: "listening", interim: "" });

    let finished = false;
    session.current = listenOnce(Ctor, recognitionLang(navigator.language), {
      onAudioStart: () => void startMeter(),
      onInterim: (text) => setBubble({ kind: "listening", interim: text }),
      onFinal: (alts) => {
        finished = true;
        const heard = (alts[0] ?? "").trim();
        const palette = buildPaletteCommands({
          photoCount: live.current.photoCount,
          onlineFeatures: live.current.onlineFeatures,
          actions: live.current.actions,
        });
        const m = matchVoiceCommand(alts, palette);
        if (!m) {
          setBubble({ kind: "nomatch", heard });
          hideLater(3200);
          return;
        }
        const label = run(m);
        if (label) {
          setBubble({ kind: "done", heard, label });
          hideLater(1600);
        } else {
          setBubble({ kind: "error", message: `${m.label} isn't available right now` });
          hideLater(2600);
        }
      },
      onError: (kind) => {
        finished = true;
        if (kind === "aborted") {
          setBubble({ kind: "hidden" });
          return;
        }
        if (kind === "blocked") {
          useVoiceStore.setState({ status: "blocked" });
          setBubble({ kind: "hidden" });
          toast.error("Microphone blocked", {
            description:
              "Allow the microphone from the lock icon in the address bar, then press the mic again.",
          });
          return;
        }
        setBubble({
          kind: "error",
          message:
            kind === "no-speech"
              ? "Didn't hear anything — try again"
              : kind === "network"
                ? "Voice needs an internet connection"
                : "Voice stopped — try again",
        });
        hideLater(2600);
      },
      onEnd: () => {
        session.current = null;
        stopMeter();
        const s = useVoiceStore.getState();
        if (s.status === "listening") useVoiceStore.setState({ status: "idle" });
        // Ended with nothing at all (stopped before a word): just close.
        if (!finished && s.bubble.kind === "listening") setBubble({ kind: "hidden" });
      },
    });
  }, [Ctor, hideLater, run, startMeter, stopMeter]);

  const toggle = useCallback(() => {
    if (session.current) session.current.stop();
    else start();
  }, [start]);

  // Register, and settle the starting status.
  useEffect(() => {
    useVoiceStore.setState({ toggle, status: Ctor ? "idle" : "unsupported" });
    return () => useVoiceStore.setState({ toggle: null });
  }, [toggle, Ctor]);

  // A mic the user already blocked shows as blocked before the first click,
  // and un-blocks itself when they re-allow it from the address bar.
  // Firefox can't query "microphone" and throws; that browser is
  // "unsupported" anyway.
  useEffect(() => {
    if (!Ctor || !navigator.permissions?.query) return;
    let perm: PermissionStatus | null = null;
    const sync = () => {
      const s = useVoiceStore.getState().status;
      if (perm?.state === "denied") useVoiceStore.setState({ status: "blocked" });
      else if (s === "blocked") useVoiceStore.setState({ status: "idle" });
    };
    navigator.permissions
      .query({ name: "microphone" as PermissionName })
      .then((p) => {
        perm = p;
        sync();
        p.addEventListener("change", sync);
      })
      .catch(() => {});
    return () => perm?.removeEventListener("change", sync);
  }, [Ctor]);

  // Leaving the editor mid-sentence: drop the session and the mic.
  useEffect(
    () => () => {
      session.current?.abort();
      stopMeter();
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    },
    [stopMeter],
  );

  return <VoiceBubbleView barRef={(i, el) => (bars.current[i] = el)} reduceMotion={!!reduceMotion} />;
}

/** The floating capsule above the status bar. */
function VoiceBubbleView({
  barRef,
  reduceMotion,
}: {
  barRef: (i: number, el: HTMLSpanElement | null) => void;
  reduceMotion: boolean;
}) {
  const bubble = useVoiceStore((s) => s.bubble);
  if (bubble.kind === "hidden") return null;
  const listening = bubble.kind === "listening";
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="voice-bubble"
      className="pointer-events-none fixed left-1/2 bottom-[calc(var(--panel-bottom)+16px)] z-[var(--z-dialog)] flex max-w-[min(520px,calc(100vw-32px))] -translate-x-1/2 items-center gap-3 rounded-full border border-theme-primary/40 bg-bg-elevated px-4 py-2.5 shadow-panel"
    >
      {listening ? (
        <span aria-hidden className="flex h-5 items-center gap-[3px]">
          {BAR_SHAPE.map((h, i) => (
            <span
              key={i}
              ref={(el) => barRef(i, el)}
              className={cn(
                "block h-5 w-[3px] origin-center rounded-full bg-theme-primary transition-transform duration-75",
                !reduceMotion && "animate-pulse",
              )}
              style={{ transform: `scaleY(${0.25 + h * 0.2})` }}
            />
          ))}
        </span>
      ) : bubble.kind === "done" ? (
        <Check aria-hidden className="h-4 w-4 shrink-0 text-theme-primary" />
      ) : null}
      <span className="min-w-0 truncate text-sm">
        {bubble.kind === "listening" &&
          (bubble.interim ? (
            <span className="text-text-primary">{bubble.interim}</span>
          ) : (
            <span className="text-text-secondary">Listening… say a command</span>
          ))}
        {bubble.kind === "done" && (
          <>
            <span className="font-semibold text-text-primary">{bubble.label}</span>
            <span className="text-text-secondary"> · “{bubble.heard}”</span>
          </>
        )}
        {bubble.kind === "nomatch" && (
          <>
            <span className="text-text-primary">Didn't match a command</span>
            <span className="text-text-secondary"> · “{bubble.heard}”</span>
          </>
        )}
        {bubble.kind === "error" && <span className="text-text-primary">{bubble.message}</span>}
      </span>
    </div>
  );
}
