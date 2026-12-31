// ===== FILE: app/src/features/voice/voiceStore.ts =====
// The voice feature's shared state. VoiceHost (mounted once, in App.tsx)
// owns the recognizer and registers `toggle` here; the mic buttons in both
// bars and Alt+M only read `status` and call `toggle`. Same shape as the
// palette's action bridge: a Zustand store, so no CustomEvents and no props
// threaded through two bars.
import { create } from "zustand";
import type { OnDeviceAvailability } from "./speech";

/** What the mic button shows.
 *  - unsupported: this browser has no recognizer (Firefox)
 *  - idle:        ready; click or Alt+M to speak
 *  - listening:   the recognizer is running
 *  - blocked:     the user (or the site policy) refused the microphone */
export type VoiceStatus = "unsupported" | "idle" | "listening" | "blocked";

/** What the floating bubble shows.
 *  - hidden
 *  - listening: live words while you speak
 *  - done:      the command that ran, then it fades
 *  - nomatch:   what was heard, and that it named no command — in a field
 *               you can fix and send with Enter
 *  - error:     one line on why it stopped (no speech, offline, …), and a
 *               field to type the command instead */
export type VoiceBubble =
  | { kind: "hidden" }
  /** `tip`: the first-use tip, once per browser. `note`: why it is still
   *  listening (a restart). `countdown`: bumped each time the end-of-phrase
   *  silence starts, so the bubble's countdown bar starts over. */
  | {
      kind: "listening";
      interim: string;
      /** The command the words name so far: what will run. */
      will?: string;
      tip?: boolean;
      note?: string;
      countdown?: number;
      /** Pressed, and the recognizer hasn't answered yet: "Starting…" (Day 1). */
      starting?: boolean;
    }
  | { kind: "done"; heard: string; label: string }
  /** `note` replaces "Didn't match a command" when there is a better reason:
   *  a "don't", two commands heard, a number never confirmed (Day 1). */
  | { kind: "nomatch"; heard: string; suggestions?: string[]; note?: string }
  | { kind: "error"; message: string }
  /** The words in a field to fix or type, then Enter: opened from the
   *  listening bubble's pencil, or by typing into a miss or an error.
   *  `note` is the line above the field (why it's open). */
  | { kind: "edit"; text: string; note?: string; suggestions?: string[] }
  /** A destructive command was heard (or typed) and waits for "yes" / Enter
   *  (ADR-115). Typed: only Enter / Escape answer, nothing listens. */
  | { kind: "confirm"; label: string; heard: string; typed?: boolean }
  /** The answer was no, Escape, something else, or nothing in time. */
  | { kind: "cancelled"; label: string };

/** localStorage: Settings › Security › Voice commands. Per device, like the
 *  online-features switch: agreeing to send audio to the browser's maker is
 *  something you do on each device, so it is NOT a synced preference (and so
 *  no prefs format bump). Written only when off; absent means on, the
 *  default (ADR-115 §6). */
export const VOICE_ENABLED_KEY = "image-horse-voice-commands";

/** localStorage: Settings › Security › Voice commands › "This device only"
 *  (docs/19 phase 3). Per device, like the switch above. "on" or absent. */
export const VOICE_LOCAL_ONLY_KEY = "image-horse-voice-on-device-only";

function readLocalOnly(): boolean {
  try {
    return localStorage.getItem(VOICE_LOCAL_ONLY_KEY) === "on";
  } catch {
    return false;
  }
}

function readEnabled(): boolean {
  try {
    return localStorage.getItem(VOICE_ENABLED_KEY) !== "off";
  } catch {
    return true;
  }
}

/** One phrase heard (or typed) and what came of it, for the help sheet. */
export interface VoiceHeard {
  heard: string;
  /** What ran ("Zoom in"), "no match", or why it didn't run. */
  result: string;
}

/** How many the help sheet keeps. */
const VOICE_HISTORY_MAX = 10;

