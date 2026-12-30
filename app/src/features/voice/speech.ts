// ===== FILE: app/src/features/voice/speech.ts =====
// The browser's speech recognizer (Web Speech API), behind the smallest
// surface the voice feature needs: one phrase, then stop.
//
// WHAT THIS IS AND ISN'T. This is the browser's own recognizer, not the app's
// AI features: no account, no credits, nothing on our servers. Chrome and Edge
// send the audio to Google's / Microsoft's speech service to turn it into
// text; Safari uses Apple's, on the device when it can. Firefox ships no recognizer at all, so there the
// mic says so and never asks for the microphone. Photos never go anywhere —
// only the audio of the spoken command.
//
// ON THE DEVICE (docs/19 phase 3). Opt-in: with Settings' "This device only"
// on, `processLocally` is set and the audio never leaves the device. That
// click asks `available()` and runs `install()` if the pack is missing; neither
// runs anywhere else (see onDeviceAvailability).
//
// PERMISSION. Starting recognition is what makes the browser ask "Allow
// microphone?". The site's Permissions-Policy must allow `microphone=(self)`
// (vercel.json) or the browser refuses before asking. A user who clicks Block
// gets `not-allowed` from then on, and a page cannot re-ask — only the lock
// icon in the address bar can undo it.
import type { Locale } from "../../../../shared/i18n/locales";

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
  /** On-device recognition (Chrome 139+): the audio never leaves the device.
   *  Set only when `available()` said "available" (docs/19 phase 3). */
  processLocally?: boolean;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: ((e: Event) => void) | null;
}

export interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

/** What `SpeechRecognition.available()` answers for a language. */
export type OnDeviceAvailability = "available" | "downloadable" | "downloading" | "unavailable";

interface OnDeviceOptions {
  langs: string[];
  processLocally: boolean;
}

/** The constructor, with the on-device statics where the browser has them
 *  (Chrome 139+). Absent everywhere else: nothing about voice changes. */
export type RecognitionCtor = (new () => RecognitionLike) & {
  available?: (o: OnDeviceOptions) => Promise<OnDeviceAvailability>;
  install?: (o: OnDeviceOptions) => Promise<boolean>;
};

