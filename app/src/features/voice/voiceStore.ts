// ===== FILE: app/src/features/voice/voiceStore.ts =====
// The voice feature's shared state. VoiceHost (mounted once, in AppShell)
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
  | { kind: "nomatch"; heard: string }
  | { kind: "error"; message: string };

interface VoiceState {
  status: VoiceStatus;
  bubble: VoiceBubble;
  /** Registered by VoiceHost. Null until it mounts (and in the phone layout,
   *  which loads no editor), so Alt+M is a no-op there. */
  toggle: (() => void) | null;
}

export const useVoiceStore = create<VoiceState>(() => ({
  status: "idle",
  bubble: { kind: "hidden" },
  toggle: null,
}));

/** Alt+M and the mic buttons: start listening, or stop and use what was heard. */
export function toggleVoice(): void {
  useVoiceStore.getState().toggle?.();
}
