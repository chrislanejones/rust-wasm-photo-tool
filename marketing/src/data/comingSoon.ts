/* The /in-the-works register, shared with the home page's "Being built now"
 * band so the two can never disagree. Rules for entries live in
 * pages/ComingSoon.tsx.
 *
 * The English is here. The translations are in i18n/{es,fr,en-GB}/comingItems.ts,
 * keyed by an entry's `id`: "transfer.name", "transfer.where", "transfer.node1.title".
 * A new entry shows in English, marked, until someone translates it.
 *
 * NOTHING CATCHES A STALE TRANSLATION. Reword an entry here and the Spanish and
 * French go on saying the old thing, so update its lines there too, or delete
 * them and the entry goes back to English. Delete them when an entry retires.
 *
 * Read the words through the functions at the bottom, while rendering. */
import { line } from "../i18n/words";

/** One box on a Beta's little diagram: where a step happens. `server` boxes
 *  are drawn dashed, the rest solid (on your machine). */
interface BetaNode {
  title: string;
  text: string;
  server?: boolean;
}

/** What /in-the-works shows when a Beta is picked. The wording follows the
 *  flag's own listing in app/src/lib/featureFlags.ts and the ADR behind it. */
export interface BetaDetail {
  /** Where the switch's feature appears in the editor once it is on. */
  where: string;
  needs: string;
  blurb: string;
  nodes: BetaNode[];
  /** What is unfinished, or the limit worth knowing. */
  catch: string;
}

export interface Entry {
  /** Never changes and never shows: the translations' key. */
  id: string;
  name: string;
  body?: string;
  /** Already behind a flag in the editor's Beta ring — you can switch it on.
   *  The value is the feature's Beta id (lib/featureFlags.ts), so "try it"
   *  opens the editor with it already on: `?beta=<id>`. */
  beta?: string;
  /** Present on every entry with a `beta`. */
  detail?: BetaDetail;
}

export interface Group {
  key: string;
  short: string;
  name: string;
  stateLabel: string;
  blurb: string;
  items: Entry[];
}

