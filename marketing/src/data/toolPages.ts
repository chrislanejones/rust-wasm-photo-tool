/* The tool landing pages.
 *
 * One page per job someone types into a search box — "pixelate an image",
 * "remove object from photo" — rather than one page listing every tool, which
 * is what /features already is. A person looking to blur one face is not
 * shopping for an editor, and a page that answers the question they actually
 * asked is the one worth ranking.
 *
 * The nav's mega-menu reads this file too, so a tool is described once. Before
 * this existed the menu carried its own copy of every blurb and linked to ten
 * paths that had no pages behind them — every one of those links was a 404.
 *
 * `runsOn` is not decoration. Half these tools work with the network off and
 * half need a server we pay for, and which is which is the single thing people
 * ask about this editor. It renders as a labelled row on every page.
 */

export type RunsOn = "local" | "server" | "both";

export interface ToolPage {
  /** Router path and sitemap URL. */
  slug: string;
  /** Mega-menu group this belongs to. */
  group: string;
  /** Short label, for the menu and for related-tool links. */
  label: string;
  /** The menu's one-line blurb. */
  blurb: string;
  /** <title>. Under ~60 characters or Google truncates it. */
  title: string;
  /** <meta name="description">. 140–160 characters. */
  description: string;
  /** The page's H1. Usually the phrase someone would actually search. */
  h1: string;
  /** The opening paragraph. Reused as the menu's hover-preview text. */
  lede: string;
  runsOn: RunsOn;
  /** What you can do, as a list. Concrete verbs, no adjectives. */
  does: string[];
  /** The body, in order. */
  sections: { h2: string; p: string }[];
  /** Slugs of the tools worth reading next. */
  related: string[];
  /** For a tool that runs partly on a server: what goes there. The page draws
   *  it as a dashed box beside the solid one, so the server part is never a
   *  footnote. */
  serverPart?: string;
  /** The pinned print beside the headline. `shot` is true for a screenshot of
   *  the editor, false for a sample photo. */
  image: { src: string; alt: string; shot: boolean };
}

