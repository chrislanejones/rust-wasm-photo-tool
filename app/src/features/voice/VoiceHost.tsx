// ===== FILE: app/src/features/voice/VoiceHost.tsx =====
// The one voice controller. Mounted once, in App.tsx (both editor layouts). It:
//   • owns the browser's speech recognizer (speech.ts),
//   • registers `toggle` in the voice store, which the mic buttons and Alt+M call,
//   • asks the capability policy (voicePolicy.ts) at EVERY door: the press,
//     each recognizer start, and the moment a heard command is about to run,
//   • matches what was heard (matchVoiceCommand.ts — word matching, no AI),
//   • runs the command straight away — click, speak, done; no confirm step —
//     unless it is marked destructive or transmitting: then it asks "Say yes
//     or press Enter" and listens once more for the answer (ADR-115 §5),
//   • shows the floating bubble: a live voice meter + your words as you speak,
//     then what it did.
//
// SESSIONS AND STALE CALLBACKS. Every press gets a token. Anything that ends
// a session early (Escape, the tab going to the background, a switch in
// Settings that no longer allows it, unmount) bumps the token, and every
// recognizer callback checks its own token first. So a result that arrives
// after a cancel runs nothing, and half-heard words are never executed.
//
// Commands go through the SAME roads as the rest of the app: palette entries
// run their own `run()` (commands.ts), undo/redo/zoom go through the palette's
// action bridge (registered by useKeyboardShortcuts), typed commands through
// voiceActions.ts, and the panels through the UI store — the master-bar tab
// in the compact layout, the floating panel otherwise.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildPaletteCommands, usePaletteActionsStore } from "@/features/commandPalette";
import { navigateTo } from "@/features/routing";
import { useUIStore } from "@/stores/useUIStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { useBreakpoint } from "@/lib/useBreakpoint";
import {
  formatVoiceValue,
  matchVoiceCommand,
  normalizeTranscript,
  suggestVoiceCommands,
  voiceFeature,
  voiceVocabulary,
  type VoiceAction,
  type VoiceMatch,
} from "./matchVoiceCommand";
import {
  getRecognitionCtor,
  listenForCommand,
  listenOnce,
  recognitionLang,
  type ListenPolicy,
  type RecognitionCtor,
} from "./speech";
import { markLocalPackFailed, refreshLocalPack } from "./localPack";
import { runVoiceCommand, voiceHelpExamples } from "./voiceActions";
import { useVoiceAliasStore } from "./voiceAliases";
import { voiceReasonMessage, type VoiceCapability, type VoiceReason } from "./voicePolicy";
import { readVoiceCapability } from "./voiceRuntime";
import { useVoiceStore, type VoiceBubble } from "./voiceStore";

/** localStorage: the one-time "your audio goes to the browser's speech
 *  service" note has been shown. */
const NOTE_KEY = "image-horse-voice-online-note";

const BAR_SHAPE = [0.55, 0.8, 1, 0.8, 0.55];

/** How long a command that needs a yes waits for "yes" / Enter before it cancels. */
export const CONFIRM_MS = 8_000;

/** The answers that run a confirmed command. Anything else — "no", another
 *  command, silence — cancels: a wrong delete is worse than saying it twice. */
const YES = new Set(["yes", "yeah", "yep", "yup", "yes do it", "do it", "confirm", "go ahead", "sure"]);
const isYes = (alts: readonly string[]) => alts.some((a) => YES.has(normalizeTranscript(a)));

function setBubble(bubble: VoiceBubble) {
  useVoiceStore.setState({ bubble });
}

/** Browser recognition only: where the audio goes, said once per device
 *  (Settings says it too, at the moment of choosing). */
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

/** What a confirm compares at "yes" time: the photo and the tool the command
 *  was said about. If either moved, the yes is for something else. */
const contextNow = () => ({
  photo: useGalleryStore.getState().activePhotoId,
  tool: useToolStore.getState().activeSubTool,
});

