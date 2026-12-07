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
 *  - nomatch:   what was heard, and that it named no command — in a field
 *               you can fix and send with Enter
 *  - error:     one line on why it stopped (no speech, offline, …), and a
 *               field to type the command instead */
export type VoiceBubble =
  | { kind: "hidden" }
  | { kind: "listening"; interim: string }
  | { kind: "done"; heard: string; label: string }
  | { kind: "nomatch"; heard: string; suggestions?: string[] }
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
}

export const useVoiceStore = create<VoiceState>(() => ({
  enabled: readEnabled(),
  status: "idle",
  bubble: { kind: "hidden" },
  toggle: null,
}));

/** Alt+M and the mic buttons: start listening, or stop and use what was heard. */
export function toggleVoice(): void {
  useVoiceStore.getState().toggle?.();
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
