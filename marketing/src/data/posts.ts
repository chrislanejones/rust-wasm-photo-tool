/* The blog's table of contents.
 *
 * METADATA ONLY — no JSX, no component imports, nothing that reaches for a
 * browser global. seo.ts imports this module to build the sitemap, the per-post
 * <head> and the BlogPosting graph, and seo.ts is loaded under Node by
 * scripts/prerender.mjs. Importing a post's .tsx body here would drag the whole
 * React tree into the sitemap's import graph for nothing.
 *
 * The bodies live in src/posts/<slug>.tsx and are wired to these entries by
 * src/posts/registry.tsx — the one module that knows about both halves. A post
 * with an entry here and no body in the registry fails the build rather than
 * shipping a headline over an empty page; see the registry for that check.
 *
 * Newest first. This order is the order on /blog, and the first entry is the
 * one the home page shows.
 */

import { defineCopy, formatDate, words } from "../i18n/words";
import { isTranslated, localCard, locale } from "../i18n/locale";
import { isTranslatedPost, type TranslatedPost } from "../posts/translated";

type PostTag = "engineering" | "rust" | "performance" | "privacy" | "design";

export interface Post {
  /** URL segment — the post lives at `/blog/<slug>`.
   *
   *  Treat it as permanent. It is the canonical URL, the og:url, the sitemap
   *  entry and whatever anyone pasted into a chat six months ago; renaming it
   *  breaks all four at once for a cosmetic gain. */
  slug: string;

  /** The on-page <h1>. Free to run long and to be two sentences — it is set in
   *  display type and it is the first thing read. */
  headline: string;

  /** The <title>. Keep under ~60 characters INCLUDING the " — Image Horse"
   *  suffix that `postTitle` adds, or Google truncates mid-phrase. This is
   *  separate from `headline` on purpose: the headline is written for a reader
   *  who has already landed, the title for someone scanning ten blue links. */
  title: string;

  /** The standfirst under the headline. One sentence, sets up the argument. */
  deck: string;

  /** <meta name="description">, 140–160 characters. Not a ranking factor — it
   *  is the pitch under the blue link. */
  description: string;

  /** ISO `YYYY-MM-DD`. Spec form, not display form: it goes into
   *  `<time datetime>`, the BlogPosting graph and the sitemap verbatim, and
   *  every one of those reads ISO. `fmtPostDate` turns it into prose. */
  published: string;

  /** Set only when the post is materially revised after publication — a typo
   *  fix is not a revision. It becomes `dateModified` in the article graph,
   *  and a `dateModified` that moves on every deploy is the thing that gets
   *  the whole graph distrusted. */
  updated?: string;

  /** The release this post is about, if it is about one. Shown in the dateline
   *  in mono, matching the Trail Log's version chips. */
  version?: string;

  /** One tag, for the filter on /blog. Deliberately singular: a post with four
   *  tags is a post that has not decided what it is about. */
  tag: PostTag;

  /** Files whose last commit dates this post for the sitemap's `lastmod`.
   *  Repo-relative, same contract as `Route.sources` in seo.ts — include the
   *  primary sources the post draws on, so a post whose evidence moved reads
   *  as freshly touched and one that nobody edited does not. */
  sources: string[];

  /** The post's sections, for the "In this post" index beside the article:
   *  each `<h2 id>` in the body (src/posts/<slug>.tsx), in order, with its
   *  text as written there. The body owns the headings; this is their table of
   *  contents. In dev, BlogPost checks the two still agree and says so in the
   *  console when they don't. */
  sections: readonly { id: string; title: string }[];

  /** Social card, site-relative. Falls back to the site default.
   *
   *  Left unset until the PNG is actually committed. `pnpm gen:og --posts`
   *  writes one card per post to public/og/blog/<slug>.png, after a
   *  `pnpm build` (it reads the built post for the header scene). It needs a
   *  Chromium (`pnpm exec playwright install chromium`) and is deliberately not
   *  part of `pnpm build`. Point this at "/og/blog/<slug>.png" once that file
   *  is in the repo, and not before: a route claiming a card that is not there
   *  unfurls as a broken image, which is worse than the generic one. */
  ogImage?: string;
}