export const TOOL_PAGES: readonly ToolPage[] = [
  {
    slug: "/photo-editor",
    group: "Enhance",
    label: "Photo editor",
    blurb: "Crop, Auto tone, brightness, contrast, twelve presets.",
    title: "Free photo editor that runs in your browser — no upload",
    description:
      "Crop and fix exposure without uploading anything. Auto picks a starting point, twelve presets preview on your photo, and every step undoes. No account needed.",
    h1: "A photo editor that never uploads your photo",
    lede: "Crop with rule-of-thirds guides, press Auto for a starting point, then fix brightness, contrast, shadows and highlights, or set levels against a live histogram. Twelve one-click presets preview on your own photo before you keep one. Every step is an undo entry, and nothing leaves your computer.",
    runsOn: "local",
    does: [
      "Crop to a ratio or freehand, with rule-of-thirds guides",
      "Auto sets brightness, contrast, shadows and highlights from the histogram",
      "Brightness, contrast, saturation, shadows and highlights",
      "Levels, against a histogram that updates as you drag",
      "Twelve presets, previewed on your photo before you commit",
      "Copy one photo's look and paste it onto the others",
      "Undo and redo every step, back to the original",
    ],
    sections: [
      {
        h2: "Why it keeps working when the network drops",
        p: "The editing itself is Rust compiled to WebAssembly, running in a worker thread in your browser. That is the whole pipeline — decode, edit, re-encode — so there is no server in the loop to be slow or to be down. Opening your first photo fetches the engine; after that the tab is the editor, export included. Starting the editor with no connection at all is still being built.",
      },
      {
        h2: "Your original is kept",
        p: "The file you opened is stored untouched in the browser's own database alongside the edit list. Reverting is not an undo stack running backwards, it is the original still being there. Closing the tab does not lose it, and clearing site data does.",
      },
    ],
    related: ["/image-compressor", "/annotate-image", "/blur-image"],
    image: {
      src: "/images/k_layers.webp",
      alt: "The editor open to Edit Layer, with Move, Resize and Add mask, and a black SUV on the canvas.",
      shot: true,
    },
  },
  {
    slug: "/image-compressor",
    group: "Enhance",
    label: "Image compressor",
    blurb: "Resize, set the quality, see the weight against Google's limit.",
    title: "Image compressor — see the size Google checks, in your browser",
    description:
      "Resize and compress on your own machine, and see what the file will weigh against Google PageSpeed's limit before you save it. WebP, JPEG, PNG or AVIF, and whole galleries at once.",
    h1: "Compress an image to the size you actually need",
    lede: "Type a size or drag Scale, set the quality, and the panel shows what the file Apply would write actually weighs — next to the limit Google PageSpeed uses for that many pixels, with Pass or Over. Or skip the sliders: Resize Image and Compress Image each apply in one click. It all runs on your own machine, and Compress All does the whole gallery in one pass.",
    runsOn: "local",
    does: [
      "Resize to the exact width and height you type, or by Scale",
      "See the real file size against Google's image limit, Pass or Over",
      "See how much smaller or bigger it is than your upload",
      "Or one click: Resize Image fits it within 2500 px, Compress Image also lowers the quality toward Google's limit",
      "Compare WebP, JPEG, PNG and AVIF before you export",
      "Or type a cap, Under 150 KB, and Export keeps the best quality whose file fits",
      "Put the file you will download next to your edit, and see what the encoder changed",
      "Compress a whole gallery in one pass, and see how much smaller it all got",
    ],
    sections: [
      {
        h2: "A real size, not a made-up score",
        p: "Google doesn't give a single image a PageSpeed score. What its image check does is compare the file's bytes to its pixels: about one byte for every six pixels, plus 4 KB. So the panel encodes the file Apply would write, measures it, and puts that number next to the limit. No guessing, and no score out of 100. If a re-save would come out bigger than the file you already have, Apply says so instead of quietly doing nothing.",
      },
      {
        h2: "Which format to pick",
        p: "The format row shows what your photo would weigh as each one, WebP first. It's a preview: Apply keeps your photo's own format, and the Export dialog opens on the one you picked. AVIF is the smallest and the slowest to encode. WebP is close behind and encodes quickly, and every browser in use now reads it. JPEG is the safe choice for anything being emailed or handed to old software. PNG only makes sense when you need transparency or the image is flat graphics rather than a photograph.",
      },
      {
        h2: "When the form says 150 KB",
        p: "Upload forms and CMSs cap a file's size, not its pixels. In Export, with one image selected, a JPEG, WebP or AVIF format and no recipe picked, switch on Limit file size and type the cap. Export finds the highest quality, from yours down to 10, whose final file, camera info included, fits. It tells you what it got, down to the byte, and Download writes that exact file, so the number you saw is the file you send. Here 1 KB is 1,000 bytes, the way those forms count. If nothing fits it says so and offers to resize instead. PNG has no quality to lower, so it is measured once: it fits, or Export suggests WebP or JPEG, a smaller image, or a cap the PNG fits under. Compare… then puts that file next to your edit: split, flip between the two, or show only what changed.",
      },
      {
        h2: "KB here, KiB in Batch",
        p: "Export's cap counts 1 KB as 1,000 bytes, because that is what an upload limit means. Batch counts in KiB and MiB, the way your file manager often does: 1 KiB is 1,024 bytes and 1 MiB is 1,048,576. Each box says which it uses, so 150 KB in Export is 150,000 bytes and 150 KiB in Batch is 153,600.",
      },
    ],
    related: ["/photo-editor", "/batch-image-editor", "/image-editor-no-upload"],
    image: {
      src: "/images/k_resize.webp",
      alt: "The editor open to Resize and Compress, with width, height, quality and a Google PageSpeed weight meter, and a grey SUV on the canvas.",
      shot: true,
    },
  },
  {
    slug: "/background-remover",
    group: "Select",
    label: "Background remover",
    blurb: "Cut the subject out cleanly. rembg, on a server.",
    title: "Background remover — cut out a subject cleanly",
    description:
      "One click lifts the subject off its background with a clean edge, including hair. It runs on a server we pay for, so it needs Pro and online features on.",
    h1: "Remove the background from a photo",
    lede: "One click and the subject is lifted off its background with a clean edge. This one runs on a server we pay for, so it needs a Pro account and online features switched on. The photo goes up and the cut-out comes back.",
    runsOn: "server",
    does: [
      "Lift a subject off its background in one click",
      "Keep a clean edge through hair and fur",
      "Export a transparent PNG or drop a new background behind it",
      "Touch up the mask by hand afterwards if the edge needs it",
    ],
    sections: [
      {
        h2: "Why this one needs a server",
        p: "The segmentation model is a few hundred megabytes. Shipping that into a browser tab would mean a download longer than the job, on every first visit, so it runs on hardware we rent instead. That is also why it is the paid tier: each run costs real money, unlike everything that runs on your own machine.",
      },
      {
        h2: "What happens to the photo",
        p: "It goes to our server and on to Replicate, which runs the model, and the cut-out comes back. It's used to make your result, and we don't train anything on it. For now our server keeps the photo and the result with the job record: a cleanup that clears them a week after the job finishes is written but not switched on yet. If that trade is not one you want to make for a particular picture, the local tools below do not make it at all.",
      },
    ],
    related: ["/remove-object-from-photo", "/photo-editor", "/image-editor-no-upload"],
    image: {
      src: "/images/s6.webp",
      alt: "The editor with its AI Tools panel open, listing Remove Background, Extract Text and Remove Object, and a white Fiat 500 on the canvas.",
      shot: true,
    },
  },
  {
    slug: "/remove-object-from-photo",
    group: "Select",
    label: "Remove an object",
    blurb: "Paint over it. Magic eraser locally; an AI pass on Pro.",
    title: "Remove an object from a photo — free, in your browser",
    description:
      "Paint over what you want gone and the Magic Eraser fills it from the surrounding pixels on your own machine, free. Pro adds an AI pass for harder cases.",
    h1: "Remove an object from a photo",
    lede: "Paint over the thing you want gone. The Magic Eraser fills it in from the surrounding pixels on your own machine, free. For harder cases, Pro adds an AI pass that runs on a server and sends back a cleaner fill.",
    runsOn: "both",
    does: [
      "Paint over anything you want removed",
      "Magic Eraser fills from surrounding pixels, on your machine, free",
      "An AI pass on Pro for busy or structured backgrounds",
      "Clone stamp by hand when you want to decide every pixel",
    ],
    sections: [
      {
        h2: "The free one, and when it is enough",
        p: "The Magic Eraser is PatchMatch running in WebAssembly: it searches the rest of the picture for patches that fit the hole and blends them in. On grass, sky, sand, carpet, water — anything without strong structure — it is genuinely hard to tell. It struggles where a straight line or a repeating pattern has to continue through the hole, because it is copying texture, not understanding the scene.",
      },
      {
        h2: "When to reach for the paid pass",
        p: "Brickwork, tiled floors, window frames, anything with geometry running through the patch. The AI pass has a model of what the scene is, so it can carry a line across the gap. It costs a server call, which is why it is on the paid tier.",
      },
    ],
    related: ["/clone-stamp", "/background-remover", "/photo-editor"],
    serverPart:
      "The AI pass sends the photo to a server and the cleaner fill comes back. It needs online features switched on and a Pro account.",
    image: {
      src: "/images/s4.webp",
      alt: "The editor with the Clone, Stamps and Emojis panel open, showing brush size, hardness and opacity, beside a photo of trainers in a flower bed.",
      shot: true,
    },
  },
  {
    slug: "/annotate-image",
    group: "Create",
    label: "Annotate an image",
    blurb: "Arrows, boxes, circles, triangles, stars, numbered pins, text bubbles, emoji.",
    title: "Annotate an image — arrows, boxes, pins and text",
    description:
      "Add arrows, boxes, numbered pins, speech bubbles, real text and emoji. Everything stays editable until export, snaps to a grid, and never leaves your machine.",
    h1: "Show exactly what you mean on a screenshot",
    lede: "Arrows, boxes, circles, diamonds, triangles, stars, numbered pins, speech bubbles, text in real typefaces, emoji, and stamps with any word (APPROVED, PAID…) that you can retype later. Turn any shape by its handle. Everything stays an object you can move, recolor or delete until you export. Snap to a nine-cell grid to line things up.",
    runsOn: "local",
    does: [
      "Arrows, boxes, circles, diamonds, triangles, lines and stars, in any color",
      "A handle to turn any shape, and a star with 3 to 12 points",
      "Numbered pins that count themselves up, and close the gap when one goes",
      "Callouts: a pin, a label and a leader line in one click",
      "Speech bubbles and real text, in real typefaces",
      "Emoji, and stamps you can move, retype and recolor",
      "Snap to a nine-cell grid so things line up",
      "Press V, Shift-click several or drag a box around them, and align, distribute or nudge them together",
      "Move, recolor or delete anything right up until export",
    ],
    sections: [
      {
        h2: "Objects, not paint",
        p: "An arrow you drew an hour ago is still an arrow. It can be dragged, recolored, resized or deleted, because annotations are kept as a list of shapes rather than burnt into the pixels. They are only flattened when you export, and the original stays untouched underneath.",
      },
      {
        h2: "One walkthrough, start to finish",
        p: "Paste a screenshot straight from the clipboard. Open Create › Pins and pick Callout: click beside the first thing to change, type a short label such as “Turn on Daily summary”, and press Enter. That is pin 1, its label and the line joining them, in one undo step. Do the same for step 2. Then pick Arrows & Diagram Shapes and drag an arrow onto the button to press, and Export saves it as PNG, JPEG, WebP or AVIF. Nothing was uploaded to a review service on the way, which matters when the screenshot has a customer's name in it.",
      },
      {
        h2: "What stays editable",
        p: "In the editor, everything does: reload the page or come back to the photo in the gallery tomorrow and the arrows, pins and labels are still objects you can move or retype, in this browser on this device. The exported PNG, JPEG, WebP or AVIF is flat. Open that file again and the marks are part of the picture, so make changes to the copy in the gallery, not to the export. An ORA export keeps the layers for another editor.",
      },
    ],
    related: ["/pixelate-image", "/clone-stamp", "/photo-editor"],
    image: {
      src: "/images/k_pins.webp",
      alt: "The editor open to Pins, set to Numbers, with a black pickup on the canvas.",
      shot: true,
    },
  },
  {
    slug: "/clone-stamp",
    group: "Create",
    label: "Clone stamp",
    blurb: "Paint one part of a photo over another.",
    title: "Clone stamp tool — paint one part of a photo over another",
    description:
      "Alt-click a source, then paint: those pixels follow your brush. Adjustable size, hardness, opacity and spacing, with a stabilizer to steady the stroke.",
    h1: "Clone stamp, in a browser tab",
    lede: "Alt-click a source point, then paint: the pixels from the source follow your brush. Adjustable size, hardness, opacity and spacing, with the Stroke Stabilizer steadying your hand.",
    runsOn: "local",
    does: [
      "Alt-click to set the source, then paint",
      "Size, hardness, opacity and spacing all adjustable",
      "Stroke Stabilizer smooths a shaky hand",
      "Each new stroke starts again from your source point",
      "Every stroke is its own undo step",
    ],
    sections: [
      {
        h2: "The tool this whole thing started as",
        p: "Image Horse was called Clone Stamp App, because that is all it was. The rest grew around it. The stamp is still the tool to reach for when you want to decide every pixel yourself rather than let a fill guess — patching a blemish, extending a wall, taking a sign off a building.",
      },
      {
        h2: "Stabilizer",
        p: "The brush tip trails the cursor on a short leash, so small hand tremors never reach the canvas and a slow deliberate stroke comes out smooth. It has levels: off for precision work, higher for long curves. It is the difference between a clean patch and a wobbly one on a trackpad.",
      },
    ],
    related: ["/remove-object-from-photo", "/annotate-image", "/photo-editor"],
    image: {
      src: "/images/k_brush.webp",
      alt: "The editor open to Brush, with color, size, opacity, hardness and Stroke Stabilizer, and a silver sports car on the canvas.",
      shot: true,
    },
  },
  {
    slug: "/pixelate-image",
    group: "Edit",
    label: "Pixelate an image",
    blurb: "Block out a face, a plate, a password.",
    title: "Pixelate an image — block out a face or a password",
    description:
      "Paint a region into blocks, or use a hard black box. Runs on your machine, and a flat export replaces the covered pixels rather than hiding them on a layer.",
    h1: "Pixelate part of a photo",
    lede: "Paint a region and it turns to blocks; choose the block size. Or use the black-box redaction for a hard cover. It happens on your computer, the original never goes anywhere, and a flat export carries the blocks, not the pixels under them.",
    runsOn: "local",
    does: [
      "Paint a region into blocks, at a block size you choose",
      "Or drop a hard black box over it",
      "Works on faces, plates, addresses, passwords, account numbers",
      "A flat export (PNG, JPEG, WebP or AVIF) has the blocks in place of the original pixels",
      "Batch › Redact covers the same spot on every photo in a set",
    ],
    sections: [
      {
        h2: "What a flat export does, and does not, do",
        p: "A cover that the person receiving the file can lift off is not a cover. A PNG, JPEG, WebP or AVIF export bakes the blocks into the pixels and writes a new file, with no layer underneath carrying the original. The untouched original stays on your machine only. Layered exports (ORA, PSD) keep layers by design, so send a flat format. Pixelation hides what is there visually; it is not a guarantee. Text under small blocks can sometimes be guessed back, so check the exported file before you send it.",
      },
      {
        h2: "Blocks or a box",
        p: "Pixelation keeps the shape of what was there, which reads better in a screenshot of a UI. A solid box says plainly that something was removed, which is usually what you want for a document. For anything sensitive, prefer the box: large enough blocks are safe, but small ones can sometimes be reversed.",
      },
    ],
    related: ["/blur-image", "/annotate-image", "/image-editor-no-upload"],
    image: {
      src: "/images/s8.webp",
      alt: "The editor with a magic-wand selection marching around the bonnet of a white Mercedes SUV.",
      shot: true,
    },
  },
  {
    slug: "/blur-image",
    group: "Edit",
    label: "Blur an image",
    blurb: "Soften a background or hide a detail.",
    title: "Blur an image — soften a background or hide a detail",
    description:
      "Brush a blur over one part of a photo or blur the whole thing with a slider. Radius and strength are yours to set, and it runs on your own machine.",
    h1: "Blur part of a photo, or all of it",
    lede: "Brush a blur over just the part you want softened, or blur the whole photo with a slider. Radius and strength are yours to set. Runs on your machine, and with a Beta switched on, on the graphics card.",
    runsOn: "local",
    does: [
      "Brush a blur over one region, freehand",
      "Or blur the whole image with a slider",
      "Set radius and strength independently",
      "Beta: the whole-image blur on the graphics card, where the browser allows it",
    ],
    sections: [
      {
        h2: "Blur is not redaction",
        p: "A light blur over text can sometimes be reversed, because the information is still in the picture, just smeared. For hiding a background or softening a distraction it is the right tool. For a password, a plate or an address, use pixelation with large blocks or a solid box instead.",
      },
      {
        h2: "On the graphics card",
        p: "Turn on Blur on the graphics card in Settings › Beta, and where the browser exposes WebGPU on real graphics hardware, the whole-image blur runs there. If anything goes wrong it falls back to the CPU, which runs the same blur with SIMD. It's a Beta because it's still being checked pixel for pixel against the CPU version. The blur brush always runs on the CPU.",
      },
    ],
    related: ["/pixelate-image", "/photo-editor", "/background-remover"],
    image: {
      src: "/images/s7.webp",
      alt: "The editor in its dark palette with the Paint panel open: brush size, opacity, hardness and Stroke Stabilizer, over a Tokyo crossing.",
      shot: true,
    },
  },
  {
    slug: "/batch-image-editor",
    group: "Batch",
    label: "Batch image editor",
    blurb: "Resize, compress, crop to one shape, stamp a logo, rename — one pass.",
    title: "Batch image editor — do one thing to a whole folder",
    description:
      "Resize, compress, crop, stamp a logo or text, and rename a whole folder of photos in one pass. Runs on your own machine and exports the lot as a ZIP.",
    h1: "Edit a whole folder of photos at once",
    lede: "Load a folder's worth of photos and do one thing to all of them: resize, compress to a size, crop to one shape, stamp a logo or text, hide the same spot on every one, rename by pattern or by what the engine sees. One pass, on your own machine, then export the lot.",
    runsOn: "local",
    does: [
      "Resize or compress every photo to the same target, then see the file savings: before, after and how much smaller",
      "Stop a long run between photos and keep everything already done",
      "Crop every photo to the same ratio, for a carousel that lines up",
      "Stamp a logo, a watermark or text across the set",
      "Redact the same spot on every photo: pixelate, blur or a solid box",
      "Strip the location, or all camera info, from every stored photo",
      "Tick the odd few as Exceptions and give them their own settings",
      "Copy one photo's look and paste it onto the rest",
      "Find look-alike photos, turned or flipped copies too, and tick the extras",
      "Rename by pattern: a counter, the date it was taken, its size or its old name",
      "Or name each file from its colors, tone and subject",
      "Export the whole set as a ZIP, or with a recipe: Article image, Product photo, Social card or your own",
    ],
    sections: [
      {
        h2: "Naming files from what is in them",
        p: "AI Rename measures each photo — its main color, light or dark, photo or screenshot, a rough subject like portrait, nature or sky — and builds a filename from that. So a folder of DSC_0431.JPG becomes dark-blue-portrait and bright-white-screenshot, which you can at least search. It runs in the engine on your machine, with no account and no per-image cost. It describes; it does not recognize. It will never tell you the photo is a golden retriever.",
      },
      {
        h2: "The few that need something different",
        p: "Every Batch tool — Crop, Resize & Compress, Redact, Logo, Text, Rename, AI Rename and Strip info — has a Main | Exceptions switch. Tick photos in the gallery, or tick Exception on the canvas, and they move to Exceptions. Crop, Resize & Compress, Redact and Strip info give them settings of their own, and one button does both groups: Crop 8 to 1:1 · 2 to 4:5. The other tools run on whichever group is showing.",
      },
      {
        h2: "See the whole set at once",
        p: "The Grid shows a page of photos at a time. Masonry shows all of them at their own shape, in columns you scroll, and zooming changes how many columns you get. Turn on Compare and tick two photos in the gallery, and every pixel that changed gets tinted.",
      },
      {
        h2: "One pass over the whole set",
        p: "Every photo is decoded, edited and re-encoded in the same worker, which means a hundred files is one job rather than a hundred round trips. Nothing uploads, so the time it takes is your machine's, not your connection's.",
      },
    ],
    related: ["/image-compressor", "/photo-editor", "/image-editor-no-upload"],
    image: {
      src: "/images/k_batch.webp",
      alt: "The editor open to Batch Resize and Compress, with six car photos in the run.",
      shot: true,
    },
  },
  {
    slug: "/image-editor-no-upload",
    group: "The principle",
    label: "No-upload image editor",
    blurb: "Your pictures stay on your computer. Here is exactly where the line is.",
    title: "Image editor with no upload — everything stays on your machine",
    description:
      "Edit photos without uploading them anywhere. The engine runs in your browser, your files stay in local storage, and every exception is named on this page.",
    h1: "An image editor with no upload",
    lede: "Your pictures stay on your computer. Most of this editor has no server in the loop at all — and the few parts that do are named here rather than buried, because that is the only version of this claim worth making.",
    runsOn: "both",
    does: [
      "Crop, compress, annotate, blur, pixelate and clone — all locally",
      "Batch-edit a folder without uploading it",
      "Keep editing and exporting if the network drops with a photo open",
      "Use it with no account at all",
    ],
    sections: [
      {
        h2: "What runs on your machine",
        p: "Everything in Enhance, Select, Create, Edit and Batch, apart from the server tools named below. The engine is Rust compiled to WebAssembly running in a worker thread, and your originals and edits live in the browser's own database on your disk. Pull the network cable with a photo open and all of it keeps working, including export. Opening the editor with no connection at all is still being built, and the In the works page tracks it.",
      },
      {
        h2: "What does not, and why",
        p: "Background removal, the AI object-removal pass, reading text out of an image and Create AI Image run on servers, because the models are hundreds of megabytes and would have to be downloaded before the first click. They are on the paid tier for the same reason: each run costs money. Signing in also adds sync and share links, and as a Beta, sending photos from your phone, which are a server by definition. Pair a phone, another Beta, works signed out: our server introduces your phone to your computer, and the photos go straight between the two without passing through it. Every one of those is optional, and the \"Everything in your browser\" switch in Settings › Security keeps every picture in the tab.",
      },
      {
        h2: "Why the distinction matters",
        p: "\"Private\" is a claim almost every editor makes and very few define. The useful question is not whether a company promises to behave, it is whether the picture was ever sent anywhere in the first place. For most of what this editor does, the answer is no — and where the answer is yes, this page says so.",
      },
    ],
    related: ["/photo-editor", "/pixelate-image", "/image-compressor"],
    serverPart:
      "Background removal, the AI object-removal pass, reading text and Create AI Image run on servers. They need online features switched on and a Pro account.",
    image: {
      src: "/images/k_shapes.webp",
      alt: "The editor open to Shapes, with corner radius, sloppiness and stroke settings, and a blue SUV on the canvas.",
      shot: true,
    },
  },
  {
    slug: "/crop-image",
    group: "Enhance",
    label: "Crop an image",
    blurb: "A frame with eight handles and thirds guides, free or locked to a ratio.",
    title: "Crop an image online, free — no upload, no account",
    description:
      "Crop a photo in your browser without uploading it. Drag a frame with rule-of-thirds guides, lock a ratio, or crop a whole folder to one shape. Free, no account.",
    h1: "Crop a photo in your browser, without uploading it",
    lede: "Drag a frame with eight handles and rule-of-thirds guides, or lock it to a ratio. The crop is done by your own computer, and every crop is a step you can undo. Got a folder to do? Crop every photo to the same shape in one pass.",
    runsOn: "local",
    does: [
      "Drag a frame with eight handles, with rule-of-thirds guides",
      "Lock the frame to a ratio, or leave it free",
      "Flip or rotate by 90° before you crop",
      "Crop every open photo to the same shape at once, in Batch",
      "Tick the odd few as Exceptions and give them a crop of their own",
      "Undo any crop, back to the original",
      "An SVG you uploaded stays an SVG, cropped the way you cropped it",
    ],
    sections: [
      {
        h2: "Cropping a whole set",
        p: "Batch › Crop gives the main group and the Exceptions a ratio each, and one press crops both. Place the frame with a nine-cell anchor, or drag each photo's own frame on the preview; the other thumbnails shade what they will lose.",
      },
      {
        h2: "Your original is kept",
        p: "The file you opened is stored untouched in the browser's own database alongside the edit list. Reverting is not an undo stack running backwards, it is the original still being there. Closing the tab does not lose it, and clearing site data does.",
      },
    ],
    related: ["/photo-editor", "/batch-image-editor", "/resize-image"],
    image: {
      src: "/images/naji.webp",
      alt: "Naji, a chestnut horse, standing in a paddock.",
      shot: false,
    },
  },
  {
    slug: "/resize-image",
    group: "Enhance",
    label: "Resize an image",
    blurb: "Type a width and height, or press once to fit within 2500 px.",
    title: "Resize an image online, free — exact size, no upload",
    description:
      "Resize a photo to the exact width and height you type, in your browser. See what the file will weigh before you apply. Free, no upload, no account.",
    h1: "Resize an image to the exact size you type",
    lede: "Type a width and height, or drag Scale, and the panel shows what the file would actually weigh before you apply. Or press Resize Image once and the photo is fitted within 2500 px a side. It all runs on your own machine.",
    runsOn: "local",
    does: [
      "Resize to the exact width and height you type, or by Scale",
      "One click: Resize Image fits the photo within 2500 px a side",
      "See what the file would weigh before you apply",
      "Compare WebP, JPEG, PNG and AVIF before you export",
      "Resize every photo in a folder to the same target, in Batch",
      "Undo a resize, back to the original",
    ],
    sections: [
      {
        h2: "It lands on the size you typed",
        p: "Resampling runs in the engine, Rust compiled to WebAssembly, and lands on the exact size you type. Image weight is measured from the file Apply would write, not estimated.",
      },
      {
        h2: "Resize first, then compress",
        p: "Resizing removes pixels; compressing lowers the quality of the ones that are left. The panel does them in that order and puts the result next to the limit Google PageSpeed uses for that many pixels, with Pass or Over.",
      },
      {
        h2: "A folder at a time",
        p: "Batch › Resize & Compress does every photo from its full-size original, one at a time. A result bigger than the stored file is never written, and Exceptions get their own size in the same pass.",
      },
    ],
    related: ["/image-compressor", "/crop-image", "/batch-image-editor"],
    image: {
      src: "/images/viper.webp",
      alt: "A red sports car parked by the beach.",
      shot: false,
    },
  },
  {
    slug: "/offline-photo-editor",
    group: "The principle",
    label: "Offline photo editor",
    blurb: "Keeps editing and exporting when the network drops.",
    title: "A photo editor that keeps working offline — Image Horse",
    description:
      "Image Horse edits on your own computer, so it keeps cropping, annotating and exporting if the network drops with a photo open. Free, no account.",
    h1: "A photo editor that keeps working when the network drops",
    // The title promises "offline"; the lede says plainly which half of that is
    // true today. A cold start with no connection is in comingSoon.ts.
    lede: "The editing is done by your own computer, so once a photo is open there is no server to wait for. Crop, annotate, compress and export with the connection gone. Starting the editor with no connection at all is still being built.",
    runsOn: "local",
    does: [
      "Keep editing and exporting if the network drops with a photo open",
      "Crop, compress, annotate, blur, pixelate and clone, all locally",
      "Batch-edit a folder without uploading it",
      "Your originals and edit history are kept in this browser",
      "Use it with no account at all",
    ],
    sections: [
      {
        h2: "Why it keeps working when the network drops",
        p: "The editing itself is Rust compiled to WebAssembly, running in a worker thread in your browser. That is the whole pipeline — decode, edit, re-encode — so there is no server in the loop to be slow or to be down. Opening your first photo fetches the engine; after that the tab is the editor, export included.",
      },
      {
        h2: "What still needs a connection",
        p: "Opening your first photo fetches the engine. Background removal and the AI pass of object removal run on a server, so they need a connection and Pro. Sync and share links need a connection too.",
      },
      {
        h2: "Not yet: starting with no connection",
        p: "Starting the editor with no connection at all is still being built. Until then, open it while you are online and leave the tab open.",
      },
    ],
    related: ["/image-editor-no-upload", "/photo-editor", "/batch-image-editor"],
    image: {
      src: "/images/k_layers.webp",
      alt: "The editor open to Edit Layer, with Move, Resize and Add mask, and a black SUV on the canvas.",
      shot: true,
    },
  },
] as const;

export const toolPageFor = (slug: string) => TOOL_PAGES.find((t) => t.slug === slug);

/** The mega-menu's groups, derived so the menu and the pages cannot disagree. */
export const TOOL_GROUPS = ["Enhance", "Select", "Create", "Edit", "Batch"].map((name) => ({
  name,
  pages: TOOL_PAGES.filter((t) => t.group === name),
}));
