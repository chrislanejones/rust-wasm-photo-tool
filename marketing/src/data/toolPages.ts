/* The tool landing pages.
 *
 * One page per job someone types into a search box — "pixelate an image",
 * "remove object from photo" — rather than one page listing every tool, which
 * is what /features already is. A person looking to blur one face is not
 * shopping for an editor, and a page that answers the question they actually
 * asked is the one worth ranking.
 *
 * Here is each page's shape. Its words are in i18n/en-US/toolPages.ts, and its
 * label, summary and opening paragraph are the menu's (site.ts), so a tool is
 * described once.
 *
 * `runsOn` is not decoration. Half these tools work with the network off and
 * half need a server we pay for, and which is which is the single thing people
 * ask about this editor. It renders as a labelled row on every page.
 */

import type { ToolGroup } from "../site/nav";

export type RunsOn = "local" | "server" | "both";

export interface ToolPage {
  /** Router path and sitemap URL. */
  slug: string;
  /** The menu's group, or "principle" for the two pages about where photos go. */
  group: ToolGroup["id"] | "principle";
  runsOn: RunsOn;
  /** How many `<page>.does.N` lines: what you can do. Concrete verbs, no adjectives. */
  does: number;
  /** How many `<page>.part.N` sections: the body, in order. */
  parts: number;
  /** Slugs of the tools worth reading next. */
  related: string[];
  /** For a tool that runs partly on a server: `<page>.server` says what goes
   *  there. The page draws it as a dashed box beside the solid one, so the
   *  server part is never a footnote. */
  serverPart?: true;
  /** The pinned print beside the headline. `shot` is true for a screenshot of
   *  the editor, false for a sample photo. */
  image: { src: string; shot: boolean };
}

export const TOOL_PAGES: readonly ToolPage[] = [
  {
    slug: "/photo-editor",
    group: "enhance",
    runsOn: "local",
    does: 7,
    parts: 2,
    related: ["/image-compressor", "/annotate-image", "/blur-image"],
    image: { src: "/images/tour-layers.webp", shot: true },
  },
  {
    slug: "/image-compressor",
    group: "enhance",
    runsOn: "local",
    does: 8,
    parts: 4,
    related: ["/photo-editor", "/batch-image-editor", "/image-editor-no-upload"],
    image: { src: "/images/tour-resize.webp", shot: true },
  },
  {
    slug: "/background-remover",
    group: "select",
    runsOn: "server",
    does: 4,
    parts: 2,
    related: ["/remove-object-from-photo", "/photo-editor", "/image-editor-no-upload"],
    image: { src: "/images/s6.webp", shot: true },
  },
  {
    slug: "/remove-object-from-photo",
    group: "select",
    runsOn: "both",
    does: 4,
    parts: 2,
    related: ["/clone-stamp", "/background-remover", "/photo-editor"],
    serverPart: true,
    image: { src: "/images/s6.webp", shot: true },
  },
  {
    slug: "/annotate-image",
    group: "create",
    runsOn: "local",
    does: 9,
    parts: 3,
    related: ["/pixelate-image", "/clone-stamp", "/photo-editor"],
    image: { src: "/images/tour-pins.webp", shot: true },
  },
  {
    slug: "/clone-stamp",
    group: "create",
    runsOn: "local",
    does: 5,
    parts: 2,
    related: ["/remove-object-from-photo", "/annotate-image", "/photo-editor"],
    image: { src: "/images/tour-brush.webp", shot: true },
  },
  {
    slug: "/pixelate-image",
    group: "edit",
    runsOn: "local",
    does: 5,
    parts: 2,
    related: ["/blur-image", "/annotate-image", "/image-editor-no-upload"],
    image: { src: "/images/tour-wand.webp", shot: true },
  },
  {
    slug: "/blur-image",
    group: "edit",
    runsOn: "local",
    does: 4,
    parts: 2,
    related: ["/pixelate-image", "/photo-editor", "/background-remover"],
    image: { src: "/images/s7.webp", shot: true },
  },
  {
    slug: "/batch-image-editor",
    group: "batch",
    runsOn: "local",
    does: 12,
    parts: 4,
    related: ["/image-compressor", "/photo-editor", "/image-editor-no-upload"],
    image: { src: "/images/tour-batch.webp", shot: true },
  },
  {
    slug: "/image-editor-no-upload",
    group: "principle",
    runsOn: "both",
    does: 4,
    parts: 3,
    related: ["/photo-editor", "/pixelate-image", "/image-compressor"],
    serverPart: true,
    image: { src: "/images/tour-shapes.webp", shot: true },
  },
  {
    slug: "/crop-image",
    group: "enhance",
    runsOn: "local",
    does: 7,
    parts: 2,
    related: ["/photo-editor", "/batch-image-editor", "/resize-image"],
    image: { src: "/images/naji.webp", shot: false },
  },
  {
    slug: "/resize-image",
    group: "enhance",
    runsOn: "local",
    does: 6,
    parts: 3,
    related: ["/image-compressor", "/crop-image", "/batch-image-editor"],
    image: { src: "/images/viper.webp", shot: false },
  },
  {
    slug: "/offline-photo-editor",
    group: "principle",
    runsOn: "local",
    does: 5,
    parts: 3,
    related: ["/image-editor-no-upload", "/photo-editor", "/batch-image-editor"],
    image: { src: "/images/tour-layers.webp", shot: true },
  },
];

export const toolPageFor = (slug: string) => TOOL_PAGES.find((t) => t.slug === slug);