export const POSTS: readonly Post[] = [
  {
    slug: "save-the-work-not-the-picture",
    headline: "Save the work, not just the picture.",
    title: "A project file that keeps your text editable",
    deck: "Image Horse now has its own save file. A .ihorse keeps every layer, mask and overlay, and the text, arrows and pins you added still as objects — and it tells you what it holds that the picture doesn't show.",
    description:
      "The .ihorse project file keeps layers, masks and editable text in one ZIP. What's inside, why it has no undo history, and how we test the round trip.",
    published: "2026-12-15",
    version: "v10.1",
    tag: "engineering",
    sections: [
      { id: "inside", title: "What’s in the file" },
      { id: "masks", title: "Two new engine calls, and no history" },
      { id: "privacy", title: "The file says what it’s holding" },
      { id: "untrusted", title: "Reading a file you didn’t write" },
      { id: "tested", title: "Tested the boring way" },
      { id: "viewer", title: "Open one without the editor" },
    ],
    sources: [
      "marketing/src/posts/save-the-work-not-the-picture.tsx",
      "docs/21-Ihorse-Project-Format.md",
      "docs/adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md",
      "app/src/lib/ihorse/format.ts",
      "e2e/ihorse-roundtrip.spec.ts",
    ],
    ogImage: "/og/blog/save-the-work-not-the-picture.png",
  },
  {
    slug: "narrow-windows",
    headline: "We counted every pixel of height. The window was too narrow.",
    title: "The editor in a narrow, tall window",
    deck: "Weeks of layout work asked how short a window could get and never how narrow. On a portrait monitor, or with the editor snapped to half a screen, the photo is what gets squeezed.",
    description:
      "We measured Image Horse in narrow and portrait windows. Snapped to half a 1080p screen the photo fills a quarter of it, and the side panel never gets narrower.",
    published: "2026-12-09",
    tag: "design",
    sections: [
      { id: "numbers", title: "Twelve windows, one photo" },
      { id: "panel", title: "The panel doesn't shrink" },
      { id: "portrait", title: "A monitor on its side" },
      { id: "half", title: "Half a screen" },
      { id: "why", title: "Why we missed it" },
      { id: "next", title: "What's next" },
    ],
    sources: [
      "marketing/src/posts/narrow-windows.tsx",
      "app/src/lib/layout.ts",
      "app/src/lib/useBreakpoint.ts",
      "app/src/components/master-bar/MasterBar.tsx",
      "e2e/master-bar-appwide-row.spec.ts",
    ],
  },
  {
    slug: "warp-the-layer-keep-the-words",
    headline: "Bend the whole layer. The words stay words.",
    title: "Warp a whole layer, keep the text editable",
    deck: "Perspective, Distort and Skew now take the whole layer — the photo, the text and the shapes — in one step, without flattening a single word. And a look at Chrome's HTML-in-Canvas trial, which is heading the same way.",
    description:
      "Perspective, Distort and Skew now warp a whole layer in one undo step, and the text and shapes stay editable. How it works, plus Chrome's HTML-in-Canvas trial.",
    published: "2026-12-02",
    version: "v9.89",
    tag: "design",
    sections: [
      { id: "target", title: "Pick a target: the layer, or one thing on it" },
      { id: "how", title: "How the words survive" },
      { id: "tested", title: "Tested the boring way" },
      { id: "chrome", title: "Meanwhile, in Chrome" },
    ],
    sources: [
      "marketing/src/posts/warp-the-layer-keep-the-words.tsx",
      "app/src/lib/perspectiveLayer.ts",
      "app/src/hooks/usePerspectiveTool.ts",
      "e2e/perspective-vector.spec.ts",
    ],
  },
  {
    slug: "entropy-is-the-default",
    headline: "We spent a month taking the file apart. It got 556 lines longer.",
    title: "Why refactoring made our biggest file bigger",
    // The first clause, up to the em dash, is what the social card prints under
    // the headline (scripts/gen-og-images.mjs). Keeping it short and whole is
    // deliberate: the previous wording put three lines of mono on the card and
    // crowded the headline into the wordmark.
    deck: "Code entropy, measured, and the ratchet that stops it. The cleanup was working and the file still grew, because features kept arriving. That part is inevitable: entropy is whack-a-mole and you do not win it. What helped was a number that is only allowed to move one way.",
    updated: "2026-10-13",
    description:
      "AppShell grew from 3,250 to 3,806 lines in the month it was being cleaned out. What code entropy looks like, and what a one-way ratchet did and did not fix.",
    published: "2026-09-28",
    version: "v9.3",
    tag: "engineering",
    // WebP, not the generator's PNG. The card is one still frame of the
    // header's own scene — `gen:og --posts` screenshots it under
    // prefers-reduced-motion, so it cannot drift from the banner — and then
    // compressed at q85: 283,413 B to 36,640 B, 88% off, with the mono
    // strapline still pixel-clean under a crop comparison. The PNG is kept
    // beside it as the source the next regeneration overwrites.
    ogImage: "/og/blog/entropy-is-the-default.webp",
    sections: [
      { id: "gravity", title: "Big files pull things in" },
      { id: "ratchet", title: "The fix was a number, not a rule" },
      { id: "up", title: "The one that went up" },
      { id: "retired", title: "And the one I took out" },
      { id: "stays", title: "What made the cleanup stick" },
      { id: "net", title: "The scoreboard" },
      { id: "see", title: "See it yourself" },
    ],
    sources: [
      "marketing/src/posts/entropy-is-the-default.tsx",
      "eslint.config.mjs",
      "scripts/guardrails.sh",
      "app/src/app/AppShell.tsx",
      "app/src/stores/useUIStore.ts",
    ],
  },
  {
    slug: "offline-by-construction",
    headline: "The hotel Wi-Fi died. The editor kept running.",
    title: "Image Horse works offline by construction",
    deck: "Why an image editor that does its work inside the tab keeps going when the Wi-Fi doesn't. The engine runs in a back room, the work is saved on the device, and the internet was only ever carrying the extras.",
    updated: "2026-10-13",
    description:
      "The engine runs in a Web Worker and your work lives in IndexedDB, so Image Horse keeps editing when the network drops. Measured on a hospital network.",
    published: "2026-09-22",
    version: "v8.85",
    tag: "engineering",
    // WebP, not the generator's PNG: this card was drawn by hand. It ships as
    // exported, uncompressed, at 49,800 bytes.
    ogImage: "/og/blog/offline-by-construction.webp",
    sections: [
      { id: "wire", title: "What the internet was ever for" },
      { id: "in-the-tab", title: "The engine lives in the tab" },
      { id: "truth", title: "The original plus the receipts" },
      { id: "hospital", title: "The hardest building to be online in" },
      { id: "last-mile", title: "The last mile: the app itself" },
      { id: "see-it", title: "See it yourself" },
    ],
    sources: [
      "marketing/src/posts/offline-by-construction.tsx",
      "docs/02-Architecture.md",
      "app/src/lib/oplogPersistence.ts",
      "docs/adr/019-opt-in-precache-service-worker.md",
      "docs/adr/049-the-service-worker-is-blocked-on-eviction-reach-not-the-precache.md",
    ],
  },
  {
    slug: "engine-in-a-worker",
    headline: "We moved the engine off the main thread. The pixels stayed put.",
    title: "Moving a Rust engine into a Web Worker",
    deck: "How Image Horse moved its Rust engine into a back room without ever sending a frame across the wall, and why the obvious way to do it is impossible.",
    updated: "2026-10-13",
    description:
      "The Rust engine behind Image Horse now runs in a Web Worker. Heavy operations blocked the UI for 129–137 ms; they block it for none. Here is what it took.",
    published: "2026-09-18",
    version: "v8.32",
    tag: "engineering",
    ogImage: "/og/blog/engine-in-a-worker.png",
    sections: [
      { id: "doors", title: "Three doors, one wall" },
      { id: "budgets", title: "Why the pixels can't make the trip" },
      { id: "canvas", title: "So the canvas moved instead" },
      { id: "one-port", title: "One line, in order" },
      { id: "truthy", title: "The IOU problem" },
      { id: "numbers", title: "The numbers" },
      { id: "stages", title: "Six stages, each one shippable" },
      { id: "see-it", title: "See it yourself" },
    ],
    sources: [
      "marketing/src/posts/engine-in-a-worker.tsx",
      "docs/adr/024-engine-in-a-worker.md",
      "docs/15.1-Engine-Worker-Feasibility.md",
    ],
  },
] as const;