export const GROUPS: Group[] = [
  {
    key: "building",
    short: "Building",
    name: "Being built now",
    stateLabel: "building",
    blurb: "Real work, already in the repo, with a branch or a decision behind it.",
    items: [
      {
        id: "psd",
        name: "Photoshop files, in and out",
        body: "Open a .psd with its layers, and save your work as one. The plugin is built and public, and Settings → Plugins takes it from a file or a link. What is left is a real place to get it, instead of a raw file in a repo.",
      },
      {
        id: "transfer",
        name: "Send photos from your phone",
        body: "Pick photos on your phone and they wait in an Inbox in the editor's gallery until you add them. The server copy goes as soon as your computer has it. Needs sign-in on both devices. Already behind a flag.",
        beta: "transfer",
        detail: {
          where: "On the phone: Settings › Send to computer",
          needs: "Sign-in on both devices, and this switch on, on both.",
          blurb:
            "Pick photos on your phone and each one uploads as it is. They wait in an Inbox in the editor’s gallery until you add them.",
          nodes: [
            { title: "Your phone", text: "Pick photos. The phone never loads the engine." },
            {
              title: "Inbox, on our server",
              text: "Each photo waits up to 7 days and counts toward storage.",
              server: true,
            },
            { title: "Your gallery", text: "Add it, and the server copy goes." },
          ],
          catch: "Up to 50 photos, 50 MB each.",
        },
      },
      {
        id: "pair",
        name: "Pair a phone",
        body: "Scan a QR code with your phone and it connects straight to the editor on your computer, no sign-in needed. Send photos either way; our server only introduces the two and never sees a photo. Already behind a flag.",
        beta: "pair",
        detail: {
          where: "Gallery › Pair a phone",
          needs: "No sign-in. Online features on, on both devices.",
          blurb:
            "The gallery gets a Pair a phone button. It shows a QR code; scan it with your phone’s camera and the two connect directly. Then photos move either way, straight between the two.",
          nodes: [
            { title: "Your computer", text: "Shows a QR code with a 5-minute countdown." },
            { title: "Our server", text: "Only introduces the two. It never sees a photo.", server: true },
            { title: "Your phone", text: "Scan it, and photos go device to device." },
          ],
          catch: "A pairing belongs to nobody and lasts 35 minutes at most.",
        },
      },
      {
        id: "trash",
        name: "Trash for share links",
        body: "Delete a share link and it goes to a Trash in Settings › Shared, where you can bring it back at the same address. Needs sign-in. Already behind a flag.",
        beta: "trash",
        detail: {
          where: "Settings › Shared",
          needs: "Sign-in.",
          blurb:
            "Deleting a share link moves it to a Trash instead of removing it, and you can bring it back at the same address.",
          nodes: [
            { title: "You delete a link", text: "It stops working at once." },
            { title: "Trash, on our server", text: "Kept 7 days, or 30 on Pro.", server: true },
            { title: "You restore it", text: "Back at the same address." },
          ],
          catch: "Trash still counts toward your storage until it is emptied.",
        },
      },
      {
        id: "mcp",
        name: "Connect an AI app to your account",
        body: "A Settings page that shows what an app like Claude would be able to reach in your account, and what it never could. Nothing connects yet; this is the preview. Already behind a flag.",
        beta: "mcp-connector",
        detail: {
          where: "Settings › Connections",
          needs: "Nothing connects yet. This is the preview.",
          blurb:
            "A Settings page that shows what an app like Claude would be able to reach in your account, and what it never could.",
          nodes: [
            { title: "Connections page", text: "The URL to copy, and how to add it in Claude or Cursor." },
            { title: "Example prompts", text: "Ready to copy, with the access boundaries spelled out." },
            { title: "The connection itself", text: "Not available yet.", server: true },
          ],
          catch: "Signed-out visitors only see how to sign in.",
        },
      },
      {
        id: "offline",
        name: "Offline",
        body: "Open the editor with no connection at all and keep working. The engine already runs on your machine; this is the last piece that doesn't.",
      },
      {
        id: "smart-brush",
        name: "Smart Brush",
        body: "Strokes that stop at an edge. Already behind a flag.",
        beta: "smart-brush",
        detail: {
          where: "Create › Brush",
          needs: "Nothing. It runs on your machine.",
          blurb: "Paint strokes that stop at an edge instead of running over it.",
          nodes: [
            { title: "You paint", text: "An ordinary brush stroke." },
            { title: "The engine finds the edge", text: "In Rust, in your tab." },
            { title: "The stroke stops there", text: "Instead of running over it." },
          ],
          catch:
            "The engine side is tested. What nobody has judged is the feel: whether a stroke stops where you expect.",
        },
      },
      {
        id: "gpu-blur",
        name: "Blur on the graphics card",
        body: "The same blur, on the GPU where there is one. Already behind a flag.",
        beta: "gpu-blur",
        detail: {
          where: "Enhance › Adjustments › Blur",
          needs: "A machine with real graphics hardware.",
          blurb: "Runs a whole-image blur through WebGPU instead of the CPU.",
          nodes: [
            { title: "You blur a whole image", text: "Same slider as before." },
            { title: "Your graphics card", text: "Does the blur through WebGPU." },
            { title: "Any failure", text: "Falls straight back to the CPU." },
          ],
          catch: "Measured faster on one image at a time. A software adapter is refused.",
        },
      },
      {
        id: "exif",
        name: "Photo info, handled by the engine",
        body: "Camera info read, stripped and kept by the Rust engine, checked against the old way on every photo. Already behind a flag.",
        beta: "exif-rust",
        detail: {
          where: "Every export, and Settings › Security",
          needs: "Nothing. It runs on your machine.",
          blurb:
            "Reads, strips and keeps your photos’ camera info (EXIF and location) with the Rust engine instead of JavaScript.",
          nodes: [
            { title: "A photo’s camera info", text: "EXIF and location." },
            { title: "The Rust engine", text: "Reads it, strips it or keeps it." },
            { title: "Checked every time", text: "Against the old JavaScript way, on every photo." },
          ],
          catch: "If the two ever disagree you get the old result, and the difference is noted in Diagnostics.",
        },
      },
      {
        id: "pagespeed",
        name: "PageSpeed budget",
        body: "Compress All aims for the size Google actually allows each photo, instead of a flat 200 KB. Resize & Compress already shows that limit to everyone, and its Compress Image button aims for it on one photo; this brings it to the gallery's Compress All. Already behind a flag.",
        beta: "pagespeed-budget",
        detail: {
          where: "Gallery › Compress All",
          needs: "Nothing. It runs on your machine.",
          blurb:
            "Compress All aims for the size Google PageSpeed actually allows for each photo, bytes against pixels, instead of a flat 200 KB.",
          nodes: [
            { title: "Compress All", text: "One click, in the gallery." },
            { title: "A budget per photo", text: "Worked out from that photo’s own pixels." },
            { title: "Not a flat 200 KB", text: "Big photos get more room, small ones less." },
          ],
          catch: "Resize & Compress already shows that limit to everyone; this brings it to Compress All.",
        },
      },
      {
        id: "history-forks",
        name: "Keep the steps you undo",
        body: "Undo, make a different edit, and the steps you undid stay under History as a branch you can click back to. Already behind a flag.",
        beta: "history-forks",
        detail: {
          where: "Review › History",
          needs: "Nothing. It runs on your machine.",
          blurb:
            "Undo a few steps and then make a different edit, and the steps you undid are kept as a branch under History instead of thrown away.",
          nodes: [
            { title: "Undo a few steps", text: "As usual." },
            { title: "Make a different edit", text: "The old steps would normally be lost here." },
            { title: "They stay, as a branch", text: "Click one under History to go back to it." },
          ],
          catch: "Branches live in memory only, and on large photos there is often no room to keep one.",
        },
      },
      {
        id: "heic",
        name: "Open iPhone photos",
        body: "Open the .heic photos an iPhone takes. They open like any other photo, camera info and all. Already behind a flag.",
        beta: "heic-import",
        detail: {
          where: "New › Browse Files, or a drop anywhere in the editor",
          needs: "Nothing. It runs on your machine.",
          blurb:
            "Open the .heic photos an iPhone takes. They open like any other photo, camera info and all, and save as WebP.",
          nodes: [
            { title: "Pick or drop a .heic", text: "From Browse Files or a drag." },
            { title: "Decoded on your machine", text: "A 2 MB decoder downloads the first time, and only then." },
            { title: "Opens as a photo", text: "Saved as WebP, camera info kept." },
          ],
          catch: "Not yet tried on every kind of iPhone photo. Live Photos and 48 MP shots are untested.",
        },
      },
    ],
  },
  {
    key: "decided",
    short: "Decided",
    name: "Decided, waiting its turn",
    stateLabel: "decided",
    blurb: "Chosen and written down. Not started.",
    items: [
      {
        id: "typeface",
        name: "Bring your own typeface",
        body: "Upload a font and use it on your text. The editor already loads its fonts at runtime; this is the half that lets you choose one.",
      },
      {
        id: "ai-rename",
        name: "Rename a batch with a look at each photo",
        body: "AI Rename names a photo from its colors, tone and a rough subject today. This is the version that can say what is actually in it.",
      },
      { id: "blend-modes", name: "Photoshop's blend modes", body: "Multiply, screen, overlay and the rest, on real layer stacks." },
      {
        id: "voice",
        name: "Talk to it, in your own words",
        body: "Voice commands are in the editor now, as a Beta: say “zoom in” or “brush size 40” and it runs that command. This is the next half: describe the change you want, in your own words, instead of naming the command.",
      },
      {
        id: "tool-plugins",
        name: "Your own tools, plugged in",
        body: "The door is open for file formats: add a plugin in Settings and its format joins the Export dialog. A plugin that adds a tool to the toolbar is the half still to come.",
      },
    ],
  },
  {
    key: "exploring",
    short: "Exploring",
    name: "Thinking about it",
    stateLabel: "exploring",
    blurb: "Ideas with reasons behind them and no timeline.",
    items: [
      {
        id: "macros",
        name: "Record what you did, then do it to a hundred photos",
        body: "Macro recording, so an edit becomes something you can replay across a folder.",
      },
      {
        id: "version-tree",
        name: "Every version of a photo, as a tree",
        body: "Not just undo — every branch you took, kept and walkable.",
      },
      {
        id: "together",
        name: "Two people, one photo, at the same time",
        body: "The furthest thing on the list, and the one everything else is quietly building toward.",
      },
      { id: "color-blind", name: "Color-blind-safe previews" },
    ],
  },
];

/** Text, and the `lang` for the element that shows it (i18n/words.ts). */
type Line = ReturnType<typeof line>;

export const nameOf = (e: Entry): Line => line("comingItems", `${e.id}.name`, e.name);

/** The body. For a Beta it stops before "Already behind a flag.": the card's
 *  tab says that, so the translations leave it out. */
export const bodyOf = (e: Entry): Line | undefined =>
  e.body === undefined ? undefined : line("comingItems", `${e.id}.body`, e.body.replace(/ Already behind a flag\.$/, ""));

export const detailOf = (e: Entry, field: "where" | "needs" | "blurb" | "catch"): Line =>
  line("comingItems", `${e.id}.${field}`, e.detail![field]);

/** The boxes of a Beta's diagram, counted from 1 in the keys. */
export const nodesOf = (e: Entry): { title: Line; text: Line; server?: boolean }[] =>
  e.detail!.nodes.map((n, k) => ({
    title: line("comingItems", `${e.id}.node${k + 1}.title`, n.title),
    text: line("comingItems", `${e.id}.node${k + 1}.text`, n.text),
    server: n.server,
  }));

export const groupLine = (g: Group, field: "short" | "name" | "blurb"): Line =>
  line("comingItems", `group.${g.key}.${field}`, g[field]);
