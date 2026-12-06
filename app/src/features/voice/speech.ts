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
  /** Sound / speech detected and lost: drive the level bars (one microphone,
   *  docs/19 1b). Optional: not every recognizer fires them. */
  onsoundstart?: ((e: Event) => void) | null;
  onspeechstart?: ((e: Event) => void) | null;
  onspeechend?: ((e: Event) => void) | null;
  /** Contextual biasing (Chrome 142+): `SpeechRecognitionPhrase[]`. */
  phrases?: unknown[];
  /** On-device recognition: when true the browser must recognize on this
   *  device and may not send the audio anywhere. Set before start(). */
  processLocally?: boolean;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: ((e: Event) => void) | null;
}

export interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

export type RecognitionCtor = new () => RecognitionLike;

// ── On-device recognition (docs/19 Phase II, ADR-115 addendum) ──────────────
//
// The Web Speech API's on-device additions: two statics on the constructor,
//   available({ langs, processLocally: true }) → "unavailable" | "downloadable"
//                                               | "downloading" | "available"
//   install({ langs, processLocally: true })   → Promise<boolean>
// and `processLocally` on the instance. All three are feature-detected; a
// browser without them is "unsupported", never an error. NOT VERIFIED against
// a real browser from this repo's CI (a headless browser has no recognizer):
// see the manual checklist in docs/19.

interface LocalSpeechOptions {
  langs: string[];
  processLocally: true;
}
interface LocalSpeechStatics {
  available?: (o: LocalSpeechOptions) => Promise<string>;
  install?: (o: LocalSpeechOptions) => Promise<boolean>;
}

/** What `available()` answered, folded to what the app distinguishes. */
export type LocalSpeechAvailability = "unsupported" | "downloadable" | "downloading" | "available";

/** This browser has the on-device statics at all. Constructs nothing. */
export function hasLocalSpeechApi(Ctor: RecognitionCtor | null): boolean {
  const c = Ctor as (RecognitionCtor & LocalSpeechStatics) | null;
  return !!c && typeof c.available === "function" && typeof c.install === "function";
}

/** Ask the browser whether `lang` can be recognized on this device.
 *  Constructs no recognizer and touches no microphone. */
export async function queryLocalSpeech(Ctor: RecognitionCtor | null, lang: string): Promise<LocalSpeechAvailability> {
  if (!hasLocalSpeechApi(Ctor)) return "unsupported";
  try {
    const answer = await (Ctor as LocalSpeechStatics).available!({ langs: [lang], processLocally: true });
    return answer === "available" || answer === "downloadable" || answer === "downloading" ? answer : "unsupported";
  } catch {
    return "unsupported";
  }
}

/** Ask the browser to download its own language pack for `lang`. Call ONLY
 *  from an explicit click (the browser may require a user gesture, and the
 *  policy requires the choice). Resolves false on any failure. */
export async function installLocalSpeech(Ctor: RecognitionCtor | null, lang: string): Promise<boolean> {
  if (!hasLocalSpeechApi(Ctor)) return false;
  try {
    return (await (Ctor as LocalSpeechStatics).install!({ langs: [lang], processLocally: true })) === true;
  } catch {
    return false;
  }
}

/** What every recognizer start must obey (voicePolicy.ts). */
export interface ListenPolicy {
  /** Recognition must stay on this device. Applied before EVERY start. There
   *  is no path in this file from a local failure to a remote recognizer. */
  processLocally: boolean;
  /** Asked before every recognizer is constructed, retries included. False:
   *  nothing is constructed and the session ends with a "policy" error. */
  mayStart: () => boolean;
}

/** One recognizer, built under the policy, or null when it may not exist. */
function construct(Ctor: RecognitionCtor, policy: ListenPolicy): RecognitionLike | null {
  if (!policy.mayStart()) return null;
  const rec = new Ctor();
  if (policy.processLocally) rec.processLocally = true;
  return rec;
}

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