/** The post for a slug, or `undefined`. Returns the miss rather than a fallback
 *  for the same reason `routeFor` does — a fallback would let a junk URL render
 *  a real post's canonical, which invites a crawler to index the junk as a
 *  duplicate of the real thing. Callers handle the miss. */
export const postFor = (slug: string): Post | undefined => POSTS.find((p) => p.slug === slug);

/** `/blog/<slug>` — the one place the URL shape is written down. */
export const postPath = (post: Post) => `/blog/${post.slug}`;

/** Display form: "September 18th, 2026".
 *
 *  Parsed off the string rather than through `new Date(iso)`, which reads a
 *  bare ISO date as UTC midnight and renders it in the reader's local zone —
 *  so anyone west of Greenwich sees a post published a day early.
 *
 *  Chris asked for this exact shape (month, ordinal day, year) on 2026-09-22,
 *  which is deliberately NOT the shape `fmtDate` in pages/Trail.tsx uses
 *  ("13 August 2026") — the two used to match on purpose; they no longer do,
 *  and that is a decision, not drift. */
const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "18" → "18th". English ordinal suffix: everything in 11–13 is "th"
 *  regardless of its last digit (the rule the mod-10 switch alone gets
 *  wrong — 11 is not "11st"). */
const ordinal = (n: number) => {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
};

