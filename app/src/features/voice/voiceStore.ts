// ===== FILE: app/src/features/voice/voiceStore.ts =====
// The voice feature's shared state. VoiceHost (mounted once, in App.tsx)
// owns the recognizer and registers `toggle` here; the mic buttons in both
// bars and Alt+M only read `status` and call `toggle`. Same shape as the
// palette's action bridge: a Zustand store, so no CustomEvents and no props
// threaded through two bars.
import { create } from "zustand";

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
 *  - nomatch:   what was heard, and that it named no command
 *  - error:     one line on why it stopped (no speech, offline, …) */
export type VoiceBubble =
  | { kind: "hidden" }
  | { kind: "listening"; interim: string }
  | { kind: "done"; heard: string; label: string }
  | { kind: "nomatch"; heard: string; suggestions?: string[] }
  | { kind: "error"; message: string }
  /** A destructive command was heard and waits for "yes" / Enter (ADR-115). */
  | { kind: "confirm"; label: string; heard: string }
  /** The answer was no, Escape, something else, or nothing in time. */
  | { kind: "cancelled"; label: string };

/** localStorage: Settings › Security › Voice commands. Per device, like the
 *  online-features switch: agreeing to send audio to the browser's maker is
 *  something you do on each device, so it is NOT a synced preference (and so
 *  no prefs format bump). Written only when off; absent means on, the
 *  default (ADR-115 §6). */
export const VOICE_ENABLED_KEY = "image-horse-voice-commands";

function readEnabled(): boolean {
  try {
    return localStorage.getItem(VOICE_ENABLED_KEY) !== "off";
  } catch {
    return true;
  }
}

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
}

export const useVoiceStore = create<VoiceState>(() => ({
  enabled: readEnabled(),
  status: "idle",
  bubble: { kind: "hidden" },
  toggle: null,
  press: null,
  release: null,
  helpOpen: false,
}));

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
