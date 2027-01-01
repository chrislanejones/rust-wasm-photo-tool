import type { Locale } from "../../../shared/i18n/locales";

/**
 * Recordings in the page's own language (Chris, 12-31-2026: "for each blog,
 * start making the other three translations"). The US English one is the
 * post's own `<PostAudio src>`, `/audio/<slug>.mp3`; the others sit beside it
 * in `/audio/<folder>/<slug>.mp3`, read from that page's script by a voice
 * from that country: en-GB-HollieNeural, es-ES-ElviraNeural and
 * fr-FR-YvetteNeural. They are mono speech, 48 kbps at 24 kHz; the US English
 * ones are stereo.
 *
 * A narrated post missing here plays the US English recording, and the
 * Spanish and French players say it is in English. Minutes are rounded the
 * way the English ones are, so the label is right before Play is pressed.
 */
const LOCAL: Partial<Record<Locale, { folder: string; minutes: Record<string, number> }>> = {
  "en-GB": { folder: "en-gb", minutes: { "engine-in-a-worker": 18, "entropy-is-the-default": 9, "offline-by-construction": 15, "warp-the-layer-keep-the-words": 6 } },
  es: { folder: "es", minutes: { "engine-in-a-worker": 17, "entropy-is-the-default": 7, "offline-by-construction": 14, "warp-the-layer-keep-the-words": 6 } },
  fr: { folder: "fr", minutes: { "engine-in-a-worker": 18, "entropy-is-the-default": 7, "offline-by-construction": 15, "warp-the-layer-keep-the-words": 6 } },
};

export interface PostNarration {
  src: string;
  minutes: number;
  /** False when this page plays another language's recording. */
  local: boolean;
}

/** The recording a page in `lang` plays, for a post whose US English
 *  recording is `src`. */
export function narrationFor(src: string, minutes: number, lang: Locale): PostNarration {
  if (lang === "en-US") return { src, minutes, local: true };
  const slug = /^\/audio\/([^/]+)\.mp3$/.exec(src)?.[1];
  const own = LOCAL[lang];
  const length = slug ? own?.minutes[slug] : undefined;
  if (!own || length === undefined) return { src, minutes, local: false };
  return { src: `/audio/${own.folder}/${slug}.mp3`, minutes: length, local: true };
}