interface Props {
  /** Test seam: the recognizer constructor. Defaults to the browser's. */
  recognition?: RecognitionCtor | null;
  /** Test and Voice Lab seam: more commands that ask first, on top of the
   *  ones the palette and the registry mark. It can only ADD a question; it
   *  cannot remove one. */
  confirmFor?: (m: VoiceMatch) => "destructive" | "transmits" | undefined;
}

/**
 * Mounted at the composition root (App.tsx), beside the command palette —
 * AppShell gains nothing. Off on the phone surface, which has no bar to put
 * a mic in; there Alt+M finds no toggle and does nothing.
 */
export function VoiceHost({ recognition }: Props) {
  const bp = useBreakpoint();
  // Off in Settings › Security (ADR-115): no controller, so the recognizer is
  // never constructed and nothing registers the toggle (Alt+M, the mic). A
  // switch-off mid-sentence unmounts the controller, whose cleanup aborts it.
  const enabled = useVoiceStore((s) => s.enabled);
  if (bp.mobile || !enabled) return null;
  return <VoiceController compact={bp.dock} recognition={recognition} />;
}

interface ControllerProps extends Props {
  /** The compact (≤1000px) layout: "gallery" means the master-bar tab. */
  compact: boolean;
}

type Session = { stop: () => void; abort: () => void };
type RunResult = { ok: true; label: string; detail?: string; help?: boolean } | { ok: false; message: string };

