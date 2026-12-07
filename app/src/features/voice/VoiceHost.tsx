// ===== FILE: app/src/features/voice/VoiceHost.tsx =====
// The one voice controller. Mounted once, in App.tsx (both editor layouts). It:
//   • owns the browser's speech recognizer (speech.ts),
//   • registers `toggle` in the voice store, which the mic buttons and Alt+M call,
//   • matches what was heard (matchVoiceCommand.ts — word matching, no AI),
//   • runs the command straight away — click, speak, done; no confirm step —
//     unless the palette marks it `destructive`: then it asks "Say yes or
//     press Enter" and listens once more for the answer (ADR-115 §5),
//   • shows the floating bubble: a live voice meter + your words as you speak,
//     then what it did. When the words came out wrong (a miss, an error, or
//     the pencil while listening) the bubble holds a text field at the bottom
//     of the page: fix the words, or type a command, and press Enter. Typed
//     words go through the same matcher as spoken ones — never a guess.
//
// Commands go through the SAME roads as the rest of the app: palette entries
// run their own `run()` (commands.ts), undo/redo/zoom go through the palette's
// action bridge (registered by useKeyboardShortcuts), and the panels go
// through the UI store — the master-bar tab in the compact layout, the
// floating panel otherwise.
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { FocusEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { Check, CornerDownLeft, Pencil, X } from "lucide-react";
import { buildPaletteCommands, usePaletteActionsStore } from "@/features/commandPalette";
import { useUIStore } from "@/stores/useUIStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { FIELD_BASE_GROUP } from "@/lib/styles";
import { Button } from "@/components/ui/button";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { holdsTabClaim, subscribeTabClaim } from "@/lib/sync/leader";
import {
  matchVoiceCommand,
  normalizeTranscript,
  suggestVoiceCommands,
  voiceVocabulary,
  type VoiceAction,
  type VoiceMatch,
} from "./matchVoiceCommand";
import {
  getRecognitionCtor,
  listenForCommand,
  listenOnce,
  recognitionLang,
  type RecognitionCtor,
} from "./speech";
import { useVoiceStore, type VoiceBubble } from "./voiceStore";

/** localStorage: the one-time "your audio goes to the browser's speech
 *  service" note has been shown. */
const NOTE_KEY = "image-horse-voice-online-note";

const BAR_SHAPE = [0.55, 0.8, 1, 0.8, 0.55];

/** How long a destructive command waits for "yes" / Enter before it cancels. */
export const CONFIRM_MS = 8_000;
/** How long a miss or an error (each with its field) stays up untouched.
 *  Pointing at the bubble or focusing its field holds it open. */
const FIELD_IDLE_MS = 6_000;

/** The answers that run a destructive command. Anything else — "no", another
 *  command, silence — cancels: a wrong delete is worse than saying it twice. */
const YES = new Set(["yes", "yeah", "yep", "yup", "yes do it", "do it", "confirm", "go ahead", "sure"]);
const isYes = (alts: readonly string[]) => alts.some((a) => YES.has(normalizeTranscript(a)));

/** The newest recognizer session on this page. The bubble, the status and the
 *  meter are shared by every controller instance (a remount, a breakpoint
 *  crossing), so a session's late callbacks write them only while it is still
 *  this one: an aborted session's end must not close the next one's bubble. */
let liveSession = 0;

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
      "To turn speech into text, Chrome sends the audio of what you say to Google and Edge sends it to Microsoft. Safari can do it on your device or send it to Apple. Only the spoken command goes — your photos never leave the tab.",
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
  // Off in Settings › Security (ADR-115): no controller, so the recognizer is
  // never constructed and nothing registers the toggle (Alt+M, the mic). A
  // switch-off mid-sentence unmounts the controller, whose cleanup aborts it.
  const enabled = useVoiceStore((s) => s.enabled);
  // A parked tab (another tab took the editing claim) runs no commands: the
  // controller unmounts, which aborts a session still listening.
  const holdsClaim = useSyncExternalStore(subscribeTabClaim, holdsTabClaim, holdsTabClaim);
  if (bp.mobile || !enabled || !holdsClaim) return null;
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
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  /** A destructive command heard and waiting for its answer. `listen` is set
   *  while the first recognizer is still ending; the answer recognizer starts
   *  from that session's onEnd, never while it is still running. */
  const confirm = useRef<{
    match: VoiceMatch;
    listen: boolean;
    session: { stop: () => void; abort: () => void } | null;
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
      const label = run(c.match);
      if (label) {
        setBubble({ kind: "done", heard: "yes", label });
        hideLater(1600);
      } else {
        setBubble({ kind: "error", message: `${c.match.label} isn't available right now` });
        hideLater(2600);
      }
    },
    [hideLater, run],
  );

  /** A destructive command was heard: ask, and take Enter / Escape at once.
   *  The spoken answer is listened for once the first phrase has ended. */
  const askFirst = useCallback(
    (match: VoiceMatch, heard: string, typed: boolean) => {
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
        // Typed: nothing is listening, so nothing to hand over to; Enter or
        // Escape answers.
        listen: !typed,
        session: null,
        timer: setTimeout(() => finishConfirm(false), CONFIRM_MS),
        onKey,
      };
      setBubble({ kind: "confirm", label: match.label, heard, typed });
    },
    [finishConfirm],
  );

  /** One more phrase, for the answer. Started from the first session's onEnd. */
  const listenForAnswer = useCallback(() => {
    const c = confirm.current;
    if (!c || !Ctor) return;
    c.listen = false;
    const id = ++liveSession;
    useVoiceStore.setState({ status: "listening" });
    c.session = listenOnce(Ctor, recognitionLang(navigator.language), {
      onFinal: (alts) => finishConfirm(isYes(alts)),
      // No speech or an error: Enter / Escape still answer until the timer.
      onError: () => {},
      onEnd: () => {
        if (confirm.current === c) c.session = null;
        if (id !== liveSession) return;
        if (useVoiceStore.getState().status === "listening") useVoiceStore.setState({ status: "idle" });
      },
    });
  }, [Ctor, finishConfirm]);

  /** A finished phrase, spoken or typed: match it, then run, ask or say so.
   *  Typed words take exactly the same road (never a guess). */
  const handlePhrase = useCallback(
    (alts: string[], typed: boolean) => {
      const heard = (alts[0] ?? "").trim();
      const palette = buildPaletteCommands({
        photoCount: live.current.photoCount,
        onlineFeatures: live.current.onlineFeatures,
        actions: live.current.actions,
      });
      const m = matchVoiceCommand(alts, palette);
      if (!m) {
        // Shown, never run (docs/19 1e) — in the field, to fix and send.
        setBubble({ kind: "nomatch", heard, suggestions: suggestVoiceCommands(alts, palette) });
        // Typed: the field stays for another go until Escape or a click away.
        if (!typed) hideLater(FIELD_IDLE_MS);
        else if (hideTimer.current) window.clearTimeout(hideTimer.current);
        return;
      }
      if (m.kind === "palette" && !m.disabled && palette.find((c) => c.id === m.id)?.destructive) {
        askFirst(m, heard, typed);
        return;
      }
      const label = run(m);
      if (label) {
        setBubble({ kind: "done", heard, label });
        hideLater(1600);
      } else {
        setBubble({ kind: "error", message: `${m.label} isn't available right now` });
        hideLater(FIELD_IDLE_MS);
      }
    },
    [askFirst, hideLater, run],
  );

  /** Open (or update) the field with these words. Listening stops — without
   *  running what was heard — so the words can be fixed first. */
  const editText = useCallback((text: string, note?: string, suggestions?: string[]) => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    // The bubble first: the session's end then sees a bubble that isn't
    // "listening" and leaves it up.
    setBubble({ kind: "edit", text, note, suggestions });
    session.current?.abort();
  }, []);

  /** Enter in the field (or a suggestion clicked). */
  const submitText = useCallback(
    (text: string) => {
      const words = text.trim();
      if (!words) return;
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      handlePhrase([words], true);
    },
    [handlePhrase],
  );

  const closeBubble = useCallback(() => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    setBubble({ kind: "hidden" });
  }, []);

  /** Pointing at the bubble or focusing its field keeps it up… */
  const holdBubble = useCallback(() => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
  }, []);
  /** …and leaving lets a miss, an error or a field fade again. */
  const releaseBubble = useCallback(() => {
    const k = useVoiceStore.getState().bubble.kind;
    if (k === "nomatch" || k === "error" || k === "edit") hideLater(FIELD_IDLE_MS);
  }, [hideLater]);

  const start = useCallback(() => {
    if (!Ctor) {
      toast.info("Voice commands aren't supported in this browser", {
        description: "Try Chrome, Edge or Safari — or type the command in the field.",
      });
      editText("", "No speech recognition here — type a command");
      return;
    }
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    showOnlineNoteOnce();
    useVoiceStore.setState({ status: "listening" });
    setBubble({ kind: "listening", interim: "" });

    let finished = false;
    const id = ++liveSession;
    const mine = () => id === liveSession;
    session.current = listenForCommand(Ctor, recognitionLang(navigator.language), {
      onLevel: (level) => {
        if (mine()) showLevel(level);
      },
      // Stop as soon as a finished segment names one command (docs/19 1a).
      isComplete: (alts) =>
        matchVoiceCommand(
          alts,
          buildPaletteCommands({
            photoCount: live.current.photoCount,
            onlineFeatures: live.current.onlineFeatures,
            actions: live.current.actions,
          }),
        ) !== null,
      onInterim: (text) => {
        if (mine()) setBubble({ kind: "listening", interim: text });
      },
      onFinal: (alts) => {
        finished = true;
        if (!mine()) return;
        // Pressed the pencil (or typed) mid-phrase: the field has the words.
        if (useVoiceStore.getState().bubble.kind === "edit") return;
        handlePhrase(alts, false);
      },
      onError: (kind) => {
        finished = true;
        if (!mine()) return;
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
        // Each with the field: typing the command still works.
        setBubble({
          kind: "error",
          message:
            kind === "no-speech"
              ? "Didn't hear anything — try again, or type it"
              : kind === "no-mic"
                ? "No microphone found — check it's connected and not in use"
                : kind === "network"
                  ? navigator.onLine === false
                    ? "You're offline — voice needs an internet connection"
                    : "Couldn't reach the speech service — try again, or type it"
                  : "Voice stopped — try again, or type it",
        });
        hideLater(FIELD_IDLE_MS);
      },
      onEnd: () => {
        if (!mine()) return;
        session.current = null;
        stopMeter();
        const s = useVoiceStore.getState();
        if (s.status === "listening") useVoiceStore.setState({ status: "idle" });
        // Ended with nothing at all (stopped before a word): just close.
        if (!finished && s.bubble.kind === "listening") setBubble({ kind: "hidden" });
        // A destructive command is waiting: now listen for its answer.
        if (confirm.current?.listen) listenForAnswer();
      },
    }, {
      // The app's own words, boosted where the browser supports it (docs/19 1c).
      phrases: voiceVocabulary(
        buildPaletteCommands({
          photoCount: live.current.photoCount,
          onlineFeatures: live.current.onlineFeatures,
          actions: live.current.actions,
        }),
      ),
    });
  }, [Ctor, editText, handlePhrase, hideLater, listenForAnswer, showLevel, stopMeter]);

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
      const c = confirm.current;
      if (c) {
        confirm.current = null;
        clearTimeout(c.timer);
        window.removeEventListener("keydown", c.onKey, true);
        c.session?.abort();
      }
      session.current?.abort();
      stopMeter();
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      // No timer is left to hide what's showing: don't leave it up for good.
      setBubble({ kind: "hidden" });
    },
    [stopMeter],
  );

  return (
    <VoiceBubbleView
      barRef={(i, el) => (bars.current[i] = el)}
      reduceMotion={!!reduceMotion}
      field={{
        edit: editText,
        submit: submitText,
        close: closeBubble,
        hold: holdBubble,
        release: releaseBubble,
      }}
    />
  );
}

