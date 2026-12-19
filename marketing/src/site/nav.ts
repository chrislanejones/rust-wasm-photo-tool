/* The site's map, written once. The header's Tools and Learn panels, the
 * phone menu, the footer, /tools and /sitemap all read these lists, so a page
 * is added in one place. Every `to` here must also be a route in seo.ts. */

export type Runs = "local" | "server" | "both";

export interface ToolLink {
  to: string;
  title: string;
  /** One line, for the desktop panel. */
  desc: string;
  /** The longer card text the panel shows while this item is pointed at. */
  detail: string;
  /** Where the work happens. A server tool gets a dashed outline. */
  runs: Runs;
  /** The phone menu's square label, when the title is too long for it. */
  short?: string;
}

export interface ToolGroup {
  name: string;
  tools: ToolLink[];
}

export const TOOL_GROUPS: ToolGroup[] = [
  {
    name: "Enhance",
    tools: [
      {
        to: "/photo-editor",
        title: "Photo editor",
        desc: "Crop, Auto tone, brightness, contrast, twelve presets.",
        detail:
          "Crop with rule-of-thirds guides, press Auto for a starting point, then fix brightness, contrast, shadows and highlights, or set levels against a live histogram. Twelve one-click presets preview on your own photo before you keep one. Every step is an undo entry, and nothing leaves your computer.",
        runs: "local",
      },
      {
        to: "/image-compressor",
        title: "Image compressor",
        short: "Compress",
        desc: "Resize, set the quality, see the weight against Google's limit.",
        detail:
          "Type a size or drag Scale, set the quality, and the panel shows what the file Apply would write actually weighs — next to the limit Google PageSpeed uses for that many pixels, with Pass or Over. Or skip the sliders: Resize Image and Compress Image each apply in one click. It all runs on your own machine, and Compress All does the whole gallery in one pass.",
        runs: "local",
      },
      {
        to: "/crop-image",
        title: "Crop an image",
        short: "Crop",
        desc: "A frame with eight handles and thirds guides, free or locked to a ratio.",
        detail:
          "Drag a frame with eight handles and rule-of-thirds guides, or lock it to a ratio. The crop is done by your own computer, and every crop is a step you can undo. Got a folder to do? Crop every photo to the same shape in one pass.",
        runs: "local",
      },
      {
        to: "/resize-image",
        title: "Resize an image",
        short: "Resize",
        desc: "Type a width and height, or press once to fit within 2500 px.",
        detail:
          "Type a width and height, or drag Scale, and the panel shows what the file would actually weigh before you apply. Or press Resize Image once and the photo is fitted within 2500 px a side. It all runs on your own machine.",
        runs: "local",
      },
    ],
  },
  {
    name: "Select",
    tools: [
      {
        to: "/background-remover",
        title: "Background remover",
        short: "Remove back­ground",
        desc: "Cut the subject out cleanly. rembg, on a server.",
        detail:
          "One click and the subject is lifted off its background with a clean edge. This one runs on a server we pay for, so it needs a Pro account and online features switched on. The photo goes up and the cut-out comes back.",
        runs: "server",
      },
      {
        to: "/remove-object-from-photo",
        title: "Remove an object",
        short: "Remove object",
        desc: "Paint over it. Magic eraser locally; an AI pass on Pro.",
        detail:
          "Paint over the thing you want gone. The Magic Eraser fills it in from the surrounding pixels on your own machine, free. For harder cases, Pro adds an AI pass that runs on a server and sends back a cleaner fill.",
        runs: "both",
      },
    ],
  },
  {
    name: "Create",
    tools: [
      {
        to: "/annotate-image",
        title: "Annotate an image",
        short: "Annotate",
        desc: "Arrows, boxes, circles, triangles, stars, numbered pins, text bubbles, emoji.",
        detail:
          "Arrows, boxes, circles, diamonds, triangles, stars, numbered pins, speech bubbles, text in real typefaces, emoji, and stamps with any word (APPROVED, PAID…) that you can retype later. Turn any shape by its handle. Everything stays an object you can move, recolor or delete until you export. Snap to a nine-cell grid to line things up.",
        runs: "local",
      },
      {
        to: "/clone-stamp",
        title: "Clone stamp",
        desc: "Paint one part of a photo over another.",
        detail:
          "Alt-click a source point, then paint: the pixels from the source follow your brush. Adjustable size, hardness, opacity and spacing, with the Stroke Stabilizer steadying your hand.",
        runs: "local",
      },
    ],
  },
  {
    name: "Edit",
    tools: [
      {
        to: "/pixelate-image",
        title: "Pixelate an image",
        short: "Pixelate",
        desc: "Block out a face, a plate, a password.",
        detail:
          "Paint a region and it turns to blocks; choose the block size. Or use the black-box redaction for a hard cover. It happens on your computer, the original never goes anywhere, and a flat export carries the blocks, not the pixels under them.",
        runs: "local",
      },
      {
        to: "/blur-image",
        title: "Blur an image",
        short: "Blur",
        desc: "Soften a background or hide a detail.",
        detail:
          "Brush a blur over just the part you want softened, or blur the whole photo with a slider. Radius and strength are yours to set. Runs on your machine, and with a Beta switched on, on the graphics card.",
        runs: "local",
      },
    ],
  },
  {
    name: "Batch",
    tools: [
      {
        to: "/batch-image-editor",
        title: "Batch image editor",
        short: "Batch",
        desc: "Resize, compress, crop to one shape, stamp a logo, rename — one pass.",
        detail:
          "Load a folder's worth of photos and do one thing to all of them: resize, compress to a size, crop to one shape, stamp a logo or text, hide the same spot on every one, rename by pattern or by what the engine sees. One pass, on your own machine, then export the lot.",
        runs: "local",
      },
    ],
  },
];