export type VoiceErrorKind =
  | "blocked"
  | "no-speech"
  | "network"
  | "other"
  | "aborted"
  /** The policy said no at a start: nothing was constructed. */
  | "policy"
  /** On-device recognition was required and the browser could not do it. */
  | "local-unavailable";

/** The recognizer's error strings, folded to what the UI distinguishes. */
function classifyRecognitionError(error: string, local = false): VoiceErrorKind {
  // On-device only: a missing or unusable language pack. It is reported, and
  // that is all; nothing here retries it through a remote recognizer.
  if (local && (error === "language-not-supported" || error === "service-not-allowed")) return "local-unavailable";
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
  policy: ListenPolicy,
): { stop: () => void; abort: () => void } {
  const rec = construct(Ctor, policy);
  if (!rec) {
    cb.onError("policy", "policy");
    cb.onEnd();
    return { stop: () => {}, abort: () => {} };
  }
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
  rec.onerror = (e) => cb.onError(classifyRecognitionError(e.error, policy.processLocally), e.error);
  rec.onend = () => cb.onEnd();
  rec.start();
  return {
    stop: () => rec.stop(),
    abort: () => rec.abort(),
  };
}

// ── Listening for a command (docs/19-Voice-Commands.md, phase 1) ─────────────

/** A pause this long after the last word ends the phrase (1a). */
export const SILENCE_MS = 1_200;
/** Never listen longer than this for one command (1a). */
export const MAX_LISTEN_MS = 8_000;
/** How much more likely the app's own words are, as SpeechRecognitionPhrase
 *  boost (0–10, roughly the natural log of the odds; 3 ≈ 20×). */
const PHRASE_BOOST = 3;

/** Session memory: this browser's recognizer refused `phrases` once, so the
 *  rest of the page's life doesn't ask it again (1c). */
let phrasesRefused = false;
/** Tests: forget what this page learned about the recognizer. */
export function resetVoiceSessionMemory(): void {
  phrasesRefused = false;
}

type PhraseCtor = new (phrase: string, boost?: number) => unknown;
function phraseCtor(): PhraseCtor | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { SpeechRecognitionPhrase?: PhraseCtor }).SpeechRecognitionPhrase ?? null;
}

export interface CommandListenCallbacks extends ListenCallbacks {
  /** Something is making sound / speaking: bump the level bars. */
  onLevel?: (level: number) => void;
  /** Does this phrase (the recognizer's ranked guesses) already name exactly
   *  one command? Then stop listening now instead of waiting for silence. */
  isComplete?: (alternatives: string[]) => boolean;
  /** The phrase is over (silence, the time limit or a second press) and the
   *  recognizer is finishing: the words so far, before the final arrives. */
  onFinishing?: (heard: string) => void;
}

export interface CommandListenOptions {
  /** The app's vocabulary, boosted where the browser supports it (1c). */
  phrases?: readonly string[];
  /** What every start in this session must obey, the phrase retry included. */
  policy: ListenPolicy;
}

/**
 * Listen for ONE command, patiently (1a). `continuous` so a pause after "um"
 * doesn't end it; the app ends it instead: SILENCE_MS after the last word, at
 * MAX_LISTEN_MS, when a final result already names a command, or on stop().
 * The phrase delivered is every final segment so far plus the current words.
 *
 * Phrases (1c): set when the browser has SpeechRecognitionPhrase. If the
 * recognizer then fails before hearing anything (for any reason but a blocked
 * mic, no speech or an abort), the same press starts again without them, and
 * the page stops offering them.
 */
