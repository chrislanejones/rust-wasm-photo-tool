// ===== FILE: app/src/features/voice/speech.ts =====
// The browser's speech recognizer (Web Speech API), behind the smallest
// surface the voice feature needs: one phrase, then stop.
//
// WHAT THIS IS AND ISN'T. This is the browser's own recognizer, not the app's
// AI features: no account, no credits, nothing on our servers. Chrome and Edge
// send the audio to Google's / Microsoft's speech service to turn it into
// text; Safari uses Apple's. Firefox ships no recognizer at all, so there the
// mic says so and never asks for the microphone. Photos never go anywhere —
// only the audio of the spoken command.
//
// PERMISSION. Starting recognition is what makes the browser ask "Allow
// microphone?". The site's Permissions-Policy must allow `microphone=(self)`
// (vercel.json) or the browser refuses before asking. A user who clicks Block
// gets `not-allowed` from then on, and a page cannot re-ask — only the lock
// icon in the address bar can undo it.

/** The slice of SpeechRecognition used here. TypeScript's DOM lib does not
 *  ship these types, and the webkit-prefixed constructor is the same object. */
export interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((e: Event) => void) | null;
  onaudiostart: ((e: Event) => void) | null;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: ((e: Event) => void) | null;
}

export interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

export type RecognitionCtor = new () => RecognitionLike;

/** The browser's recognizer constructor, or null (Firefox, old browsers). */
export function getRecognitionCtor(win: unknown = typeof window === "undefined" ? undefined : window): RecognitionCtor | null {
  if (!win) return null;
  const w = win as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** English only for now: the phrase tables are English. Keep the user's own
 *  English variant (en-GB, en-AU…) so the recognizer hears their accent. */
export function recognitionLang(navLang: string | undefined): string {
  return navLang && /^en(-|$)/i.test(navLang) ? navLang : "en-US";
}

export type VoiceErrorKind = "blocked" | "no-speech" | "network" | "other" | "aborted";

/** The recognizer's error strings, folded to what the UI distinguishes. */
function classifyRecognitionError(error: string): VoiceErrorKind {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
    case "audio-capture":
      return "blocked";
    case "no-speech":
      return "no-speech";
    case "network":
      return "network";
    case "aborted":
      return "aborted";
    default:
      return "other";
  }
}

export interface ListenCallbacks {
  /** The browser has the mic (permission granted) and is hearing audio. */
  onAudioStart?: () => void;
  /** Words so far, while still speaking. */
  onInterim?: (text: string) => void;
  /** The finished phrase: the recognizer's ranked guesses, best first. */
  onFinal: (alternatives: string[]) => void;
  onError: (kind: VoiceErrorKind, raw: string) => void;
  /** Always last, whatever happened. */
  onEnd: () => void;
}

/**
 * Listen for ONE phrase. Returns a stop function (stop = finish and deliver
 * what was heard). `continuous: false` is the "speak and go" part: the
 * recognizer ends on its own at the first pause, and the phrase runs.
 */
export function listenOnce(
  Ctor: RecognitionCtor,
  lang: string,
  cb: ListenCallbacks,
): { stop: () => void; abort: () => void } {
  const rec = new Ctor();
  rec.lang = lang;
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 3;

  let delivered = false;
  rec.onaudiostart = () => cb.onAudioStart?.();
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]!;
      if (r.isFinal) {
        if (delivered) continue;
        delivered = true;
        const alts: string[] = [];
        for (let a = 0; a < r.length; a++) alts.push(r[a]!.transcript);
        cb.onFinal(alts);
      } else {
        interim += r[0]?.transcript ?? "";
      }
    }
    if (!delivered && interim) cb.onInterim?.(interim);
  };
  rec.onerror = (e) => cb.onError(classifyRecognitionError(e.error), e.error);
  rec.onend = () => cb.onEnd();
  rec.start();
  return {
    stop: () => rec.stop(),
    abort: () => rec.abort(),
  };
}