export const ALL_TOOLS: ToolLink[] = TOOL_GROUPS.flatMap((g) => g.tools);

export interface LearnLink {
  to: string;
  title: string;
  desc: string;
  detail: string;
  short?: string;
}

export const LEARN: LearnLink[] = [
  {
    to: "/architecture",
    title: "Architecture",
    short: "Archi­tecture",
    desc: "One half is the editor. The other half is optional.",
    detail:
      "Two halves. One is the editor — Rust compiled to WebAssembly, running in a Web Worker on your machine, with your photos in the browser's own database. The other is a server for sign-in, sync, share links and AI passes, and the editor works with it switched off. The page draws where the line is, table by table.",
  },
  {
    to: "/blog",
    title: "Blog",
    desc: "One decision per post, with the measurements.",
    detail:
      "Longer than a changelog line. Each post takes one engineering decision — moving the engine off the main thread, keeping the editor working with no network — says what it cost, and shows the measurements behind it.",
  },
  {
    to: "/trail-log",
    title: "Trail Log",
    desc: "Every release, newest first, and the commits behind them.",
    detail:
      "Every release, newest first, with the commits behind it. Press a month to narrow the log; the year pill brings it all back. Each month opens with what it amounted to.",
  },
  {
    to: "/features",
    title: "Features",
    desc: "The whole list — engine and interface.",
    detail:
      "All the features from the repo's own list, regrouped by what you're trying to do — annotate, select, enhance, export. Each has a plain line and the engineering line underneath.",
  },
  {
    to: "/openraster",
    title: "OpenRaster (.ora)",
    short: ".ora files",
    desc: "Open a layered .psd or .ora here. Save it as PNG, PSD or .ora.",
    detail:
      "OpenRaster is the open layered format Krita, GIMP and MyPaint share. Drop a .ora on the page to see every layer, then save it as PNG, a layered PSD or a fresh .ora — all in the tab, never uploaded.",
  },
  {
    to: "/ihorse",
    title: "Project file (.ihorse)",
    short: ".ihorse files",
    desc: "Save the work, not just the picture.",
    detail:
      "A .ihorse keeps every layer, mask and color overlay, and the text, arrows and pins you added, still editable. Open the sample on the page and take it apart: hide layers, inspect a mask, pick out an object — in the tab, never uploaded.",
  },
  {
    to: "/in-the-works",
    title: "What's coming",
    short: "What’s coming",
    desc: "Being built, decided, or thought about — it says which.",
    detail:
      "What's being built, what's decided, and what's still just an idea — it says which. No dates. When something lands it moves to the Trail Log.",
  },
  {
    to: "/about",
    title: "About",
    desc: "Who builds it, and the horse.",
    detail:
      "Image Horse is one person's project, and it is named after a horse. Chris builds it. Naji, an Arabian who survived his herd and later worked as a therapy horse, lent the name.",
  },
  {
    to: "/design-system",
    title: "Design System",
    short: "Design",
    desc: "The editor's colors, typography, controls, and interaction rules.",
    detail:
      "How the editor looks and behaves, and why: both themes with their real color values, the type scale, the spacing, every shared control, how loading and errors show, and the accessibility rules each panel is held to.",
  },
];

/** The footer's columns. Shorter labels than the menu: the footer is a list. */
export const FOOTER_TOOLS: { to: string; label: string }[] = [
  { to: "/photo-editor", label: "Photo editor" },
  { to: "/image-compressor", label: "Image compressor" },
  { to: "/crop-image", label: "Crop an image" },
  { to: "/resize-image", label: "Resize an image" },
  { to: "/annotate-image", label: "Annotate an image" },
  { to: "/batch-image-editor", label: "Batch image editor" },
  { to: "/background-remover", label: "Background remover" },
  { to: "/remove-object-from-photo", label: "Remove an object" },
  { to: "/clone-stamp", label: "Clone stamp" },
  { to: "/blur-image", label: "Blur an image" },
  { to: "/pixelate-image", label: "Pixelate an image" },
  { to: "/image-editor-no-upload", label: "No-upload editor" },
  { to: "/offline-photo-editor", label: "Offline editor" },
];

