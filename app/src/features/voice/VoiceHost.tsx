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
//     words go through the same matcher as spoken ones — never a guess,
//   • phase 2 (docs/19): "again" re-runs the last command unless it was
//     destructive, a press held past HOLD_MS listens until release, numbers
//     ("brush size 20") go through the owning panel's own road, and "what can
//     I say" opens the help sheet,
//   • phase 3: with "This device only" on (Settings), recognizes on the
//     device, so the audio never leaves it, and never falls back to the
//     browser's service.
//
// Commands go through the SAME roads as the rest of the app: palette entries
// run their own `run()` (commands.ts), undo/redo/zoom go through the palette's
// action bridge (registered by useKeyboardShortcuts), and the panels go
// through the UI store — the master-bar tab in the compact layout, the
// floating panel otherwise.
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { activeLocale, inEnglish, spokenWords, t, useT } from "@/lib/i18n";
import { buildPaletteCommands, usePaletteActionsStore } from "@/features/commandPalette";
import { useUIStore } from "@/stores/useUIStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { usePreferences } from "@/lib/preferences";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { ownsEnter, ownsEscape } from "@/lib/ownsKeys";
import { holdsTabClaim, subscribeTabClaim } from "@/lib/sync/leader";
import {
  editsIn,
  matchVoiceCommand,
  normalizeTranscript,
  resolveVoicePhrase,
  type SpokenLanguage,
  voiceVocabulary,
  type VoiceAction,
  type VoiceMatch,
} from "./matchVoiceCommand";
import { recordVoiceEvent, recordVoicePhrase } from "./voiceDiagnostics";
import { asksFirst, deletes } from "@/lib/canvasCommands";
import { spokenLanguage } from "./voiceSpoken";
import { isVoiceEditAction, runCanvas, runColor, runExport, runEditAction, runNumber, type RunResult, type VoiceEditAction } from "./voiceRun";
import { VoiceHelpSheet } from "./VoiceHelpSheet";
import { focusVoiceButton } from "./MicButton";
import { BAR_SHAPE, VoiceBubbleView, voiceErrorMessage } from "./VoiceBubble";
import {
  getRecognitionCtor,
  installOnDevice,
  listenForCommand,
  onDeviceAvailability,
  listenOnce,
  recognitionLang,
  type CommandListenHandle,
  type RecognitionCtor,
} from "./speech";
import { recordHeard, setVoiceLocalOnly, useVoiceStore, voiceIsOnDevice, type VoiceBubble } from "./voiceStore";

/** localStorage: the one-time "your audio goes to the browser's speech
 *  service" note has been shown. */
const NOTE_KEY = "image-horse-voice-online-note";


/** How long a destructive command waits for "yes" / Enter before it cancels. */
export const CONFIRM_MS = 8_000;
/** How long a miss or an error (each with its field) stays up untouched.
 *  Pointing at the bubble or focusing its field holds it open. */
const FIELD_IDLE_MS = 6_000;

/** A press held longer than this is hold to talk (docs/19 2b): listening
 *  lasts until the release. Shorter is a tap: patient listening, as before. */
export const HOLD_MS = 300;

/** The answers that run a destructive command. Anything else — "no", another
 *  command, silence — cancels: a wrong delete is worse than saying it twice. */
