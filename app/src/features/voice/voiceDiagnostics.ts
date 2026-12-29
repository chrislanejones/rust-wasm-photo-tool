// ===== FILE: app/src/features/voice/voiceDiagnostics.ts =====
// Opt-in voice diagnostics (docs/19, Day 1): what the recognizer reported and
// what the app decided, per session, with timings — so "it didn't work" can be
// told apart as capture, transcription, matching or running.
//
// OFF unless asked for: the Voice Lab turns it on, and so does opening the
// editor with `?voice-diagnostics` in the address (for a real-microphone pass
// in real Chrome). While off, nothing is recorded.
//
// MEMORY ONLY. Never persisted, never sent, gone on reload; capped at MAX
// events. No audio is ever here (the app never has any). The words heard are
// kept in memory so the lab can show them; the copy (`formatVoiceDiagnostics`)
// replaces them with a word count unless the caller asks for them.
import { create } from "zustand";

export interface VoiceDiagEvent {
  /** The session (one press). 0 for events outside one (a typed command). */
  session: number;
  /** Milliseconds since the session's first event. */
  at: number;
  /** "start", "audiostart", "result-final", "match", "ran", … */
  type: string;
  /** The words, for a result or a match; a reason or a label otherwise. */
  detail?: string;
  /** True for words someone said or typed: redacted in the copy. */
  words?: boolean;
  /** The recognizer this came from: "simulated" in the Voice Lab. */
  source: "real" | "simulated";
}

const MAX = 200;

/** One phrase as the recognizer gave it: every guess, best first, and what it
 *  came to. Kept like the events: in memory, and only while they are on. */
export interface VoiceDiagPhrase {
  /** The interface's language when it was said. */
  language: string;
  guesses: string[];
  /** The command it named, or why it named none ("none", "choose", "negated"). */
  result: string;
}

/** The last phrases kept. */
const MAX_PHRASES = 20;

interface DiagState {
  enabled: boolean;
  source: "real" | "simulated";
  events: VoiceDiagEvent[];
  /** Oldest first. */
  phrases: VoiceDiagPhrase[];
}

export const useVoiceDiagnostics = create<DiagState>(() => ({
  enabled: readUrlFlag(),
  source: "real",
  events: [],
  phrases: [],
}));

function readUrlFlag(): boolean {
  try {
    return typeof location !== "undefined" && new URLSearchParams(location.search).has("voice-diagnostics");
  } catch {
    return false;
  }
}

/** Turn recording on or off. The Voice Lab turns it on as "simulated". */
export function setVoiceDiagnostics(enabled: boolean, source: "real" | "simulated" = "real"): void {
  useVoiceDiagnostics.setState({ enabled, source, ...(enabled ? {} : { events: [], phrases: [] }) });
}

export function clearVoiceDiagnostics(): void {
  useVoiceDiagnostics.setState({ events: [], phrases: [] });
}

/** Keep one phrase. A no-op while diagnostics are off. */
export function recordVoicePhrase(phrase: VoiceDiagPhrase): void {
  const s = useVoiceDiagnostics.getState();
  if (s.enabled) useVoiceDiagnostics.setState({ phrases: [...s.phrases, phrase].slice(-MAX_PHRASES) });
}

const firstAt = new Map<number, number>();

/** Record one event. A no-op while diagnostics are off. */
export function recordVoiceEvent(session: number, type: string, detail?: string, words = false): void {
  const s = useVoiceDiagnostics.getState();
  if (!s.enabled) return;
  const now = Date.now();
  if (!firstAt.has(session)) firstAt.set(session, now);
  const ev: VoiceDiagEvent = { session, at: now - firstAt.get(session)!, type, detail, words, source: s.source };
  useVoiceDiagnostics.setState({ events: [...s.events, ev].slice(-MAX) });
}

/** Plain text for the clipboard. Words are a count unless `includeWords`. */
export function formatVoiceDiagnostics(events: readonly VoiceDiagEvent[], includeWords = false): string {
  const lines = events.map((e) => {
    const detail =
      e.detail === undefined
        ? ""
        : e.words && !includeWords
          ? ` [${e.detail.trim().split(/\s+/).filter(Boolean).length} words]`
          : ` ${e.detail}`;
    return `#${e.session} +${e.at}ms ${e.source === "simulated" ? "(simulated) " : ""}${e.type}${detail}`;
  });
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  return [`Image Horse voice diagnostics · ${ua}`, ...lines].join("\n");
}
