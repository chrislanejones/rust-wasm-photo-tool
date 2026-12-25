/* The home page's time machine — one capture per stop, oldest first.
 *
 * Every frame is a real screenshot recovered from GitHub, and `href` points at
 * the commit it came out of, so each claim on this page is checkable in one
 * click. Six stops come out of this repo's own history (three of the files were
 * deleted along the way — v8.55 swept ~1.8 MB of superseded heroes — which is
 * why they are addressed by commit rather than by tag), and the two oldest come
 * from the apps this one grew out of: the same project, two names ago.
 *
 * ── why the files are re-served from /shots rather than hot-linked ──────────
 * Three reasons, all load-bearing. The site's CSP is `img-src 'self' data:`
 * (vercel.json), so a raw.githubusercontent URL would be a policy violation the
 * day the report-only header is enforced. A second host in the middle of the
 * hero is a second connection and a second thing that can be down. And GitHub's
 * raw URLs are not a contract — a moved tag or a repo turned private breaks
 * every frame at once. The pictures are ours; the provenance is the link.
 *
 * ── the size budget ────────────────────────────────────────────────────────
 * ~600 KB for the seven historical frames, and the page downloads NONE of it
 * until someone reaches for the rail (the history band in pages/Home.tsx). Already-WebP captures
 * were copied byte-for-byte rather than re-encoded — a round trip through a
 * second encoder cost quality and ADDED ~15% to every one of them. Only the two
 * that weren't WebP were converted, and only the two over 1600px were scaled.
 *
 * Hand-maintained, and deliberately not generated: only a person can say which
 * frame is worth a stop and what actually changed between two of them.
 */

import type { home } from "../i18n/en-US/home";

/** One numbered callout drawn over a capture.
 *
 *  Every coordinate is in the capture's OWN pixels — the same `width` × `height`
 *  as its Shot — so a box can be checked or nudged by opening the image in any
 *  editor and reading the cursor position. The home page maps them onto the
 *  letterboxed frame at render time; nothing here knows how big the frame is. */
export interface ShotAnnotation {
  /** The number on the pin. */
  n: number;
  /** A rounded highlight box, an ellipse, or a dashed vertical rule (w: 0). */
  shape: "box" | "ellipse" | "line";
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where the pin and its label sit — the label's top-left corner. */
  lx: number;
  ly: number;
  /** Hang the label ABOVE (lx, ly) instead of below it, for a callout near the
   *  bottom edge that would otherwise run off the frame. */
  up?: boolean;
  /** Its words: a bold lead-in and the rest of the sentence. */
  say: Extract<keyof typeof home.messages, `shot.${string}.callout.${string}`>;
}

export interface Shot {
  /** Its words in the `home` dictionary: `shot.<id>.note`, what this stop shows
   *  in one sentence, present tense; `shot.<id>.alt`, spoken only while this
   *  frame is the current one. */
  id: "tanstack" | "yetAnother" | "rustWasm" | "cloneReview" | "textBubble" | "aiTools" | "stabilizer" | "august" | "september" | "october" | "batch";
  /** Served from /public/shots. */
  src: string;
  /** The file's own pixels — not the box it's drawn in, which is fixed in CSS. */
  width: number;
  height: number;
  /** ISO, so the run can't be re-ordered by accident. */
  date: string;
  /** How the stamp reads: "18 Mar 2026". */
  dateLabel: string;
  /** The commit on GitHub this capture came out of. */
  href: string;
  /** What that link says. A tag when the stop has one, else the short SHA. */
  sourceLabel: string;
  /** Smaller encodes of the same capture, where they exist. `src` remains
   *  the largest size and the fallback. */
  srcSet?: string;
  /** Numbered callouts for this frame, if it has any. */
  annotations?: ShotAnnotation[];
}

const REPO = "https://github.com/chrislanejones/rust-wasm-photo-tool/commit";