export const fmtPostDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${MONTHS_FULL[parseInt(m, 10) - 1]} ${ordinal(parseInt(d, 10))}, ${y}`;
};

/* ── the same list in the other languages ───────────────────────────────────
 * The English above is the source. i18n/<language>/posts.ts has each translated
 * post's headline, title, deck, description and section headings. */

type PostsKey =
  | `${TranslatedPost}.${"headline" | "title" | "deck" | "description"}`
  | `${TranslatedPost}#${string}`
  | `tag.${"engineering" | "design"}`;

export const posts = defineCopy("posts", {
  "tag.engineering": "engineering",
  "tag.design": "design",
  ...Object.fromEntries(
    POSTS.filter((p) => isTranslatedPost(p.slug)).flatMap((p) => [
      [`${p.slug}.headline`, p.headline],
      [`${p.slug}.title`, p.title],
      [`${p.slug}.deck`, p.deck],
      [`${p.slug}.description`, p.description],
      ...p.sections.map((s) => [`${p.slug}#${s.id}`, s.title]),
    ]),
  ),
} as Record<PostsKey, string>);

/** A post in the page's language, or as it is where nobody has translated it. */
export function localPost(post: Post): Post {
  const { slug } = post;
  if (locale() === "en-US" || !isTranslatedPost(slug)) return post;
  const t = words(posts);
  return {
    ...post,
    headline: t(`${slug}.headline`),
    title: t(`${slug}.title`),
    deck: t(`${slug}.deck`),
    description: t(`${slug}.description`),
    ogImage: localCard(postPath(post)),
    sections: post.sections.map((s) => ({ id: s.id, title: t(`${slug}#${s.id}`) })),
  };
}

/** "en" on a Spanish or French page, for a post that is still in English. */
export const postLang = (post: Post): "en" | undefined =>
  (locale() === "es" || locale() === "fr") && !isTranslated(postPath(post)) ? "en" : undefined;

/** The post's tag in the page's language; one with no translation as it is. */
export const tagName = (tag: PostTag): string =>
  tag === "engineering" || tag === "design" ? words(posts)(`tag.${tag}`) : tag;

/** The day in the reader's words; the posts' own form in US English. */
export const postDay = (iso: string) =>
  locale() === "en-US" ? fmtPostDate(iso) : formatDate(iso, { day: "numeric", month: "long", year: "numeric" });