export function listenForCommand(
  Ctor: RecognitionCtor,
  lang: string,
  cb: CommandListenCallbacks,
  opts: CommandListenOptions,
): { stop: () => void; abort: () => void } {
  let rec: RecognitionLike | null = null;
  let delivered = false;
  let ended = false;
  let heardAnything = false;
  let usedPhrases = false;
  let finals: string[][] = [];
  let interim = "";
  let silence: ReturnType<typeof setTimeout> | null = null;
  let max: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = () => {
    if (silence) clearTimeout(silence);
    if (max) clearTimeout(max);
    silence = max = null;
  };
  /** The phrase so far as ranked guesses: earlier segments' best guesses, then
   *  each guess for the latest segment; the words still in progress last. */
  const phrase = (): string[] => {
    const tail = interim.trim();
    if (!finals.length) return tail ? [tail] : [];
    const prefix = finals.slice(0, -1).map((f) => f[0] ?? "").join(" ");
    const lastAlts = finals[finals.length - 1]!;
    return lastAlts.map((a) => [prefix, a, tail].filter(Boolean).join(" ").trim());
  };
  const deliver = () => {
    if (delivered) return;
    delivered = true;
    clearTimers();
    const alts = phrase();
    if (alts.length) cb.onFinal(alts);
  };
  const finish = () => {
    clearTimers();
    if (!delivered && !ended) cb.onFinishing?.(phrase()[0] ?? "");
    try {
      rec?.stop();
    } catch {
      deliver();
    }
  };

  const begin = (withPhrases: boolean) => {
    // The policy is asked again here: a retry is a start like any other.
    const next = construct(Ctor, opts.policy);
    if (!next) {
      rec = null;
      delivered = true;
      ended = true;
      clearTimers();
      cb.onError("policy", "policy");
      cb.onEnd();
      return;
    }
    rec = next;
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    usedPhrases = false;
    const P = phraseCtor();
    if (withPhrases && P && opts.phrases?.length && !phrasesRefused) {
      try {
        rec.phrases = opts.phrases.map((w) => new P(w, PHRASE_BOOST));
        usedPhrases = true;
      } catch {
        phrasesRefused = true;
      }
    }
    const level = (n: number) => () => cb.onLevel?.(n);
    rec.onaudiostart = () => cb.onAudioStart?.();
    rec.onsoundstart = level(0.5);
    rec.onspeechstart = level(0.8);
    rec.onspeechend = level(0);
    rec.onresult = (e) => {
      heardAnything = true;
      let now = "";
      const fresh: string[][] = [];
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i]!;
        if (r.isFinal) {
          const alts: string[] = [];
          for (let a = 0; a < r.length; a++) alts.push(r[a]!.transcript.trim());
          fresh.push(alts);
        } else {
          now += r[0]?.transcript ?? "";
        }
      }
      finals = fresh;
      interim = now;
      cb.onLevel?.(1);
      if (delivered) return;
      const words = phrase()[0] ?? "";
      if (words) cb.onInterim?.(words);
      if (silence) clearTimeout(silence);
      silence = setTimeout(finish, SILENCE_MS);
      // A finished segment that already names one command: no need to wait.
      const lastIsFinal = e.results.length > 0 && e.results[e.results.length - 1]!.isFinal;
      if (lastIsFinal && !interim.trim() && cb.isComplete?.(phrase())) {
        deliver();
        finish();
      }
    };
    rec.onerror = (e) => {
      const kind = classifyRecognitionError(e.error, opts.policy.processLocally);
      if (usedPhrases && !heardAnything && kind !== "blocked" && kind !== "no-speech" && kind !== "aborted" && kind !== "local-unavailable") {
        // The recognizer can't take our vocabulary. Same press, without it.
        phrasesRefused = true;
        retrying = true;
        return;
      }
      // An error ends the phrase: what was half-heard before it never runs.
      delivered = true;
      clearTimers();
      cb.onError(kind, e.error);
    };
    rec.onend = () => {
      if (retrying) {
        retrying = false;
        begin(false);
        return;
      }
      if (ended) return;
      ended = true;
      deliver();
      cb.onEnd();
    };
    rec.start();
  };
  let retrying = false;

  begin(true);
  if (!ended) max = setTimeout(finish, MAX_LISTEN_MS);
  return {
    stop: () => finish(),
    // Cancel: nothing heard so far is delivered, and a pending retry dies.
    abort: () => {
      clearTimers();
      delivered = true;
      retrying = false;
      rec?.abort();
    },
  };
}