export const FOOTER_FORMATS: { to: string; label: string }[] = [
  { to: "/openraster", label: "OpenRaster (.ora)" },
  { to: "/what-is-ora", label: "What is a .ora file?" },
  { to: "/ora-to-png", label: ".ora to PNG" },
  { to: "/psd-viewer", label: "PSD viewer" },
  { to: "/ora-to-psd", label: ".ora to PSD" },
  { to: "/ihorse", label: "Project file (.ihorse)" },
];

export const FOOTER_LEARN: { to: string; label: string }[] = [
  { to: "/features", label: "Features" },
  { to: "/architecture", label: "Architecture" },
  { to: "/trail-log", label: "Trail Log" },
  { to: "/in-the-works", label: "What’s coming" },
  { to: "/blog", label: "Blog" },
  { to: "/photopea-alternative", label: "vs Photopea" },
];

export const FOOTER_SITE: { to: string; label: string }[] = [
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/sitemap", label: "Site map" },
  { to: "/privacy-policy", label: "Privacy policy" },
  { to: "/terms-of-service", label: "Terms of service" },
];

/* ── the desktop Tools and Learn panels ─────────────────────────────────────
 * Three groups of four, each link an icon and a short name. The card beside
 * them shows the pointed-at page's full title and its one line, so both come
 * from the lists above wherever the page has an entry there. */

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
  label: string;
  /** What the card says while it is pointed at. */
  title: string;
  desc: string;
  icon: MenuIcon;
  runs?: Runs;
}

export interface MenuGroup {
  name: string;
  links: MenuLink[];
}

const fromTool = (to: string, label: string, icon: MenuIcon): MenuLink => {
  const t = ALL_TOOLS.find((x) => x.to === to);
  if (!t) throw new Error(`nav: no tool at ${to}`);
  return { to, label, title: t.title, desc: t.desc, icon, runs: t.runs };
};

const fromLearn = (to: string, label: string, icon: MenuIcon): MenuLink => {
  const l = LEARN.find((x) => x.to === to);
  if (!l) throw new Error(`nav: no Learn page at ${to}`);
  return { to, label, title: l.title, desc: l.desc, icon };
};

export const MENU_TOOLS: MenuGroup[] = [
  {
    name: "Edit photos",
    links: [
      fromTool("/photo-editor", "Photo editor", "sliders"),
      fromTool("/background-remover", "Remove background", "scissors"),
      fromTool("/remove-object-from-photo", "Remove object", "eraser"),
      fromTool("/clone-stamp", "Clone stamp", "stamp"),
    ],
  },
  {
    name: "Resize & export",
    links: [
      fromTool("/crop-image", "Crop", "crop"),
      fromTool("/resize-image", "Resize", "scaling"),
      fromTool("/image-compressor", "Compress", "minimize"),
      fromTool("/batch-image-editor", "Batch editor", "images"),
    ],
  },
  {
    name: "Mark up & hide",
    links: [
      fromTool("/annotate-image", "Annotate", "pen"),
      fromTool("/blur-image", "Blur", "droplets"),
      fromTool("/pixelate-image", "Pixelate", "grid"),
      {
        to: "/tools",
        label: "All tools",
        title: "All tools",
        desc: "Every tool on one page, with what it does and where it runs.",
        icon: "all",
      },
    ],
  },
];

export const MENU_LEARN: MenuGroup[] = [
  {
    name: "Explore",
    links: [
      fromLearn("/features", "Features", "all"),
      fromLearn("/blog", "Blog", "book"),
      fromLearn("/in-the-works", "What’s coming", "map"),
      fromLearn("/about", "About", "info"),
    ],
  },
  {
    name: "Inside Image Horse",
    links: [
      fromLearn("/architecture", "Architecture", "blocks"),
      fromLearn("/design-system", "Design system", "palette"),
      fromLearn("/trail-log", "Trail Log", "history"),
      fromLearn("/ihorse", "Project file (.ihorse)", "save"),
    ],
  },
  {
    name: "File formats",
    links: [
      fromLearn("/openraster", "OpenRaster (.ora)", "layers"),
      {
        to: "/psd-viewer",
        label: "PSD viewer",
        title: "PSD viewer",
        desc: "Open a Photoshop file and see its layers. Save a PNG or a .ora.",
        icon: "files",
      },
      {
        to: "/ora-to-png",
        label: ".ora to PNG",
        title: ".ora to PNG",
        desc: "Flatten a .ora to one PNG, or unpack every layer as its own.",
        icon: "file-image",
      },
      {
        to: "/ora-to-psd",
        label: ".ora to PSD",
        title: ".ora to PSD",
        desc: "A .ora into a layered PSD, with names, order and blend modes kept.",
        icon: "file-output",
      },
    ],
  },
];