export function VoiceController({ compact, recognition, confirmFor }: ControllerProps) {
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
  const live = useRef({ compact, photoCount, onlineFeatures, prefs, applyPrefs, actions, confirmFor });
  live.current = { compact, photoCount, onlineFeatures, prefs, applyPrefs, actions, confirmFor };

  /** What voice may do right now (voicePolicy.ts), from the live switches. */
  const capability = useCallback((): VoiceCapability => readVoiceCapability(Ctor !== null), [Ctor]);

  /** The live session's token. Bumped by every start and every cancel; a
   *  callback whose token is not this one belongs to a dead session. */
  const token = useRef(0);
  /** Whether the live session must stay on this device. */
  const sessionLocal = useRef(false);
  const session = useRef<Session | null>(null);
  const hideTimer = useRef<number | null>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  /** A command heard and waiting for its answer. `listen` is set while the
   *  first recognizer is still ending; the answer recognizer starts from that
   *  session's onEnd, never while it is still running. */
  const confirm = useRef<{
    match: VoiceMatch;
    token: number;
    context: ReturnType<typeof contextNow>;
    listen: boolean;
    session: Session | null;
    timer: ReturnType<typeof setTimeout>;
    onKey: (e: KeyboardEvent) => void;
  } | null>(null);

  /** The level bars. ONE microphone (docs/19 1b): no capture of our own next
   *  to the recognizer's. The bars follow what the recognizer reports — sound,
   *  speech, each new word — and ease back down between them. */
  const decay = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showLevel = useCallback(
    (level: number) => {
      if (reduceMotion) return;
      bars.current.forEach((b, i) => {
        if (b) b.style.transform = `scaleY(${0.25 + level * BAR_SHAPE[i]! * 0.75})`;
      });
      if (decay.current) clearTimeout(decay.current);
      if (level > 0.3) decay.current = setTimeout(() => showLevel(level * 0.5), 160);
    },
    [reduceMotion],
  );
  const stopMeter = useCallback(() => {
    if (decay.current) clearTimeout(decay.current);
    decay.current = null;
    bars.current.forEach((b) => b && (b.style.transform = ""));
  }, []);

  const hideLater = useCallback((ms: number) => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setBubble({ kind: "hidden" }), ms);
  }, []);

  /** Voice may not listen (or a command may not run): say why, and offer
   *  Settings where a switch there is the way out. */
  const showBlocked = useCallback(
    (message: string, settings = false) => {
      setBubble(settings ? { kind: "blocked", message, action: "settings" } : { kind: "blocked", message });
      hideLater(settings ? 6000 : 3200);
    },
    [hideLater],
  );
  const showReason = useCallback(
    (reason: VoiceReason) => showBlocked(voiceReasonMessage(reason), reason !== "local-checking" && reason !== "no-recognizer"),
    [showBlocked],
  );

  /**
   * End everything that is listening or waiting, WITHOUT running anything:
   * the session, a pending confirm and its answer recognizer. Bumps the token
   * first, so whatever those recognizers still deliver is ignored.
   */
  const cancelAll = useCallback(() => {
    token.current++;
    const c = confirm.current;
    if (c) {
      confirm.current = null;
      clearTimeout(c.timer);
      window.removeEventListener("keydown", c.onKey, true);
      c.session?.abort();
    }
    const s = session.current;
    session.current = null;
    s?.abort();
    stopMeter();
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    if (useVoiceStore.getState().status === "listening") useVoiceStore.setState({ status: "idle" });
    setBubble({ kind: "hidden" });
  }, [stopMeter]);

  const paletteNow = useCallback(
    (withPrefs = false) => {
      const l = live.current;
      return buildPaletteCommands({
        photoCount: l.photoCount,
        onlineFeatures: l.onlineFeatures,
        prefs: withPrefs
          ? {
              rulers: l.prefs.rulers,
              grid: l.prefs.grid,
              theme: l.prefs.theme,
              set: (patch) => l.applyPrefs({ ...l.prefs, ...patch }),
            }
          : undefined,
        actions: l.actions,
      });
    },
    [],
  );

  /** Run a match, now, under the capability as it is NOW. */
  const run = useCallback(
    (m: VoiceMatch): RunResult => {
      const l = live.current;
      const cap = capability();
      const unavailable: RunResult = { ok: false, message: `${m.label} isn't available right now` };
      if (m.kind === "invalid") return { ok: false, message: m.message };

      if (m.kind === "command") {
        const r = runVoiceCommand(m.id, m.value, { actions: l.actions, capability: cap });
        if (!r.ok) return r;
        if (r.help) return { ok: true, label: m.label, help: true };
        const label = m.value !== undefined && !r.detail ? `${m.label} ${formatVoiceValue(m.id, m.value)}` : m.label;
        return { ok: true, label, detail: r.detail };
      }

      const ui = useUIStore.getState();
      const palette = paletteNow(true);
      const runPalette = (id: string): RunResult => {
        const c = palette.find((p) => p.id === id);
        if (!c) return unavailable;
        // An AI tool: refused while AI commands are not allowed, whichever
        // recognizer heard it. Checked before `disabled`, to say the real why.
        if (c.ai && !cap.aiCommands) return { ok: false, message: "AI tools are off: they need Online features on" };
        if (c.disabled) return unavailable;
        c.run();
        return { ok: true, label: m.label };
      };
      const did = (ok: boolean): RunResult => (ok ? { ok: true, label: m.label } : unavailable);
      const setPref = (patch: Partial<{ grid: boolean; rulers: boolean }>) => l.applyPrefs({ ...l.prefs, ...patch });

      if (m.kind === "palette") return runPalette(m.id);

      const panel = (tab: "tools" | "gallery" | "review") => {
        if (l.compact) ui.setMasterTab(tab);
        else if (tab === "tools") ui.setShowTools(true);
        else if (tab === "gallery") ui.setShowGallery(true);
        else ui.setShowHistory(true);
        return true;
      };
      const byAction: Record<VoiceAction, () => RunResult> = {
        undo: () => runPalette("action.undo"),
        redo: () => runPalette("action.redo"),
        "zoom-in": () => did(l.actions?.zoomIn ? (l.actions.zoomIn(), true) : false),
        "zoom-out": () => did(l.actions?.zoomOut ? (l.actions.zoomOut(), true) : false),
        "panel-tools": () => did(panel("tools")),
        "panel-gallery": () => did(panel("gallery")),
        "panel-review": () => did(panel("review")),
        new: () => runPalette("action.new"),
        export: () => runPalette("action.export"),
        settings: () => runPalette("settings.open"),
        "theme-dark": () => runPalette("settings.theme-dark"),
        "theme-light": () => runPalette("settings.theme-light"),
        "grid-show": () => did((setPref({ grid: true }), true)),
        "grid-hide": () => did((setPref({ grid: false }), true)),
        "rulers-show": () => did((setPref({ rulers: true }), true)),
        "rulers-hide": () => did((setPref({ rulers: false }), true)),
      };
      return byAction[m.action]();
    },
    [capability, paletteNow],
  );

  /** Run it and say what happened. */
  const execute = useCallback(
    (m: VoiceMatch, heard: string) => {
      const r = run(m);
      if (!r.ok) {
        showBlocked(r.message);
      } else if (r.help) {
        setBubble({ kind: "help", examples: voiceHelpExamples(useVoiceAliasStore.getState().aliases) });
        hideLater(9000);
      } else {
        setBubble({ kind: "done", heard, label: r.label, detail: r.detail });
        hideLater(r.detail ? 2400 : 1600);
      }
    },
    [hideLater, run, showBlocked],
  );

  /** End a pending confirm: run it on yes, otherwise say it was cancelled. */
  const finishConfirm = useCallback(
    (yes: boolean) => {
      const c = confirm.current;
      if (!c) return;
      confirm.current = null;
      clearTimeout(c.timer);
      window.removeEventListener("keydown", c.onKey, true);
      c.session?.abort();
      if (useVoiceStore.getState().status === "listening") useVoiceStore.setState({ status: "idle" });
      if (!yes) {
        setBubble({ kind: "cancelled", label: c.match.label });
        hideLater(1600);
        return;
      }
      // The yes is for the photo and tool the command was said about. If
      // either moved while the question was up, it is a yes to something else.
      const now = contextNow();
      if (now.photo !== c.context.photo || now.tool !== c.context.tool) {
        showBlocked(`${c.match.label} cancelled: the photo or tool changed`);
        return;
      }
      execute(c.match, "yes");
    },
    [execute, hideLater, showBlocked],
  );

  /** A command that needs a yes was heard: ask, and take Enter / Escape at
   *  once. The spoken answer is listened for once the first phrase has ended. */
  const askFirst = useCallback(
    (match: VoiceMatch, heard: string, effect: string | undefined, owner: number) => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== "Enter" && e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        finishConfirm(e.key === "Enter");
      };
      // Capture phase: the answer must not also reach a dialog or the canvas.
      window.addEventListener("keydown", onKey, true);
      confirm.current = {
        match,
        token: owner,
        context: contextNow(),
        listen: true,
        session: null,
        timer: setTimeout(() => finishConfirm(false), CONFIRM_MS),
        onKey,
      };
      setBubble({ kind: "confirm", label: match.label, heard, effect });
    },
    [finishConfirm],
  );

  /** What every recognizer start in session `owner` must obey: still the live
   *  session, voice still allowed, and still the same kind of recognizer. */
  const policyFor = useCallback(
    (owner: number, local: boolean): ListenPolicy => ({
      processLocally: local,
      mayStart: () => {
        const cap = capability();
        return owner === token.current && cap.canListen && cap.processLocally === local;
      },
    }),
    [capability],
  );

  /** One more phrase, for the answer. Started from the first session's onEnd. */
  const listenForAnswer = useCallback(() => {
    const c = confirm.current;
    if (!c || !Ctor) return;
    c.listen = false;
    const mine = () => confirm.current === c && c.token === token.current;
    useVoiceStore.setState({ status: "listening" });
    c.session = listenOnce(
      Ctor,
      recognitionLang(navigator.language),
      {
        onFinal: (alts) => {
          if (mine()) finishConfirm(isYes(alts));
        },
        // No speech or an error: Enter / Escape still answer until the timer.
        onError: () => {},
        onEnd: () => {
          if (confirm.current === c) c.session = null;
          if (useVoiceStore.getState().status === "listening") useVoiceStore.setState({ status: "idle" });
        },
      },
      policyFor(c.token, sessionLocal.current),
    );
  }, [Ctor, finishConfirm, policyFor]);

  const start = useCallback(() => {
    if (!Ctor) {
      toast.info("Voice commands aren't supported in this browser", {
        description: "Try Chrome, Edge or Safari.",
      });
      return;
    }
    // The first door: may voice listen at all, right now?
    const cap = capability();
    if (!cap.canListen) {
      // Never chosen: nothing to explain in a bubble, the choice is in Settings.
      if (cap.reason === "not-chosen") navigateTo({ kind: "settings", tab: "security" });
      // On-device was chosen but the answer is not in yet: ask now.
      if (cap.reason === "local-checking") void refreshLocalPack(Ctor);
      showReason(cap.reason);
      return;
    }
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    if (!cap.processLocally) showOnlineNoteOnce();

    const owner = ++token.current;
    const alive = () => owner === token.current;
    const local = cap.processLocally;
    sessionLocal.current = local;
    useVoiceStore.setState({ status: "listening" });
    setBubble({ kind: "listening", interim: "", mode: local ? "local" : "browser" });
    const aliases = () => useVoiceAliasStore.getState().aliases;

    let finished = false;
    const s = listenForCommand(Ctor, recognitionLang(navigator.language), {
      onLevel: (n) => {
        if (alive()) showLevel(n);
      },
      // Stop as soon as a finished segment names one command (docs/19 1a).
      isComplete: (alts) => {
        const m = matchVoiceCommand(alts, paletteNow(), aliases());
        return m !== null && m.kind !== "invalid";
      },
      onInterim: (text) => {
        if (alive()) setBubble({ kind: "listening", interim: text, mode: local ? "local" : "browser" });
      },
      onFinishing: (heard) => {
        if (alive() && heard) setBubble({ kind: "processing", heard });
      },
      onFinal: (alts) => {
        // A dead session's words run nothing.
        if (!alive()) return;
        finished = true;
        const heard = (alts[0] ?? "").trim();
        // The last door: the switches may have moved while you were speaking.
        const now = capability();
        if (!now.canListen || now.processLocally !== local) {
          showReason(now.canListen ? "voice-off" : now.reason);
          return;
        }
        const palette = paletteNow();
        const m = matchVoiceCommand(alts, palette, aliases());
        if (!m) {
          // Shown, never run (docs/19 1e).
          setBubble({ kind: "nomatch", heard, suggestions: suggestVoiceCommands(alts, palette) });
          hideLater(4200);
          return;
        }
        const destructive = m.kind === "palette" && !m.disabled && palette.find((c) => c.id === m.id)?.destructive;
        const marked =
          (m.kind === "command" ? voiceFeature(m.id)?.voice?.confirm : undefined) ?? live.current.confirmFor?.(m);
        if (m.kind !== "invalid" && (destructive || marked)) {
          const effect =
            marked === "transmits" ? "This sends something off this device" : "This can't be undone the normal way";
          askFirst(m, heard, effect, owner);
          return;
        }
        execute(m, heard);
      },
      onError: (kind) => {
        if (!alive()) return;
        finished = true;
        if (kind === "aborted") {
          setBubble({ kind: "hidden" });
          return;
        }
        if (kind === "policy") {
          showReason(capability().reason === "ok" ? "voice-off" : capability().reason);
          return;
        }
        if (kind === "local-unavailable") {
          // On-device was required and the browser could not do it. Say so,
          // and stop: nothing here tries a remote recognizer instead.
          markLocalPackFailed();
          showReason("local-failed");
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
                ? local
                  ? "On-device speech stopped — try again"
                  : "Voice needs an internet connection"
                : "Voice stopped — try again",
        });
        hideLater(2600);
      },
      onEnd: () => {
        if (!alive()) return;
        session.current = null;
        stopMeter();
        const v = useVoiceStore.getState();
        if (v.status === "listening") useVoiceStore.setState({ status: "idle" });
        // Ended with nothing at all (stopped before a word): just close.
        if (!finished && (v.bubble.kind === "listening" || v.bubble.kind === "processing")) {
          setBubble({ kind: "hidden" });
        }
        // A command is waiting for its yes: now listen for the answer.
        if (confirm.current?.listen) listenForAnswer();
      },
    }, {
      // The app's own words, boosted where the browser supports it (docs/19 1c).
      phrases: voiceVocabulary(paletteNow()),
      policy: policyFor(owner, local),
    });
    // The session may already be over (the policy refused the very first
    // start): keep the handle only while it is still this session's.
    if (alive() && useVoiceStore.getState().status === "listening") session.current = s;
  }, [Ctor, askFirst, capability, execute, hideLater, listenForAnswer, paletteNow, policyFor, showLevel, showReason, stopMeter]);

  const toggle = useCallback(() => {
    // The mic (or Alt+M) during a confirm is not a yes.
    if (confirm.current) finishConfirm(false);
    else if (session.current) session.current.stop();
    else start();
  }, [finishConfirm, start]);

  // Register, and settle the starting status.
  useEffect(() => {
    useVoiceStore.setState({ toggle, status: Ctor ? "idle" : "unsupported" });
    return () => useVoiceStore.setState({ toggle: null });
  }, [toggle, Ctor]);

  // On-device mode: ask the browser where its language pack stands. A
  // question about the browser; no recognizer, no microphone, no audio.
  const preference = useVoiceStore((s) => s.preference);
  useEffect(() => {
    if (preference === "local") void refreshLocalPack(Ctor);
  }, [preference, Ctor]);

  // A switch moved (Settings, the New dialog, a voice command, another
  // surface). If what is running is no longer allowed, end it without running
  // anything; a pending confirm is dropped either way it changed.
  useEffect(() => {
    const check = () => {
      if (!session.current && !confirm.current) return;
      const cap = readVoiceCapability(Ctor !== null);
      if (cap.canListen && cap.processLocally === sessionLocal.current) return;
      cancelAll();
      showReason(cap.canListen ? "voice-off" : cap.reason);
    };
    const offVoice = useVoiceStore.subscribe((s, prev) => {
      if (s.preference !== prev.preference || s.localPack !== prev.localPack) check();
    });
    const offUi = useUIStore.subscribe((s, prev) => {
      if (s.onlineFeaturesEnabled !== prev.onlineFeaturesEnabled) check();
    });
    return () => {
      offVoice();
      offUi();
    };
  }, [Ctor, cancelAll, showReason]);

  // Escape while listening, and the tab going to the background: cancel.
  // Nothing half-heard runs. (A pending confirm takes Escape itself, above.)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (session.current && !confirm.current) {
        // This Escape was for voice: it must not also close a dialog.
        e.preventDefault();
        e.stopPropagation();
        cancelAll();
        return;
      }
      const kind = useVoiceStore.getState().bubble.kind;
      if (kind === "help" || kind === "blocked") setBubble({ kind: "hidden" });
    };
    const onHidden = () => {
      if (document.visibilityState === "hidden" && (session.current || confirm.current)) cancelAll();
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [cancelAll]);

  // A mic the user already blocked shows as blocked before the first click,
  // and un-blocks itself when they re-allow it from the address bar.
  // Firefox can't query "microphone" and throws; that browser is
  // "unsupported" anyway. Only once voice may listen: a device that has
  // voice off, or has not chosen, is not asked about its microphone.
  const mayListen = preference === "local" || preference === "browser";
  useEffect(() => {
    if (!Ctor || !mayListen || !navigator.permissions?.query) return;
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
  }, [Ctor, mayListen]);

  // Leaving the editor mid-sentence: drop the session and the mic.
  useEffect(() => () => cancelAll(), [cancelAll]);

  return <VoiceBubbleView barRef={(i, el) => (bars.current[i] = el)} reduceMotion={!!reduceMotion} />;
}