interface VoiceState {
  /** Settings › Security › Voice commands. Off: no mic in either bar, Alt+M
   *  does nothing, and VoiceHost never constructs the recognizer. */
  enabled: boolean;
  status: VoiceStatus;
  bubble: VoiceBubble;
  /** Registered by VoiceHost. Null until it mounts (and in the phone layout,
   *  which loads no editor), so Alt+M is a no-op there. */
  toggle: (() => void) | null;
  /** Hold to talk (docs/19 2b), registered by VoiceHost beside `toggle`. A
   *  press starts listening (or ends a session already running); a release
   *  more than HOLD_MS later ends it and runs what was heard. A tap keeps
   *  today's patient listening. */
  press: (() => void) | null;
  release: (() => void) | null;
  /** The "What can I say?" sheet (2e). */
  helpOpen: boolean;
  /** The last VOICE_HISTORY_MAX phrases, newest first (12-07-2026). In this
   *  store's memory only: never written to storage or sent, gone on reload. */
  history: VoiceHeard[];
  /** Phase 3. What the browser said about recognizing English on the
   *  device, asked on the "This device only" click: null = it can't say (no
   *  `available()`), "unknown" = not asked. */
  onDevice: OnDeviceAvailability | null | "unknown";
  /** "This device only": recognize on the device, never the browser's
   *  speech service. */
  localOnly: boolean;
  /** Setting it up from Settings: asking the browser, then the download. */
  install: { state: "idle" | "checking" | "downloading" | "done" | "failed" };
  /** Registered by VoiceHost: ask, download if needed, turn it on. Call only
   *  from a click. Null where the browser has no on-device recognition. */
  enableOnDevice: (() => Promise<boolean>) | null;
}

export const useVoiceStore = create<VoiceState>(() => ({
  enabled: readEnabled(),
  status: "idle",
  bubble: { kind: "hidden" },
  toggle: null,
  press: null,
  release: null,
  helpOpen: false,
  history: [],
  onDevice: "unknown",
  localOnly: readLocalOnly(),
  install: { state: "idle" },
  enableOnDevice: null,
}));

/** True when the next command is recognized on the device. */
export function voiceIsOnDevice(s: Pick<VoiceState, "localOnly"> = useVoiceStore.getState()): boolean {
  return s.localOnly;
}

/** Settings › Security › Voice commands › This device only. Writes at once. */
export function setVoiceLocalOnly(on: boolean): void {
  try {
    if (on) localStorage.setItem(VOICE_LOCAL_ONLY_KEY, "on");
    else localStorage.removeItem(VOICE_LOCAL_ONLY_KEY);
  } catch {
    // Storage blocked: the choice still holds for this tab.
  }
  useVoiceStore.setState({ localOnly: on });
}

/** Alt+M and the mic buttons: start listening, or stop and use what was heard. */
export function toggleVoice(): void {
  useVoiceStore.getState().toggle?.();
}

/** Alt+M down and the Voice button's pointer / Space down. Falls back to the
 *  toggle where no press is registered. */
export function pressVoice(): void {
  const s = useVoiceStore.getState();
  if (s.press) s.press();
  else s.toggle?.();
}

/** Alt+M up, the Voice button's pointer / Space up, or the window losing
 *  focus. Nothing happens unless a press is down. */
export function releaseVoice(): void {
  useVoiceStore.getState().release?.();
}

/** Remember a phrase and what came of it (memory only). */
export function recordHeard(heard: string, result: string): void {
  const h = heard.trim();
  if (!h) return;
  useVoiceStore.setState((s) => ({ history: [{ heard: h, result }, ...s.history].slice(0, VOICE_HISTORY_MAX) }));
}

/** Open or close the "What can I say?" sheet. */
export function setVoiceHelpOpen(open: boolean): void {
  useVoiceStore.setState({ helpOpen: open });
}

/** Whether voice commands are switched on, on this device. */
export function isVoiceEnabled(): boolean {
  return useVoiceStore.getState().enabled;
}

/** Settings › Security › Voice commands. Writes at once (no Apply), like the
 *  online-features switch beside it. */
export function setVoiceEnabled(on: boolean): void {
  try {
    if (on) localStorage.removeItem(VOICE_ENABLED_KEY);
    else localStorage.setItem(VOICE_ENABLED_KEY, "off");
  } catch {
    // Storage blocked: the switch still holds for this tab.
  }
  useVoiceStore.setState({ enabled: on });
}

// Switched off (or on) in another tab: follow it here too, so that tab's
// choice also takes this tab's mic and Alt+M away. VoiceHost unmounts its
// controller when `enabled` goes false, which aborts a session in progress.
// `key === null` is a localStorage.clear() somewhere.
globalThis.addEventListener?.("storage", (e: StorageEvent) => {
  if (e.key !== VOICE_ENABLED_KEY && e.key !== null) return;
  const enabled = readEnabled();
  if (enabled !== useVoiceStore.getState().enabled) useVoiceStore.setState({ enabled });
});