interface FieldActions {
  edit: (text: string, note?: string, suggestions?: string[]) => void;
  submit: (text: string) => void;
  close: () => void;
  hold: () => void;
  release: () => void;
}

/** The floating capsule above the status bar. With a field (a miss, an
 *  error, the pencil) it grows into a small card: the line, then the words in
 *  a text field with Enter to run, then any suggestions. */
function VoiceBubbleView({
  barRef,
  reduceMotion,
  field: act,
}: {
  barRef: (i: number, el: HTMLSpanElement | null) => void;
  reduceMotion: boolean;
  field: FieldActions;
}) {
  const bubble = useVoiceStore((s) => s.bubble);
  const input = useRef<HTMLInputElement>(null);
  // The field opened on purpose (the pencil, or no recognizer): type at once.
  // A miss or an error never takes focus — the shortcuts keep working.
  useEffect(() => {
    if (bubble.kind === "edit" && input.current && document.activeElement !== input.current) {
      input.current.focus();
    }
  }, [bubble.kind]);
  if (bubble.kind === "hidden") return null;
  const listening = bubble.kind === "listening";
  const hasField = bubble.kind === "nomatch" || bubble.kind === "error" || bubble.kind === "edit";
  const value = bubble.kind === "edit" ? bubble.text : bubble.kind === "nomatch" ? bubble.heard : "";
  // Why the field is up, kept as the line above it while you type.
  const note =
    bubble.kind === "edit"
      ? bubble.note
      : bubble.kind === "nomatch"
        ? "Didn't match a command"
        : bubble.kind === "error"
          ? bubble.message
          : undefined;
  const suggestions =
    bubble.kind === "nomatch" || bubble.kind === "edit" ? (bubble.suggestions ?? []) : [];
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) act.release();
  };
  return (
    <div
      data-testid="voice-bubble"
      onPointerEnter={hasField ? act.hold : undefined}
      onPointerLeave={
        hasField
          ? () => {
              // Still typing in it: stay until the field loses focus.
              if (document.activeElement !== input.current) act.release();
            }
          : undefined
      }
      onFocus={hasField ? act.hold : undefined}
      onBlur={hasField ? onBlur : undefined}
      className={cn(
        "fixed left-1/2 bottom-[calc(var(--panel-bottom)+16px)] z-[var(--z-dialog)] -translate-x-1/2 border border-theme-primary/40 bg-bg-elevated px-4 py-2 shadow-panel",
        hasField
          ? "pointer-events-auto flex w-[min(520px,calc(100vw-32px))] flex-col gap-2 rounded-lg py-3"
          : listening
            ? "pointer-events-auto flex max-w-[min(520px,calc(100vw-32px))] items-center gap-3 rounded-full"
            : "pointer-events-none flex max-w-[min(520px,calc(100vw-32px))] items-center gap-3 rounded-full",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {listening ? (
          <span aria-hidden className="flex h-5 items-center gap-0.5">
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
        <span role="status" aria-live="polite" className="min-w-0 flex-1 truncate text-sm">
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
          {hasField && (
            <span className={note ? "text-text-primary" : "text-text-secondary"}>
              {note ?? "Type a command, then press Enter"}
            </span>
          )}
          {bubble.kind === "confirm" && (
            <>
              <span className="font-semibold text-text-primary">{bubble.label}?</span>
              <span className="text-text-secondary">
                {bubble.typed ? " · Press Enter to run it, Escape to cancel" : " · Say yes or press Enter"}
              </span>
            </>
          )}
          {bubble.kind === "cancelled" && (
            <>
              <span className="text-text-primary">Cancelled</span>
              <span className="text-text-secondary"> · {bubble.label}</span>
            </>
          )}
        </span>
        {listening && (
          // Misheard? Stop here and fix the words (nothing runs until Enter).
          <Button
            type="button"
            size="tiny"
            variant="ghost"
            onClick={() => act.edit(bubble.interim)}
            aria-label="Edit the words"
            title="Stop listening and edit the words"
            className="shrink-0"
          >
            <Pencil aria-hidden className="h-3.5 w-3.5" />
          </Button>
        )}
        {hasField && (
          <Button
            type="button"
            size="tiny"
            variant="ghost"
            onClick={act.close}
            aria-label="Close"
            title="Close (Escape)"
            className="shrink-0"
          >
            <X aria-hidden className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      {hasField && (
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            act.submit(value);
          }}
        >
          <div className={cn(FIELD_BASE_GROUP, "flex min-w-0 flex-1 items-center")}>
            <input
              ref={input}
              type="text"
              value={value}
              placeholder="Type a command, e.g. zoom in"
              aria-label="Voice command words"
              data-testid="voice-field"
              onChange={(e) => act.edit(e.target.value, note, suggestions)}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                e.preventDefault();
                e.stopPropagation();
                act.close();
              }}
              spellCheck={false}
              autoComplete="off"
              enterKeyHint="go"
              className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
            />
          </div>
          <Button type="submit" disabled={!value.trim()} className="shrink-0 py-1.5">
            Run
            <CornerDownLeft aria-hidden />
          </Button>
        </form>
      )}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
          <span>Try:</span>
          {suggestions.map((s) => (
            <Button key={s} type="button" variant="secondary" onClick={() => act.submit(s)} className="px-2 py-1">
              {s}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
