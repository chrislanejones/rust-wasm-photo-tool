/* The posts that exist in Spanish and French, as es/<slug>.tsx and
 * fr/<slug>.tsx. A new post is published in English without waiting for this:
 * until it is listed here it keeps its one plain address, and the pages in
 * other languages link to it as English.
 *
 * To translate one: write the two bodies, add its slug here, and the compiler
 * and the build ask for the rest (translations.ts, i18n/{es,fr}/posts.ts).
 *
 * No JSX and no imports: i18n/locale.ts reads this under Node. */
export const TRANSLATED_POSTS = [
  "save-the-work-not-the-picture",
  "narrow-windows",
  "warp-the-layer-keep-the-words",
  "entropy-is-the-default",
  "offline-by-construction",
  "engine-in-a-worker",
] as const;
export type TranslatedPost = (typeof TRANSLATED_POSTS)[number];

export const isTranslatedPost = (slug: string): slug is TranslatedPost =>
  (TRANSLATED_POSTS as readonly string[]).includes(slug);
