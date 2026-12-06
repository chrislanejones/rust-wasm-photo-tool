// The voice feature's shared state. VoiceHost (mounted once, in App.tsx)
// owns the recognizer and registers `toggle` here; the mic buttons in both
// bars and Alt+M only read `status` and call `toggle`. Same shape as the
// palette's action bridge: a Zustand store, so no CustomEvents and no props
// threaded through two bars.
import { create } from "zustand";
import type { LocalPackState, VoicePreference } from "./voicePolicy";

/** What the mic button shows.
 *  - unsupported: this browser has no recognizer (Firefox)
 *  - idle:        ready; click or Alt+M to speak
 *  - listening:   the recognizer is running
 *  - blocked:     the user (or the site policy) refused the microphone */
export type VoiceStatus = "unsupported" | "idle" | "listening" | "blocked";

/** What the floating bubble shows.
 *  - hidden
 *  - listening:  live words while you speak
 *  - processing: the phrase has ended and is being matched
 *  - done:       the command that ran (and what changed), then it fades
 *  - nomatch:    what was heard, and that it named no command
 *  - blocked:    voice may not listen, or the command may not run, and why
 *  - help:       what can be said right now
 *  - error:      one line on why it stopped (no speech, offline, …) */
export type VoiceBubble =
  | { kind: "hidden" }
  | { kind: "listening"; interim: string; mode?: "local" | "browser" }
  | { kind: "processing"; heard: string }
  | { kind: "done"; heard: string; label: string; detail?: string }
  | { kind: "nomatch"; heard: string; suggestions?: string[] }
  | { kind: "blocked"; message: string; action?: "settings" }
  | { kind: "help"; examples: string[] }
  | { kind: "error"; message: string }
  /** A command that needs a yes was heard and waits for "yes" / Enter
   *  (ADR-115). `effect` says what it will do, and to what. */
  | { kind: "confirm"; label: string; heard: string; effect?: string }
  /** The answer was no, Escape, something else, or nothing in time. */
  | { kind: "cancelled"; label: string };

/** localStorage: Settings › Security › Voice commands — "off", "local" or
 *  "browser". Per device, like the online-features switch: how your voice is
 *  heard is something you decide on each device, so it is NOT a synced
 *  preference (and so no prefs format bump). Absent means never chosen, which
 *  behaves as off (ADR-115 addendum). */
export const VOICE_MODE_KEY = "image-horse-voice-mode";

/** The first version's key: written "off" when switched off, absent for on
 *  (then the default). An "off" there is still honoured. An absent one is NOT
 *  read as consent: that default was never a choice, so it becomes "unset". */
export const LEGACY_VOICE_ENABLED_KEY = "image-horse-voice-commands";

/** localStorage: the language this device's on-device pack was installed for
 *  (an `install()` that resolved true). Browsers may keep answering
 *  "downloadable" afterwards so a page cannot tell what is installed; this
 *  remembers our own successful install. A wrong memory is safe: a local
 *  start with no pack fails, it never goes remote. */
export const LOCAL_PACK_KEY = "image-horse-voice-local-pack";

const PREFERENCES: readonly VoicePreference[] = ["off", "local", "browser"];

export function readVoicePreference(): VoicePreference {
  try {
    const v = localStorage.getItem(VOICE_MODE_KEY);
    if (v && (PREFERENCES as readonly string[]).includes(v)) return v as VoicePreference;
    if (localStorage.getItem(LEGACY_VOICE_ENABLED_KEY) === "off") return "off";
  } catch {
    // Storage blocked: never chosen, which is off.
  }
  return "unset";
}

interface VoiceState {
  /** Settings › Security › Voice commands. */
  preference: VoicePreference;
  /** `preference !== "off"`: the mic is in the bars and Alt+M is bound. Off:
   *  no mic in either bar, Alt+M does nothing. (Whether anything LISTENS is
   *  voicePolicy's answer, not this.) */
  enabled: boolean;
  /** The on-device language pack, as far as this page knows. */
  localPack: LocalPackState;
  status: VoiceStatus;
  bubble: VoiceBubble;
  /** Registered by VoiceHost. Null until it mounts (and in the phone layout,
   *  which loads no editor), so Alt+M is a no-op there. */
  toggle: (() => void) | null;
}

const initialPreference = readVoicePreference();

export const useVoiceStore = create<VoiceState>(() => ({
  preference: initialPreference,
  enabled: initialPreference !== "off",
  localPack: "unknown",
  status: "idle",
  bubble: { kind: "hidden" },
  toggle: null,
}));

/** Alt+M and the mic buttons: start listening, or stop and use what was heard. */
export function toggleVoice(): void {
  useVoiceStore.getState().toggle?.();
}

/** Whether the mic and Alt+M exist on this device (not switched Off). */
export function isVoiceEnabled(): boolean {
  return useVoiceStore.getState().enabled;
}

/** Settings › Security › Voice commands. Writes at once (no Apply), like the
 *  online-features switch beside it. Always an explicit act: nothing else in
 *  the app calls this. */
export function setVoicePreference(preference: Exclude<VoicePreference, "unset">): void {
  try {
    localStorage.setItem(VOICE_MODE_KEY, preference);
    localStorage.removeItem(LEGACY_VOICE_ENABLED_KEY);
  } catch {
    // Storage blocked: the choice still holds for this tab.
  }
  useVoiceStore.setState({ preference, enabled: preference !== "off" });
}

export function setLocalPack(localPack: LocalPackState): void {
  if (useVoiceStore.getState().localPack !== localPack) useVoiceStore.setState({ localPack });
}