/** The browser's recognizer constructor, or null (Firefox, old browsers). */
export function getRecognitionCtor(win: unknown = typeof window === "undefined" ? undefined : window): RecognitionCtor | null {
  if (!win) return null;
  const w = win as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** What the recognizer listens for: the interface's language (ADR-126), in the
 *  browser's own variety of it (en-GB, es-MX, fr-CA) so it hears the accent.
 *  English reads only the browser's first language, as it always has. Spanish
 *  and French need a country: speech services don't take "es-419" or "es". */
export function recognitionLang(locale: Locale, browser: readonly string[]): string {
  if (locale === "es") return browser.find((l) => /^es-[a-z]{2}$/i.test(l)) ?? "es-US";
  if (locale === "fr") return browser.find((l) => /^fr-[a-z]{2}$/i.test(l)) ?? "fr-FR";
  return browser[0] && /^en(-|$)/i.test(browser[0]) ? browser[0] : "en-US";
}

/** `no-start`: the recognizer was started and never answered at all (no
 *  start, no audio, no error) within START_TIMEOUT_MS. Seen in headless
 *  Chromium (docs/day-logs/2026-12-07-voice.md); a hung speech service or a
 *  mic held by another app looks the same. */
export type VoiceErrorKind = "blocked" | "no-mic" | "no-speech" | "network" | "other" | "aborted" | "no-start";

/** The recognizer's error strings, folded to what the UI distinguishes.
 *  `audio-capture` is no working microphone (none plugged in, or another app
 *  holds it): NOT a refusal, so it never marks the mic as blocked. */
function classifyRecognitionError(error: string): VoiceErrorKind {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "blocked";
    case "audio-capture":
      return "no-mic";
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
  /** The finished phrase: the recognizer's ranked guesses, best first.
   *  `unconfirmed`: some of the words were still in progress (interim) when
   *  the phrase ended: the recognizer never confirmed them (Day 1). */
  onFinal: (alternatives: string[], info?: { unconfirmed: boolean }) => void;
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
  opts: { processLocally?: boolean } = {},
): { stop: () => void; abort: () => void } {
  const rec = new Ctor();
  rec.lang = lang;
  if (opts.processLocally) rec.processLocally = true;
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

// ── Listening for a command (docs/19-Voice-Commands.md, phase 1) ─────────────

/** A pause this long after the last word ends the phrase (1a). */
export const SILENCE_MS = 1_200;
/** Never listen longer than this for one command (1a). */
export const MAX_LISTEN_MS = 8_000;
/** After stop() or abort(), the recognizer has this long to report its end.
 *  Some builds never do (a stuck mic button); then the phrase ends without it. */
export const END_GRACE_MS = 1_500;
/** A recognizer that gives no sign of life at all (no start, no audio, no
 *  result, no error) this long after start() never will: say so, instead of
 *  "Listening…" over a dead mic for 8 s (Day 1). Armed only when the
 *  microphone is already allowed (`startTimeout` below): with an "Allow
 *  microphone?" prompt open, a slow reader must not be cut off. */
export const START_TIMEOUT_MS = 4_000;
/** A recognizer that ends on its own before anyone spoke (Safari, Chrome on a
 *  flaky connection) is started again this many times, within MAX_LISTEN_MS. */
const MAX_RESTARTS = 2;
/** How much more likely the app's own words are, as SpeechRecognitionPhrase
 *  boost (0–10, roughly the natural log of the odds; 3 ≈ 20×). */
const PHRASE_BOOST = 3;

/** Session memory: this browser's recognizer refused `phrases` once, so the
 *  rest of the page's life doesn't ask it again (1c). */
let phrasesRefused = false;
/** Session memory: what `available()` said, per language (phase 3). Asked
 *  once; a successful install updates it. */
const onDevice = new Map<string, Promise<OnDeviceAvailability | null>>();
/** Tests: forget what this page learned about the recognizer. */
export function resetVoiceSessionMemory(): void {
  phrasesRefused = false;
  onDevice.clear();
}

const onDeviceOptions = (lang: string): OnDeviceOptions => ({ langs: [lang], processLocally: true });

/**
 * Can this browser recognize `lang` on the device? Cached per page. Null when
 * the browser has no `available()` (Safari, Firefox, older Chrome). Never
 * downloads anything; that is `installOnDevice`.
 *
 * ⚠️ CALL ONLY FROM A CLICK on "This device only". In Chromium 159 (headless,
 * 12-07-2026) calling it crashed the tab, so it must never run on load or on
 * a press of the mic.
 */
export function onDeviceAvailability(Ctor: RecognitionCtor, lang: string): Promise<OnDeviceAvailability | null> {
  if (typeof Ctor.available !== "function") return Promise.resolve(null);
  let p = onDevice.get(lang);
  if (!p) {
    p = Ctor.available(onDeviceOptions(lang)).catch(() => null);
    onDevice.set(lang, p);
  }
  return p;
}

/**
 * Download the on-device language pack. Call ONLY from a click: the browser
 * requires a user gesture, and nothing is downloaded without one. True when
 * the pack is there afterwards.
 */
export async function installOnDevice(Ctor: RecognitionCtor, lang: string): Promise<boolean> {
  if (typeof Ctor.install !== "function") return false;
  let ok: boolean;
  try {
    ok = await Ctor.install(onDeviceOptions(lang));
  } catch {
    ok = false;
  }
  // Ask again next time: installed is "available", a failure may have moved it.
  onDevice.delete(lang);
  if (ok) onDevice.set(lang, Promise.resolve("available"));
  return ok;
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
  /** The end-of-phrase silence started (or started again after more words):
   *  the phrase ends in `ms` unless more is said. For the bubble's countdown. */
  onSilence?: (ms: number) => void;
  /** The recognizer ended or dropped before a word and listening starts again
   *  on its own, same press. For the bubble's "still listening". */
  onRestart?: () => void;
  /** The recognizer answered (start, audio, a result): the mic is live. Once
   *  per session. For the bubble's "Starting…" → "Listening…". */
  onStarted?: () => void;
  /** Every recognizer event and app decision, for the opt-in diagnostics
   *  (voiceDiagnostics.ts). Names only, plus the words for a result. */
  onEvent?: (type: string, detail?: string) => void;
}

/** A command session: stop (finish and deliver what was heard), abort (drop
 *  it), hold (hold to talk, 2b: listen until stop, with no silence end). */
export interface CommandListenHandle {
  stop: () => void;
  abort: () => void;
  hold: () => void;
}

export interface CommandListenOptions {
  /** The app's vocabulary, boosted where the browser supports it (1c). */
  phrases?: readonly string[];
  /** Recognize on the device (phase 3): only when `available()` said so. */
  processLocally?: boolean;
  /** Arm START_TIMEOUT_MS (Day 1). Off unless the caller knows the mic is
   *  already allowed; a session that never starts still says so at its end. */
  startTimeout?: boolean;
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
 *
 * Hold (2b): after `hold()`, a pause and a finished command no longer end
 * the phrase; only `stop()` (the release), an error or MAX_LISTEN_MS do.
 */
export function listenForCommand(
  Ctor: RecognitionCtor,
  lang: string,
  cb: CommandListenCallbacks,
  opts: CommandListenOptions = {},
): CommandListenHandle {
  let rec: RecognitionLike;
  let holding = false;
  let delivered = false;
  let ended = false;
  let heardAnything = false;
  let usedPhrases = false;
  let finals: string[][] = [];
  let interim = "";
  let silence: ReturnType<typeof setTimeout> | null = null;
  let max: ReturnType<typeof setTimeout> | null = null;
  let grace: ReturnType<typeof setTimeout> | null = null;
  /** Stopped or aborted by the app (or the user): never restart after this. */
  let stopping = false;
  /** The current recognizer reported an error (other than a phrases refusal). */
  let errored = false;
  let restarts = 0;
  const startedAt = Date.now();
  /** The recognizer has shown any sign of life (Day 1, START_TIMEOUT_MS). */
  let alive = false;
  let startTimer: ReturnType<typeof setTimeout> | null = null;
  const ev = (type: string, detail?: string) => cb.onEvent?.(type, detail);
  const markAlive = (type: string) => {
    ev(type);
    if (alive) return;
    alive = true;
    if (startTimer) clearTimeout(startTimer);
    startTimer = null;
    cb.onStarted?.();
  };

  const clearTimers = () => {
    if (silence) clearTimeout(silence);
    if (max) clearTimeout(max);
    silence = max = null;
  };
  /** The one way the session ends: once, after the last recognizer is done. */
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimers();
    if (grace) clearTimeout(grace);
    if (startTimer) clearTimeout(startTimer);
    grace = startTimer = null;
    // Ended without the recognizer ever answering, and nobody cancelled:
    // say the mic didn't start rather than closing without a word.
    if (!alive && !delivered) {
      delivered = true;
      ev("never-started");
      cb.onError("no-start", "never-started");
    }
    deliver();
    ev("session-end");
    cb.onEnd();
  };
  /** A recognizer told to stop or abort must still end the session if it
   *  never reports `end` itself: the mic must not stay "listening". */
  const armGrace = () => {
    if (ended || grace) return;
    grace = setTimeout(() => {
      ev("end-grace");
      try {
        rec.abort();
      } catch {
        // Already gone.
      }
      end();
    }, END_GRACE_MS);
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
    const unconfirmed = interim.trim() !== "";
    ev("deliver", unconfirmed ? "with unconfirmed words" : "final");
    if (alts.length) cb.onFinal(alts, { unconfirmed });
  };
  const finish = () => {
    clearTimers();
    // Stopped (by the user, silence or the time limit): a pending retry
    // without phrases must not start a new recognizer after this.
    retrying = false;
    stopping = true;
    if (ended) return;
    try {
      rec.stop();
    } catch {
      end();
      return;
    }
    // A recognizer that never reports its end must not leave the mic
    // "listening" with nothing able to stop it.
    armGrace();
  };

  const begin = (withPhrases: boolean) => {
    errored = false;
    rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    if (opts.processLocally) rec.processLocally = true;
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
    const level = (type: string, n: number) => () => {
      markAlive(type);
      cb.onLevel?.(n);
    };
    rec.onstart = () => markAlive("start");
    rec.onaudiostart = () => {
      markAlive("audiostart");
      cb.onAudioStart?.();
    };
    rec.onsoundstart = level("soundstart", 0.5);
    rec.onspeechstart = level("speechstart", 0.8);
    rec.onspeechend = level("speechend", 0);
    rec.onresult = (e) => {
      markAlive("result");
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
      ev(fresh.length && !now ? "result-final" : "result-interim", phrase()[0]);
      cb.onLevel?.(1);
      if (delivered) return;
      const words = phrase()[0] ?? "";
      if (words) cb.onInterim?.(words);
      // Held: the release ends it, not a pause or a finished command.
      if (holding) return;
      if (silence) clearTimeout(silence);
      silence = setTimeout(() => {
        ev("silence");
        finish();
      }, SILENCE_MS);
      cb.onSilence?.(SILENCE_MS);
      // A finished segment that already names one command: no need to wait.
      const lastIsFinal = e.results.length > 0 && e.results[e.results.length - 1]!.isFinal;
      if (lastIsFinal && !interim.trim() && cb.isComplete?.(phrase())) {
        deliver();
        finish();
      }
    };
    rec.onerror = (e) => {
      markAlive("error");
      ev("error-kind", e.error);
      const kind = classifyRecognitionError(e.error);
      if (usedPhrases && !heardAnything && kind !== "blocked" && kind !== "no-speech" && kind !== "aborted") {
        // The recognizer can't take our vocabulary. Same press, without it.
        phrasesRefused = true;
        retrying = true;
        return;
      }
      if (delivered || ended) return;
      // Nothing heard yet and time left: a no-speech or dropped-connection
      // error from one recognizer isn't the end of the press. Start again.
      if (
        !stopping &&
        !heardAnything &&
        restarts < MAX_RESTARTS &&
        (kind === "no-speech" || kind === "network") &&
        Date.now() - startedAt < MAX_LISTEN_MS - SILENCE_MS
      ) {
        restarting = true;
        return;
      }
      // An error ends the phrase: what was half-heard before it never runs.
      errored = true;
      delivered = true;
      clearTimers();
      cb.onError(kind, e.error);
    };
    rec.onend = () => {
      ev("end");
      if (ended) return;
      if (retrying) {
        retrying = false;
        begin(false);
        return;
      }
      // Ended on its own before a word, with time left (Safari stops after a
      // short silence; Chrome after a no-speech): listen again, same press.
      const early = !stopping && !heardAnything && !errored && !delivered;
      if (
        (restarting || early) &&
        !stopping &&
        restarts < MAX_RESTARTS &&
        Date.now() - startedAt < MAX_LISTEN_MS - SILENCE_MS
      ) {
        restarting = false;
        restarts++;
        ev("restart", String(restarts));
        cb.onRestart?.();
        begin(true);
        return;
      }
      restarting = false;
      end();
    };
    // No sign of life at all in START_TIMEOUT_MS: the mic never started.
    // Armed once, for the first recognizer; a restart has already answered.
    if (opts.startTimeout && !alive && !startTimer) {
      startTimer = setTimeout(() => {
        startTimer = null;
        // Already stopping (✕, the pencil, Stop): not a failed start. A Stop
        // with no answer still reports it, through the grace timer's end().
        if (alive || ended || stopping) return;
        ev("start-timeout");
        // Like an error: nothing half-heard runs, and no restart follows.
        delivered = true;
        stopping = true;
        retrying = restarting = false;
        clearTimers();
        cb.onError("no-start", "start-timeout");
        try {
          rec.abort();
        } catch {
          // Already gone.
        }
        end();
      }, START_TIMEOUT_MS);
    }
    try {
      ev("start-called", withPhrases && usedPhrases ? "with phrases" : undefined);
      rec.start();
    } catch (err) {
      // InvalidStateError (already started) or a recognizer that can't start
      // at all: say so and end, instead of a mic stuck on "listening".
      if (!delivered) {
        delivered = true;
        clearTimers();
        cb.onError("other", err instanceof Error ? err.name : "start-failed");
      }
      end();
    }
  };
  let retrying = false;
  let restarting = false;

  begin(true);
  max = setTimeout(() => {
    ev("max-time");
    finish();
  }, MAX_LISTEN_MS);
  return {
    stop: () => {
      ev("stop");
      finish();
    },
    hold: () => {
      holding = true;
      if (silence) clearTimeout(silence);
      silence = null;
    },
    abort: () => {
      ev("abort");
      clearTimers();
      delivered = true;
      stopping = true;
      // Canceled: never let the refused recognizer's end start the retry.
      retrying = false;
      restarting = false;
      try {
        rec.abort();
      } catch {
        end();
        return;
      }
      // Day 1: a recognizer that never reports its end after an abort left
      // the mic "listening" until the next press. End it ourselves.
      armGrace();
    },
  };
}