const YES = new Set(["yes", "yeah", "yep", "yup", "yes do it", "do it", "confirm", "go ahead", "sure"]);
/** A "no" in any of the guesses cancels, whatever the others say. */
const NO = /^(?:no|nope|nah|never|cancel|stop|wait|do not|don ?'?t)\b/;
const isYes = (alts: readonly string[], spoken: SpokenLanguage | null) =>
  !alts.some((a) => NO.test(normalizeTranscript(a)) || spoken?.refuses(a)) &&
  alts.some((a) => YES.has(normalizeTranscript(a)) || spoken?.isYes(a));

/** The newest recognizer session on this page. The bubble, the status and the
 *  meter are shared by every controller instance (a remount, a breakpoint
 *  crossing), so a session's late callbacks write them only while it is still
 *  this one: an aborted session's end must not close the next one's bubble. */
let liveSession = 0;

/** The palette with its English names, whatever the interface says: the
 *  matcher works in English. */
const englishCommands: typeof buildPaletteCommands = (ctx) => inEnglish(() => buildPaletteCommands(ctx));

type PaletteContext = Pick<Parameters<typeof buildPaletteCommands>[0], "photoCount" | "onlineFeatures" | "actions">;
/** What a phrase is matched against: the palette, and the interface's
 *  language beside English (ADR-126), or null in English. */
function heardIn({ photoCount, onlineFeatures, actions }: PaletteContext) {
  const ctx = { photoCount, onlineFeatures, actions };
  const s = spokenWords();
  return { palette: englishCommands(ctx), spoken: s && spokenLanguage(s.source, s.words, buildPaletteCommands(ctx)) };
}

/** What to listen for, read at the press: the language can change any time. */
const speechLang = () => recognitionLang(activeLocale(), [navigator.language, ...(navigator.languages ?? [])]);

function setBubble(bubble: VoiceBubble) {
  useVoiceStore.setState({ bubble });
}

/** At most this many: every tool's name fits, in every language. */
const MAX_BOOSTED = 200;
const boosted = ({ palette, spoken }: ReturnType<typeof heardIn>) =>
  spoken ? spoken.vocabulary(MAX_BOOSTED) : voiceVocabulary(palette, MAX_BOOSTED);

/** "This device only" is on, and the recognizer couldn't work on the device
 *  (the pack is missing, or the language isn't offered there). Say so, and
 *  offer to set it up again: the toast's button is the click it needs. */
function explainLocalOnly() {
  setBubble({ kind: "error", message: t("voice.error.deviceOnly") });
  const enable = useVoiceStore.getState().enableOnDevice;
  toast.info(t("toast.voice.notReady"), {
    description:
      t("toast.voice.notReady.body"),
    action: enable ? { label: t("toast.voice.notReady.setUp"), onClick: () => void enable() } : undefined,
  });
}

/** localStorage: the first-use tip ("Try 'zoom in'…") has been shown, or
 *  dismissed. Once per browser. */
export const TIP_KEY = "image-horse-voice-tip-seen";

function tipSeen(): boolean {
  try {
    return localStorage.getItem(TIP_KEY) !== null;
  } catch {
    return true; // storage blocked: never nag
  }
}

function markTipSeen() {
  try {
    localStorage.setItem(TIP_KEY, "1");
  } catch {
    // Storage blocked: it was shown once this tab, which is enough.
  }
}

type ListeningBubble = Extract<VoiceBubble, { kind: "listening" }>;
const listeningBubble = (): ListeningBubble | null => {
  const b = useVoiceStore.getState().bubble;
  return b.kind === "listening" ? b : null;
};
/** Change the listening bubble, keeping the rest (the tip stays up while the
 *  words arrive). Nothing if it is no longer listening. */
function patchListening(patch: Partial<Omit<ListeningBubble, "kind">>) {
  const b = listeningBubble();
  if (b) setBubble({ ...b, ...patch });
}

function showOnlineNoteOnce() {
  try {
    if (localStorage.getItem(NOTE_KEY)) return;
    localStorage.setItem(NOTE_KEY, "1");
  } catch {
    // Storage blocked: show it every time rather than never.
  }
  toast.info(t("toast.voice.onlineNote"), {
    description:
      t("toast.voice.onlineNote.body"),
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

  const session = useRef<CommandListenHandle | null>(null);
  /** The microphone permission reads "granted" (Permissions API): only then
   *  does a silent recognizer count as dead after START_TIMEOUT_MS. */
  const micGranted = useRef(false);
  /** The running (or last) session recognizes on the device; its "yes"
   *  for a destructive command is heard the same way. */
  const onDeviceSession = useRef(false);
  /** The press that is down (Alt+M, the Voice button), for hold to talk. */
  const pressing = useRef<{ timer: ReturnType<typeof setTimeout> | null; held: boolean } | null>(null);
  /** The session a press is holding open: the release ends it, and ending
   *  with nothing heard says so. */
  const heldSession = useRef(0);
  /** The interface's language changed under a running session: it is being
   *  dropped, and its end starts the next one. `held`: a press holds it open. */
  const relisten = useRef<{ held: boolean } | null>(null);
  const restart = useRef<() => number | null>(() => null);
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

  /** Run a match: the label shown, or why it can't run now. */
  const run = useCallback((m: VoiceMatch): RunResult | Promise<RunResult> => {
    const l = live.current;
    // Values and edits (voiceRun.ts): each through its owner's road.
    if (m.kind === "number") return runNumber(m, l);
    if (m.kind === "color") return runColor(m);
    if (m.kind === "canvas") return runCanvas(m, l);
    if (m.kind === "export") return runExport(m, l);
    const ui = useUIStore.getState();
    const palette = englishCommands({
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

    const unavailable = { error: t("voice.unavailable", { label: m.label }) };
    if (m.kind === "palette") return runPalette(m.id) ? { label: m.label } : unavailable;
    const action = m.action;
    if (isVoiceEditAction(action)) return runEditAction(action, l);

    const panel = (tab: "tools" | "gallery" | "review") => {
      if (l.compact) ui.setMasterTab(tab);
      else if (tab === "tools") ui.setShowTools(true);
      else if (tab === "gallery") ui.setShowGallery(true);
      else ui.setShowHistory(true);
      return true;
    };
    const byAction: Record<Exclude<VoiceAction, VoiceEditAction>, () => boolean> = {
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
      help: () => (useVoiceStore.setState({ helpOpen: true }), true),
      // Handled by the caller (`repeatLast`), which knows what ran last.
      again: () => false,
    };
    return byAction[action]() ? { label: m.label } : unavailable;
  }, []);

  /** The last voice command that ran, for "again" (2a). A destructive one is
   *  kept only so "again" can say it won't. */
  const lastRun = useRef<{ match: VoiceMatch; destructive: boolean } | null>(null);

  /** Show what running came to, and remember a command that ran. */
  const showResult = useCallback(
    (m: VoiceMatch, heard: string, result: RunResult | Promise<RunResult>, destructive = false) => {
      // A canvas edit answers once the engine has: the bubble says what
      // happened, never what was only asked for. A press or an Esc meanwhile
      // owns the bubble, and the edit is still remembered for "again".
      if (result instanceof Promise) {
        const id = liveSession;
        void result.then((r) => {
          if (id === liveSession) showResultRef.current(m, heard, r, destructive);
          else if ("label" in r) lastRun.current = { match: m, destructive };
        });
        return;
      }
      const r = result;
      recordHeard(heard, "label" in r ? r.label : r.error);
      recordVoiceEvent(liveSession, "label" in r ? "ran" : "not-run", "label" in r ? r.label : r.error);
      if ("label" in r) {
        if (!(m.kind === "action" && m.action === "help")) lastRun.current = { match: m, destructive };
        setBubble({ kind: "done", heard, label: r.label });
        hideLater(1600);
      } else {
        setBubble({ kind: "error", message: r.error });
        hideLater(FIELD_IDLE_MS);
      }
    },
    [hideLater],
  );

  const showResultRef = useRef(showResult);
  useEffect(() => {
    showResultRef.current = showResult;
  });

  /** "Again": the last command once more, never a destructive one. */
  const repeatLast = useCallback(
    (heard: string) => {
      const last = lastRun.current;
      if (!last) {
        const message = t("voice.repeat.nothing");
        recordHeard(heard, message);
        setBubble({ kind: "error", message });
        hideLater(2600);
        return;
      }
      if (last.destructive) {
        const message = t("voice.repeat.never", { label: last.match.label });
        recordHeard(heard, message);
        setBubble({ kind: "error", message });
        hideLater(2600);
        return;
      }
      showResult(last.match, heard, run(last.match));
    },
    [hideLater, run, showResult],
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
      showResult(c.match, t("voice.yes"), run(c.match), true);
    },
    [hideLater, run, showResult],
  );

  /** A destructive command was heard: ask, and take Enter / Escape at once.
   *  The spoken answer is listened for once the first phrase has ended. */
  const askFirst = useCallback(
    (match: VoiceMatch, heard: string, typed: boolean) => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      // Enter is the yes. Escape is the tool's own close (closeVoice), which
      // is a no in this state too.
      const onKey = (e: KeyboardEvent) => {
        // On a Review control Enter is that control's press, never this yes.
        if (e.key !== "Enter" || ownsEnter(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        finishConfirm(true);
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
      recordHeard(heard, t("voice.log.asked", { label: match.label }));
      setBubble({ kind: "confirm", label: match.label, heard, typed });
    },
    [finishConfirm],
  );

  // A confirm was asked about the photo on screen (Day 2): opening another
  // photo before the answer is a no, as Esc is. Leaving the editor, losing
  // the tab's claim or switching voice off unmount this controller, whose
  // cleanup drops a confirm the same way.
  useEffect(
    () =>
      useGalleryStore.subscribe((s, prev) => {
        if (s.activePhotoId !== prev.activePhotoId && confirm.current) finishConfirm(false);
      }),
    [finishConfirm],
  );

  /** One more phrase, for the answer. Started from the first session's onEnd. */
  const listenForAnswer = useCallback(() => {
    const c = confirm.current;
    if (!c || !Ctor) return;
    c.listen = false;
    const id = ++liveSession;
    useVoiceStore.setState({ status: "listening" });
    c.session = listenOnce(Ctor, speechLang(), {
      onFinal: (alts) => finishConfirm(isYes(alts, heardIn(live.current).spoken)),
      // No speech or an error: Enter / Escape still answer until the timer.
      onError: () => {},
      onEnd: () => {
        if (confirm.current === c) c.session = null;
        if (id !== liveSession) return;
        if (useVoiceStore.getState().status === "listening") useVoiceStore.setState({ status: "idle" });
      },
    }, { processLocally: onDeviceSession.current });
  }, [Ctor, finishConfirm]);

  /** A finished phrase, spoken or typed: match it, then run, ask or say so.
   *  Typed words take exactly the same road (never a guess). `unconfirmed`:
   *  the recognizer never finalized some of the words (Day 1). */
  const handlePhrase = useCallback(
    (alts: string[], typed: boolean, unconfirmed = false) => {
      const heard = (alts[0] ?? "").trim();
      const { palette, spoken } = heardIn(live.current);
      const r = resolveVoicePhrase(alts, palette, spoken);
      recordVoiceEvent(liveSession, typed ? "typed" : "heard", heard, true);
      recordVoiceEvent(liveSession, `resolve-${r.kind}`, r.kind === "match" ? r.match.label : undefined);
      recordVoicePhrase({ language: activeLocale(), guesses: alts, result: r.kind === "match" ? r.match.label : r.kind });
      // A number on words the recognizer never confirmed ("opacity fifty"
      // with "…five" still coming) is offered, not run: Enter or the chip.
      const unsure = r.kind === "match" && unconfirmed && !typed && (r.match.kind === "number" || r.match.kind === "color" || ((r.match.kind === "canvas" || r.match.kind === "export") && /\d/.test(r.match.label)));
      if (r.kind !== "match" || unsure) {
        // Shown, never run (docs/19 1e) — in the field, to fix and send.
        const [result, note, suggestions] =
          r.kind === "negated"
            ? [t("voice.log.negated"), t("voice.miss.negated"), []]
            : r.kind === "choose"
              ? [t("voice.log.two"), r.note ?? t("voice.miss.two"), r.options]
              : r.kind === "none"
                ? [t("voice.log.none"), undefined, r.suggestions]
                : [t("voice.log.number"), t("voice.miss.number"), [r.match.label]];
        recordHeard(heard, result);
        setBubble({ kind: "nomatch", heard, note, suggestions });
        // Typed: the field stays for another go until Escape or a click away.
        if (!typed) hideLater(FIELD_IDLE_MS);
        else if (hideTimer.current) window.clearTimeout(hideTimer.current);
        return;
      }
      const m = r.match;
      const edits = editsIn(m);
      const asks = edits.length
        ? edits.some((s) => asksFirst(s.command))
        : m.kind === "palette" && !m.disabled && palette.find((c) => c.id === m.id)?.destructive;
      if (asks) {
        askFirst(m, heard, typed);
        return;
      }
      if (m.kind === "action" && m.action === "again") {
        repeatLast(heard);
        return;
      }
      showResult(m, heard, run(m), edits.some((s) => deletes(s.command)));
    },
    [askFirst, hideLater, repeatLast, run, showResult],
  );

  /** Open (or update) the field with these words. Listening stops — without
   *  running what was heard — so the words can be fixed first. */
  const editText = useCallback((text: string, note?: string, suggestions?: string[]) => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    // The bubble first: the session's end then sees a bubble that isn't
    // "listening" and leaves it up.
    setBubble({ kind: "edit", text, note, suggestions });
    relisten.current = null;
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

  /** Esc and the ✕, in every state (Chris, 12-07-2026): stop the mic, run
   *  nothing, close, and put focus back on the Voice button. Listening or a
   *  hold: the recognizer is aborted and any late result is ignored. A
   *  destructive confirm: it is a no. The text field, a miss, an error, what
   *  ran, the first-use tip: dismissed. */
  const closeVoice = useCallback(() => {
    const c = confirm.current;
    if (c) {
      confirm.current = null;
      clearTimeout(c.timer);
      window.removeEventListener("keydown", c.onKey, true);
      c.session?.abort();
    }
    if (pressing.current?.timer) clearTimeout(pressing.current.timer);
    pressing.current = null;
    heldSession.current = 0;
    relisten.current = null;
    // A new session id first: the aborted session's late callbacks (its end,
    // an error, a final that was already on its way) are no longer "mine".
    liveSession++;
    const s = session.current;
    session.current = null;
    s?.abort();
    stopMeter();
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    markTipSeen();
    useVoiceStore.setState({ bubble: { kind: "hidden" }, ...(useVoiceStore.getState().status === "listening" ? { status: "idle" } : {}) });
    focusVoiceButton();
  }, [stopMeter]);

  // Escape is the tool's only while the tool is open — a bubble showing or a
  // session running — so it never takes Escape from a menu, a dialog or the
  // canvas underneath. Topmost first: with the help sheet open, the sheet
  // takes this Escape (its own dialog handling) and the bubble the next one.
  //
  // BOUND ONCE, AT MOUNT, not when the bubble opens. A shape being drawn, the
  // menus and the rest listen on this same window and phase, but bind only
  // when they open; the first bound hears a key first, and only
  // `stopImmediatePropagation` keeps it from the others. Bound later, this
  // Escape closed the bubble and threw the shape away too (QC 12-24).
  const close = useRef(closeVoice);
  close.current = closeVoice;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { bubble, helpOpen } = useVoiceStore.getState();
      if (e.key !== "Escape" || bubble.kind === "hidden" || helpOpen) return;
      // Pressed inside the Review chooser, it closes the chooser; the bubble
      // stays for the next one.
      if (ownsEscape(e.target)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      close.current();
    };
    // Capture: ahead of the canvas's and the menus' own Escape.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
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

  const start = useCallback((): number | null => {
    if (!Ctor) {
      toast.info(t("toast.voice.unsupported"), {
        description: t("toast.voice.unsupported.orType"),
      });
      editText("", t("voice.error.noRecognizer"));
      return null;
    }
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    // Phase 3: "This device only" (Settings) recognizes on the device and
    // never falls back to the browser's speech service.
    const local = voiceIsOnDevice();
    // The audio goes nowhere on the device, so the where-it-goes note isn't
    // true there; it shows on the first press that uses the service.
    if (!local) showOnlineNoteOnce();
    onDeviceSession.current = local;
    useVoiceStore.setState({ status: "listening" });
    // The first press in this browser carries the tip (once, ever).
    const tip = !tipSeen();
    if (tip) markTipSeen();
    setBubble({ kind: "listening", interim: "", tip, starting: true });

    let finished = false;
    const id = ++liveSession;
    const mine = () => id === liveSession;
    recordVoiceEvent(id, "press", local ? "on this device" : "browser's speech service");
    session.current = listenForCommand(Ctor, speechLang(), {
      onEvent: (type, detail) => recordVoiceEvent(id, type, detail, type.startsWith("result")),
      onStarted: () => {
        if (mine()) patchListening({ starting: false });
      },
      onLevel: (level) => {
        if (mine()) showLevel(level);
      },
      // Stop as soon as a finished segment names one command (docs/19 1a).
      // Not after a canvas edit: "draw a circle" may go on "in the top left",
      // and "write hello" has no end but the silence.
      isComplete: (alts) => {
        const { palette, spoken } = heardIn(live.current);
        const m = matchVoiceCommand(alts, palette, spoken);
        // "export as JPEG" may go on "at 80 percent quality".
        return m !== null && m.kind !== "canvas" && m.kind !== "export";
      },
      onInterim: (text) => {
        if (!mine() || relisten.current) return;
        const { palette, spoken } = heardIn(live.current);
        patchListening({ interim: text, will: matchVoiceCommand(text, palette, spoken)?.label, note: undefined });
      },
      onSilence: () => {
        if (mine()) patchListening({ countdown: (listeningBubble()?.countdown ?? 0) + 1 });
      },
      onRestart: () => {
        if (mine()) patchListening({ note: t("voice.again"), countdown: undefined });
      },
      onFinal: (alts, info) => {
        finished = true;
        if (!mine() || relisten.current) return;
        // Pressed the pencil (or typed) mid-phrase: the field has the words.
        if (useVoiceStore.getState().bubble.kind === "edit") return;
        handlePhrase(alts, false, info?.unconfirmed);
      },
      onError: (kind) => {
        finished = true;
        if (!mine() || relisten.current) return;
        if (kind === "aborted") {
          setBubble({ kind: "hidden" });
          return;
        }
        // On the device and it failed for a reason that isn't the mic or
        // silence: the pack or the language isn't there. Never the service.
        if (local && kind !== "blocked" && kind !== "no-speech" && kind !== "no-mic") {
          explainLocalOnly();
          hideLater(4200);
          return;
        }
        if (kind === "blocked") {
          useVoiceStore.setState({ status: "blocked" });
          // Day 1: the field stays, so a typed command still works.
          setBubble({ kind: "error", message: voiceErrorMessage(kind, false) });
          hideLater(FIELD_IDLE_MS);
          toast.error(t("toast.voice.micBlocked"), {
            description:
              t("toast.voice.micBlocked.body"),
          });
          return;
        }
        // Each with the field: typing the command still works.
        setBubble({ kind: "error", message: voiceErrorMessage(kind, navigator.onLine === false) });
        hideLater(FIELD_IDLE_MS);
      },
      onEnd: () => {
        if (!mine()) return;
        session.current = null;
        stopMeter();
        const again = relisten.current;
        if (again) {
          relisten.current = null;
          const next = restart.current();
          if (again.held && next !== null) {
            heldSession.current = next;
            (session.current as CommandListenHandle | null)?.hold();
          }
          return;
        }
        const s = useVoiceStore.getState();
        if (s.status === "listening") useVoiceStore.setState({ status: "idle" });
        // Ended with nothing at all (stopped before a word): just close. A
        // hold released with nothing heard says so: the user meant to speak.
        if (!finished && s.bubble.kind === "listening") {
          if (heldSession.current === id) {
            setBubble({ kind: "error", message: t("voice.error.nothingHeld") });
            hideLater(2600);
          } else setBubble({ kind: "hidden" });
        }
        if (heldSession.current === id) heldSession.current = 0;
        // A destructive command is waiting: now listen for its answer.
        if (confirm.current?.listen) listenForAnswer();
      },
    }, {
      processLocally: local,
      // Only with the mic already allowed: an open permission prompt is not
      // a dead mic (Day 1).
      startTimeout: micGranted.current,
      // The app's own words, boosted where the browser supports it (docs/19 1c).
      phrases: boosted(heardIn(live.current)),
    });
    return id;
  }, [Ctor, editText, handlePhrase, hideLater, listenForAnswer, showLevel, stopMeter]);

  restart.current = start;

  // A recognizer keeps the language it was started with. Changing the app's
  // with the mic on ends that session, unheard, and its end starts another.
  const tr = useT();
  const listeningIn = useRef(tr);
  useEffect(() => {
    if (listeningIn.current === tr) return;
    listeningIn.current = tr;
    if (!session.current || !listeningBubble()) return;
    relisten.current = { held: heldSession.current === liveSession };
    session.current.abort();
  }, [tr]);

  /** Finish the phrase (it runs). A person who stops while the language is
   *  changing has stopped: no second session. */
  const stopListening = useCallback(() => {
    relisten.current = null;
    session.current?.stop();
  }, []);

  const toggle = useCallback(() => {
    // The mic (or Alt+M) during a confirm is not a yes.
    if (confirm.current) finishConfirm(false);
    else if (session.current) stopListening();
    else start();
  }, [finishConfirm, start, stopListening]);

  /** Down (2b). Starts listening, or ends what is running, like a click. If
   *  it started a session and is still down at HOLD_MS, it is a hold: no
   *  silence end, and the release runs what was heard. */
  const press = useCallback(() => {
    if (pressing.current) return;
    const p: { timer: ReturnType<typeof setTimeout> | null; held: boolean } = { timer: null, held: false };
    pressing.current = p;
    if (confirm.current || session.current) {
      toggle();
      return;
    }
    const id = start();
    if (id === null) return;
    p.timer = setTimeout(() => {
      p.timer = null;
      if (id !== liveSession || !session.current) return;
      p.held = true;
      heldSession.current = id;
      session.current.hold();
    }, HOLD_MS);
  }, [start, toggle]);

  /** Up. A tap changes nothing (patient listening goes on); a hold's
   *  release ends the phrase and runs it. */
  const release = useCallback(() => {
    const p = pressing.current;
    if (!p) return;
    pressing.current = null;
    if (p.timer) clearTimeout(p.timer);
    if (p.held && heldSession.current === liveSession) stopListening();
  }, [stopListening]);

  // Register, and settle the starting status.
  useEffect(() => {
    useVoiceStore.setState({ toggle, press, release, status: Ctor ? "idle" : "unsupported" });
    return () => useVoiceStore.setState({ toggle: null, press: null, release: null });
  }, [toggle, press, release, Ctor]);

  // What the browser said about one language says nothing of the next.
  useT();
  const locale = activeLocale();
  useEffect(() => () => useVoiceStore.setState({ onDevice: "unknown", install: { state: "idle" } }), [locale]);

  // Phase 3: register "This device only" for Settings. Nothing is asked on
  // load: in Chromium 159, calling `available()` crashed the tab (measured
  // 12-07, headless), so it runs only from that opt-in click.
  useEffect(() => {
    if (!Ctor) return;
    const enable = async () => {
      const lang = speechLang();
      useVoiceStore.setState({ install: { state: "checking" } });
      const a = await onDeviceAvailability(Ctor, lang);
      if (speechLang() !== lang) return false;
      useVoiceStore.setState({ onDevice: a });
      if (a === "available") {
        useVoiceStore.setState({ install: { state: "idle" } });
        setVoiceLocalOnly(true);
        return true;
      }
      if (a !== "downloadable" && a !== "downloading") {
        useVoiceStore.setState({ install: { state: "idle" } });
        return false;
      }
      useVoiceStore.setState({ install: { state: "downloading" } });
      const ok = await installOnDevice(Ctor, lang);
      if (speechLang() !== lang) return false;
      useVoiceStore.setState(ok ? { onDevice: "available", install: { state: "done" } } : { install: { state: "failed" } });
      if (ok) setVoiceLocalOnly(true);
      return ok;
    };
    useVoiceStore.setState({ enableOnDevice: typeof Ctor.available === "function" ? enable : null });
    return () => useVoiceStore.setState({ enableOnDevice: null });
  }, [Ctor]);

  // A mic the user already blocked shows as blocked before the first click,
  // and un-blocks itself when they re-allow it from the address bar.
  // Firefox can't query "microphone" and throws; that browser is
  // "unsupported" anyway.
  useEffect(() => {
    if (!Ctor || !navigator.permissions?.query) return;
    let perm: PermissionStatus | null = null;
    const sync = () => {
      micGranted.current = perm?.state === "granted";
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
      relisten.current = null;
      session.current?.abort();
      if (pressing.current?.timer) clearTimeout(pressing.current.timer);
      pressing.current = null;
      stopMeter();
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      // No timer is left to hide what's showing: don't leave it up for good.
      setBubble({ kind: "hidden" });
    },
    [stopMeter],
  );

  return (
    <>
      <VoiceBubbleView
        barRef={(i, el) => (bars.current[i] = el)}
        reduceMotion={!!reduceMotion}
        field={{
          edit: editText,
          submit: submitText,
          // Stop finishes the phrase (it runs); with no session, it closes.
          stop: () => (session.current ? stopListening() : closeVoice()),
          close: closeVoice,
          hold: holdBubble,
          release: releaseBubble,
        }}
      />
      <VoiceHelpSheet />
    </>
  );
}
