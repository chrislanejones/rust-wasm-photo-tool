/* The site's map, written once. The header's Tools and Learn panels, the
 * phone menu, the footer, /tools and /sitemap all read these lists, so a page
 * is added in one place. Every `to` here must also be a route in seo.ts.
 *
 * The words are in i18n/en-US/site.ts (`nav.<page>.…`). They are getters, read
 * as they are shown: the build renders every language in one process. Don't
 * copy one of these objects at module level. */

import { site } from "../i18n/en-US/site";
import { words } from "../i18n/words";

export type Runs = "local" | "server" | "both";

type SiteKey = keyof typeof site.messages;
const say = (key: string): string => words(site)(key as Extract<SiteKey, "nav.group.enhance">);
const has = (key: string) => key in site.messages;

/** `nav.<page>.<field>`. A field the dictionary lacks throws, and stops the build. */
function said(to: string, field: string): string {
  const key = `nav.${to.slice(1)}.${field}`;
  if (!has(key)) throw new Error(`nav: no ${key} in i18n/en-US/site.ts`);
  return say(key);
}

interface PageLink {
  to: string;
  readonly title: string;
  /** One line, for the desktop panel. */
  readonly desc: string;
  /** The longer card text the panel shows while this item is pointed at. */
  readonly detail: string;
  /** The phone menu's square label, when the title is too long for it. */
  readonly short?: string;
}
export interface ToolLink extends PageLink {
  /** Where the work happens. A server tool gets a dashed outline. */
  runs: Runs;
}
export type LearnLink = PageLink;

const page = (to: string): PageLink => ({
  to,
  get title() {
    return said(to, "title");
  },
  get desc() {
    return said(to, "desc");
  },
  get detail() {
    return said(to, "detail");
  },
  get short() {
    return has(`nav.${to.slice(1)}.short`) ? said(to, "short") : undefined;
  },
});
const tool = (to: string, runs: Runs): ToolLink => Object.assign(page(to), { runs });

export interface ToolGroup {
  id: "enhance" | "select" | "create" | "edit" | "batch";
  readonly name: string;
  tools: ToolLink[];
}
const group = (id: ToolGroup["id"], tools: ToolLink[]): ToolGroup => ({
  id,
  get name() {
    return say(`nav.group.${id}`);
  },
  tools,
});

export const TOOL_GROUPS: ToolGroup[] = [
  group("enhance", [
    tool("/photo-editor", "local"),
    tool("/image-compressor", "local"),
    tool("/crop-image", "local"),
    tool("/resize-image", "local"),
  ]),
  group("select", [
    tool("/background-remover", "server"),
    tool("/remove-object-from-photo", "both"),
  ]),
  group("create", [
    tool("/annotate-image", "local"),
    tool("/clone-stamp", "local"),
  ]),
  group("edit", [
    tool("/pixelate-image", "local"),
    tool("/blur-image", "local"),
  ]),
  group("batch", [
    tool("/batch-image-editor", "local"),
  ]),
];

export const ALL_TOOLS: ToolLink[] = TOOL_GROUPS.flatMap((g) => g.tools);

export const LEARN: LearnLink[] = [
  page("/architecture"),
  page("/blog"),
  page("/trail-log"),
  page("/features"),
  page("/openraster"),
  page("/ihorse"),
  page("/in-the-works"),
  page("/about"),
  page("/design-system"),
];

export interface FooterLink {
  to: string;
  readonly label: string;
}
const foot = (to: string): FooterLink => ({
  to,
  get label() {
    return said(to, "footer");
  },
});

/** The footer's columns. Shorter labels than the menu: the footer is a list. */
export const FOOTER_TOOLS: FooterLink[] = [
  foot("/photo-editor"),
  foot("/image-compressor"),
  foot("/crop-image"),
  foot("/resize-image"),
  foot("/annotate-image"),
  foot("/batch-image-editor"),
  foot("/background-remover"),
  foot("/remove-object-from-photo"),
  foot("/clone-stamp"),
  foot("/blur-image"),
  foot("/pixelate-image"),
  foot("/image-editor-no-upload"),
  foot("/offline-photo-editor"),
];

export const FOOTER_FORMATS: FooterLink[] = [
  foot("/openraster"),
  foot("/what-is-ora"),
  foot("/ora-to-png"),
  foot("/psd-viewer"),
  foot("/ora-to-psd"),
  foot("/ihorse"),
];

export const FOOTER_LEARN: FooterLink[] = [
  foot("/features"),
  foot("/architecture"),
  foot("/trail-log"),
  foot("/in-the-works"),
  foot("/blog"),
  foot("/photopea-alternative"),
];

export const FOOTER_SITE: FooterLink[] = [
  foot("/pricing"),
  foot("/about"),
  foot("/contact"),
  foot("/sitemap"),
  foot("/privacy-policy"),
  foot("/terms-of-service"),
];

/* ── the desktop Tools and Learn panels ─────────────────────────────────────
 * Three groups of four, each link an icon and a short name. The card beside
 * them shows the pointed-at page's full title and its one line. */

/** Which drawing a menu link carries; SiteHeader maps each to a lucide icon. */
export type MenuIcon =
  | "sliders"
  | "scissors"
  | "eraser"
  | "stamp"
  | "crop"
  | "scaling"
  | "minimize"
  | "images"
  | "pen"
  | "droplets"
  | "grid"
  | "all"
  | "book"
  | "map"
  | "info"
  | "blocks"
  | "palette"
  | "history"
  | "save"
  | "layers"
  | "files"
  | "file-image"
  | "file-output";

export interface MenuLink {
  to: string;
  /** What the link says in the panel. */
  readonly label: string;
  /** What the card says while it is pointed at. */
  readonly title: string;
  readonly desc: string;
  icon: MenuIcon;
  runs?: Runs;
}

export interface MenuGroup {
  id: string;
  readonly name: string;
  links: MenuLink[];
}

const item = (to: string, icon: MenuIcon): MenuLink => ({
  to,
  get label() {
    return said(to, "menu");
  },
  get title() {
    return said(to, "title");
  },
  get desc() {
    return said(to, "desc");
  },
  icon,
  runs: ALL_TOOLS.find((t) => t.to === to)?.runs,
});
const menu = (id: string, links: MenuLink[]): MenuGroup => ({
  id,
  get name() {
    return say(`nav.menu.${id}`);
  },
  links,
});

export const MENU_TOOLS: MenuGroup[] = [
  menu("edit", [
    item("/photo-editor", "sliders"),
    item("/background-remover", "scissors"),
    item("/remove-object-from-photo", "eraser"),
    item("/clone-stamp", "stamp"),
  ]),
  menu("resize", [
    item("/crop-image", "crop"),
    item("/resize-image", "scaling"),
    item("/image-compressor", "minimize"),
    item("/batch-image-editor", "images"),
  ]),
  menu("mark", [
    item("/annotate-image", "pen"),
    item("/blur-image", "droplets"),
    item("/pixelate-image", "grid"),
    item("/tools", "all"),
  ]),
];

export const MENU_LEARN: MenuGroup[] = [
  menu("explore", [
    item("/features", "all"),
    item("/blog", "book"),
    item("/in-the-works", "map"),
    item("/about", "info"),
  ]),
  menu("inside", [
    item("/architecture", "blocks"),
    item("/design-system", "palette"),
    item("/trail-log", "history"),
    item("/ihorse", "save"),
  ]),
  menu("formats", [
    item("/openraster", "layers"),
    item("/psd-viewer", "files"),
    item("/ora-to-png", "file-image"),
    item("/ora-to-psd", "file-output"),
  ]),
];