export const SHOTS: Shot[] = [
  {
    id: "tanstack",
    src: "/shots/2025-08-tanstack.webp",
    width: 1491,
    height: 1056,
    date: "2025-08-29",
    dateLabel: "Aug 29, 2025",
    href: "https://github.com/chrislanejones/multi-image-compress-and-edit/commit/28088f6ec093794be2b6064e936f6ed4a42415d3",
    sourceLabel: "multi-image-compress-and-edit",
  },
  {
    id: "yetAnother",
    src: "/shots/2026-01-yet-another.webp",
    width: 1461,
    height: 1106,
    date: "2026-01-28",
    dateLabel: "Jan 28, 2026",
    href: "https://github.com/chrislanejones/yet-another-image-app/commit/bbf175815e6cdcd56e58a194922aab12e271c480",
    sourceLabel: "yet-another-image-app",
  },
  {
    id: "rustWasm",
    src: "/shots/2026-03-rust-wasm.webp",
    width: 900,
    height: 646,
    date: "2026-03-18",
    dateLabel: "Mar 18, 2026",
    href: `${REPO}/c3c4b5ca0b820b24702475b7da6ec29656e0c74e`,
    sourceLabel: "c3c4b5c",
  },
  {
    id: "cloneReview",
    src: "/shots/2026-06-clone-review.webp",
    width: 860,
    height: 515,
    date: "2026-06-16",
    dateLabel: "Jun 16, 2026",
    href: `${REPO}/78af2e6cbfa609cb56a975f7f0762b7fc5da0ea6`,
    sourceLabel: "78af2e6",
  },
  {
    id: "textBubble",
    src: "/shots/2026-06-text-bubble.webp",
    width: 900,
    height: 540,
    date: "2026-06-23",
    dateLabel: "Jun 23, 2026",
    href: `${REPO}/bc50e80e6c9b06611baff5f8b415c3717becb88c`,
    sourceLabel: "bc50e80",
  },
  {
    id: "aiTools",
    src: "/shots/2026-07-ai-tools.webp",
    width: 1600,
    height: 955,
    date: "2026-07-17",
    dateLabel: "Jul 17, 2026",
    href: `${REPO}/035db9e7875e01d3dc3ed6adfd7e395c2af353c0`,
    sourceLabel: "v7.36",
    annotations: [
      { n: 1, shape: "box", x: 1352, y: 142, w: 240, h: 262, lx: 880, ly: 148, say: "shot.aiTools.callout.history" },
    ],
  },
  {
    id: "stabilizer",
    src: "/shots/2026-07-paint-stabilizer.webp",
    width: 1600,
    height: 992,
    date: "2026-07-27",
    dateLabel: "Jul 27, 2026",
    href: `${REPO}/767d42af15d9f3d7a5517af54fcea04adf0f435c`,
    sourceLabel: "v7.54",
    annotations: [
      { n: 1, shape: "box", x: 16, y: 578, w: 202, h: 86, lx: 232, ly: 580, say: "shot.stabilizer.callout.stabilizer" },
    ],
  },
  {
    id: "august",
    src: "/IH-Hero-Image-August-2026.webp",
    width: 2048,
    height: 1219,
    date: "2026-08-06",
    dateLabel: "Aug 6, 2026",
    href: `${REPO}/4cd90e1bc9fe95375625580af0ff386954a75c2a`,
    sourceLabel: "4cd90e1",
    annotations: [
      { n: 1, shape: "box", x: 926, y: 588, w: 566, h: 124, lx: 926, ly: 578, up: true, say: "shot.august.callout.wand" },
    ],
  },
  {
    id: "september",
    src: "/IH-Hero-Image-September-2026.webp",
    width: 2000,
    height: 1198,
    date: "2026-09-17",
    dateLabel: "Sep 17, 2026",
    href: `${REPO}/cb614652ff77ab3e7a49d51b13455709540da7d3`,
    sourceLabel: "v8.79",
    annotations: [
      { n: 1, shape: "line", x: 1061, y: 280, w: 0, h: 610, lx: 1160, ly: 196, say: "shot.september.callout.compare" },
      { n: 2, shape: "ellipse", x: 1004, y: 936, w: 188, h: 56, lx: 1204, ly: 944, say: "shot.september.callout.compress" },
      { n: 3, shape: "box", x: 644, y: 1004, w: 68, h: 34, lx: 724, ly: 1044, say: "shot.september.callout.saved" },
    ],
  },
  {
    id: "october",
    src: "/IH-Hero-Image-October-2026.webp",
    srcSet:
      "/IH-Hero-Image-October-2026-800w.webp 800w, /IH-Hero-Image-October-2026-1200w.webp 1200w, /IH-Hero-Image-October-2026.webp 2000w",
    width: 2000,
    height: 1190,
    date: "2026-10-31",
    dateLabel: "Oct 31, 2026",
    href: `${REPO}/f8af8114e2b1bc06728c37202021575c58cd5cda`,
    sourceLabel: "v9.48",
    annotations: [
      { n: 1, shape: "box", x: 20, y: 286, w: 288, h: 450, lx: 322, ly: 292, say: "shot.october.callout.presets" },
      { n: 2, shape: "box", x: 22, y: 796, w: 286, h: 308, lx: 322, ly: 800, say: "shot.october.callout.histogram" },
      { n: 3, shape: "ellipse", x: 1196, y: 934, w: 132, h: 52, lx: 1196, ly: 996, say: "shot.october.callout.select" },
    ],
  },
  {
    id: "batch",
    src: "/images/tour-batch.webp",
    width: 2000,
    height: 1200,
    date: "2026-12-14",
    dateLabel: "Dec 14, 2026",
    href: "https://github.com/chrislanejones/rust-wasm-photo-tool/blob/master/docs/qc/qc-1214.md",
    sourceLabel: "v10.0",
    annotations: [
      { n: 1, shape: "box", x: 26, y: 364, w: 296, h: 60, lx: 26, ly: 436, say: "shot.batch.callout.groups" },
      { n: 2, shape: "ellipse", x: 1094, y: 342, w: 142, h: 52, lx: 1094, ly: 404, say: "shot.batch.callout.exception" },
    ],
  },
];