/** What a screen reader hears. One line per STATE, not per word: the live
 *  words change many times a second and are not announced. */
function announcement(b: VoiceBubble): string {
  switch (b.kind) {
    case "listening":
      return b.mode === "local" ? "Listening, on this device" : "Listening";
    case "done":
      return b.detail ? `${b.label}, ${b.detail}` : b.label;
    case "nomatch":
      return b.suggestions?.length
        ? `Didn't match a command. Try: ${b.suggestions.join(", ")}`
        : "Didn't match a command";
    case "blocked":
    case "error":
      return b.message;
    case "help":
      return `You can say: ${b.examples.join(", ")}`;
    case "confirm":
      return `${b.label}? ${b.effect ? `${b.effect}. ` : ""}Say yes or press Enter`;
    case "cancelled":
      return `Cancelled ${b.label}`;
    default:
      return "";
  }
}

/** The floating capsule above the status bar. One compact surface: it never
 *  takes focus and, but for the one Settings button, never takes a click. */
function VoiceBubbleView({
  barRef,
  reduceMotion,
}: {
  barRef: (i: number, el: HTMLSpanElement | null) => void;
  reduceMotion: boolean;
}) {
  const bubble = useVoiceStore((s) => s.bubble);
  const listening = bubble.kind === "listening";
  return (
    <>
      {/* Always mounted, so a change of state is announced. */}
      <span role="status" aria-live="polite" className="sr-only" data-testid="voice-live">
        {announcement(bubble)}
      </span>
      {bubble.kind !== "hidden" && (
        <div
          aria-hidden
          data-testid="voice-bubble"
          data-kind={bubble.kind}
          className="pointer-events-none fixed left-1/2 bottom-[calc(var(--panel-bottom)+16px)] z-[var(--z-dialog)] flex max-w-[min(520px,calc(100vw-32px))] -translate-x-1/2 items-center gap-3 rounded-full bg-bg-elevated px-4 py-2.5 shadow-panel"
        >
          {listening ? (
            <span className="flex h-5 items-center gap-[3px]">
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
            <Check className="h-4 w-4 shrink-0 text-theme-primary" />
          ) : null}
          <span className="min-w-0 truncate text-sm">
            {bubble.kind === "listening" && (
              <>
                {bubble.interim ? (
                  <span className="text-text-primary">{bubble.interim}</span>
                ) : (
                  <span className="text-text-secondary">Listening… say a command</span>
                )}
                <span className="text-text-secondary" data-testid="voice-mode">
                  {" · "}
                  {bubble.mode === "local" ? "On this device" : "Browser recognition"}
                </span>
              </>
            )}
            {bubble.kind === "processing" && (
              <>
                <span className="text-text-secondary">Working it out</span>
                <span className="text-text-primary"> · “{bubble.heard}”</span>
              </>
            )}
            {bubble.kind === "done" && (
              <>
                <span className="font-semibold text-text-primary">{bubble.label}</span>
                {bubble.detail && <span className="text-text-primary"> · {bubble.detail}</span>}
                <span className="text-text-secondary"> · “{bubble.heard}”</span>
              </>
            )}
            {bubble.kind === "nomatch" && (
              <>
                <span className="text-text-primary">Didn't match a command</span>
                <span className="text-text-secondary"> · “{bubble.heard}”</span>
                {bubble.suggestions?.length ? (
                  <span className="text-text-secondary"> · Try: {bubble.suggestions.join(" · ")}</span>
                ) : null}
              </>
            )}
            {(bubble.kind === "error" || bubble.kind === "blocked") && (
              <span className="text-text-primary">{bubble.message}</span>
            )}
            {bubble.kind === "help" && (
              <>
                <span className="font-semibold text-text-primary">Try</span>
                <span className="text-text-secondary"> · {bubble.examples.join(" · ")}</span>
              </>
            )}
            {bubble.kind === "confirm" && (
              <>
                <span className="font-semibold text-text-primary">{bubble.label}?</span>
                {bubble.effect && <span className="text-text-primary"> · {bubble.effect}</span>}
                <span className="text-text-secondary"> · Say yes or press Enter</span>
              </>
            )}
            {bubble.kind === "cancelled" && (
              <>
                <span className="text-text-primary">Cancelled</span>
                <span className="text-text-secondary"> · {bubble.label}</span>
              </>
            )}
          </span>
          {bubble.kind === "blocked" && bubble.action === "settings" && (
            <Button
              variant="ghost"
              // The one thing in the bubble that takes a click. Not focused
              // for you: the bubble never moves focus.
              tabIndex={-1}
              className="pointer-events-auto shrink-0 rounded-full px-2 py-0.5 text-theme-primary"
              onClick={() => {
                setBubble({ kind: "hidden" });
                navigateTo({ kind: "settings", tab: "security" });
              }}
            >
              Settings
            </Button>
          )}
        </div>
      )}
    </>
  );
}
