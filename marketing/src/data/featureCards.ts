/* The /features cards — hand-maintained, keyed by the GENERATED feature name.
 *
 * features.ts is regenerated from docs/04-Features.md and carries each feature's
 * name and its engineering line. It does not carry what the card grid needs on
 * top: which of eight "what are you trying to do" groups a feature sits in, a
 * shorter display name, a plain-language line for someone who has never heard
 * of WASM, and the engineering line trimmed to fit a card. Those came from the
 * Features v2 design and have no source in the repo docs, so they live here.
 *
 * The page iterates features.ts, not this file. So the count is always the
 * real one: a feature added to docs/04-Features.md without an entry here still
 * renders, in "Under the hood", with its own name and its full repo line. An
 * entry here whose key no longer matches a generated name renders nothing —
 * `unmatchedCardKeys` lists those so a rename in the docs is easy to spot.
 *
 * The English is here, because releases edit it. A card's title and plain line
 * are translated in i18n/{es,fr,en-GB}/featureCards.ts, by feature slug; one
 * with no translation yet shows in English. The engineering line stays English.
 */

import { FEATURES } from "./features";

export type CardGroupKey =
  | "annotate"
  | "select"
  | "enhance"
  | "edit"
  | "layers"
  | "export"
  | "privacy"
  | "hood";

// Order and names lead with the three jobs people bring (mark up a
// screenshot, edit a photo, get files ready to send). Keys are unchanged, so
// filters, card anchors and the counts beside each group stay as they were.
// Each group's name and blurb are in i18n/en-US/features.ts (`group.<key>.…`).
const CARD_GROUPS: CardGroupKey[] = ["annotate", "enhance", "export", "select", "edit", "layers", "privacy", "hood"];

interface CardCopy {
  group: CardGroupKey;
  /** Display name; the generated name is often longer. */
  title: string;
  plain: string;
  detail: string;
}

/** Keyed by the exact `name` in features.ts. Order within a group follows this
 *  object, which follows the design. */
const CARD_COPY: Record<string, CardCopy> = {
  // ── Annotate ─────────────────────────────────────────────────────────
  "Brush": {
    group: "annotate",
    title: "Brush",
    plain: "Freehand painting with size, color and opacity. Right-click the canvas for a small menu with the brush's own settings, right where you're working.",
    detail: "WASM paint_dab + paint_stroke_to; Create → Brush, with Pen and Blur Brush as sibling sub-tools. The size, hardness and opacity presets are little pictures of what they do, not bare numbers. The right-click menu works the same for Pen, Clone Stamp, Blur Brush and Eraser.",
  },
  "Pen (Vector Paths)": {
    group: "annotate",
    title: "Pen (Vector Paths)",
    plain:
      "Click for corners, drag for curves, and reshape any point afterwards. Optionally fill the inside.",
    detail:
      "Bézier pen; Enter closes, Esc finishes open. Committed paths stay editable and round-trip through history, reload and sync as a kind-7 ShapeAnnotation.",
  },
  "Arrows & Diagram Shapes": {
    group: "annotate",
    title: "Arrows & Diagram Shapes",
    plain:
      "Arrows, plus thirty flowchart and diagram shapes — terminator, document, database, cloud, callout, block arrows and more — that fill, turn and go hand-drawn like any other shape.",
    detail:
      "Kinds 11–40, each a short program in the unit square (src/diagram.rs) flattened to one outline plus detail strokes, so stroke, fill, rotation and sloppiness all just work. Create → Arrows & Shapes.",
  },
  "Fast drags are never dropped": {
    group: "annotate",
    title: "Fast drags land",
    plain: "Draw thirty shapes as fast as you can and you get thirty shapes.",
    detail:
      "A press is recorded instantly and its moves buffered while the engine hit-tests, then replayed in order (lib/pressQueue.ts). It used to land 19–24 of 30.",
  },
  "One header row on every second-step dialog": {
    group: "hood",
    title: "One dialog header",
    plain: "Back on the left, the title in the middle, close on the right — in every dialog that has a second step.",
    detail: "One PaneHeader, a 1fr auto 1fr grid, so the title stays centered; Back and close are the same 24px button.",
  },
  "Sign in from Settings": {
    group: "privacy",
    title: "Sign in from Settings",
    plain: "A Sign in button on the right of the Settings footer, not just a small icon in the top bar.",
    detail: "Clerk's SignInButton; signed in, the same spot shows your avatar.",
  },
  Shapes: {
    group: "annotate",
    title: "Shapes",
    plain:
      "Rectangles, circles, lines, diamonds, triangles and stars — firm, or hand-drawn with the Sloppiness slider. Pick how many points the star has — arrow keys change the focused Points slider one point at a time — and turn any shape by its handle.",
    detail:
      "Rendered in WASM; Create → Shapes, with Arrow and Pins as their own sub-tools. Rotation is an angle beside the upright box, so a turned shape stays crisp and keeps its fill; Shift snaps to 15°. Corner Radius rounds the rectangle, diamond, triangle and star; hold Alt over it to round one corner at a time.",
  },
  "Fill Color and Stroke": {
    group: "annotate",
    title: "Fill Color and Stroke",
    plain:
      "A new shape starts filled red, with no outline. A white shape on a white canvas was invisible. Hold Alt over the swatches, or click the Opacity %, and they become that color from 100% down to 0%. Tap Ctrl and they become Tints & Shades: your color, lighter along the top row and darker along the bottom.",
    detail:
      "Every swatch row is seven across and two rows tall, with gray and brown in the mix now. The row's + opens Edit swatches: take a color off, add the one you picked, or Reset to the site colors, then OK. Your palette stays on this device. The checkerboard swatch is transparent, and a shape with no stroke given a transparent fill gets a stroke, so it can't vanish. The outline lives under Stroke, which starts at None. Diagram shapes can still fill with a gradient or the photo underneath pixelated.",
  },
  Text: {
    group: "annotate",
    title: "Text",
    plain:
      "Click to place text in a real typeface, size, weight and color. Normal or Bold sits right beside the font, and a 50% color stays 50% in the export. Your last 8 texts are one click away.",
    detail:
      "Liberation Sans, Serif and Mono (SIL OFL 1.1), regular and bold, handed to the engine at runtime (register_font).",
  },
  "Text Shadow": {
    group: "annotate",
    title: "Text Shadow",
    plain: "A soft drop shadow behind the words, the box, or both.",
    detail:
      "Shared color / opacity / offset / blur; offset + box-blurred silhouette rendered in Rust, tile grown so Align sees it.",
  },
  "Text Stroke": {
    group: "annotate",
    title: "Text Stroke",
    plain: "An outline around the letters, 0 to 20 px, with its own color and opacity.",
    detail:
      "Drawn in Rust outside the glyphs (outline_glyphs), so a thick stroke never thins the type and the letters never move. Op log v15.",
  },
  "Text Border": {
    group: "annotate",
    title: "Text Border",
    plain: "A border around a text's box, 0 to 20 px, with its own color and opacity. It's what frames a stamp.",
    detail:
      "Text › Background › Border. Drawn in Rust inside the box's edge (box_border_ring), around a speech bubble's tail too, so the text never moves. Op log v17.",
  },
  "Re-editing keeps a text's look": {
    group: "annotate",
    title: "Re-editing keeps the look",
    plain: "Open a text you placed earlier and the panel shows its own background, border, outline and shadow.",
    detail:
      "Commit it without touching the panel and it stays the way it was. It used to take whatever the panel last held.",
  },
  "Text in Box": {
    group: "annotate",
    title: "Text in Box",
    plain:
      "Line text up left, center or right, and top, middle or bottom, inside the box you dragged.",
    detail:
      "A 3×3 grid above Placement. Your choice carries to the next text, and to your other devices when signed in. Laid out in Rust; op log v16.",
  },
  "Text Background, Stroke and Drop Shadow dropdowns": {
    group: "annotate",
    title: "Text style dropdowns",
    plain:
      "Background, Stroke and Drop Shadow fold away in the Text panel. Each shut header says what's on, so nothing hides.",
    detail: "Three collapsed sections named for what's inside them. They open by default in Background mode.",
  },
  "Pins and Smart Callouts": {
    group: "annotate",
    title: "Pins and Smart Callouts",
    plain:
      "Numbered pins that close the gap when one goes, and callouts: a pin, a label and a leader line in one click.",
    detail:
      "Numbers, letters or Roman numerals. Next inserts a step at any number; Renumber closes gaps. Each is one undo step. A leader follows its pin or label and survives a reload.",
  },
  "Emoji Stamp": {
    group: "annotate",
    title: "Emoji Stamp",
    plain: "Drop any emoji onto the photo.",
    detail:
      "Browser renders to OffscreenCanvas; pixels sent to WASM stamp_pixels() for alpha compositing.",
  },
  "Stamps": {
    group: "annotate",
    title: "Stamps",
    plain: "APPROVED, REJECTED, DRAFT, or any word you type — then move, retype or recolor it.",
    detail:
      "A stamp is an editable text: a bold word in a bordered, transparent box, tilted a few degrees. The engine draws the border inside the box edge, so it stays sharp at any size and undoes, reloads and syncs like any text.",
  },
  "Clone Stamp": {
    group: "annotate",
    title: "Clone Stamp",
    plain: "Alt-click a source, then paint it somewhere else.",
    detail: "Adjustable size, hardness, opacity, spacing.",
  },
  "Blur Brush": {
    group: "annotate",
    title: "Blur Brush",
    plain: "Blur just the part you paint over.",
    detail: "Box blur with stroke-based region masking; configurable radius and intensity.",
  },
  "Stroke Stabilizer, everywhere": {
    group: "annotate",
    title: "Stroke Stabilizer",
    plain: "Steadies a shaky hand on every brush and the Pen — Off, Low, Medium or High.",
    detail:
      "One pulled-string leash (src/stabilizer.rs) shared by Paint, Eraser, Pen, blur, pixelate, redact and clone stamp; a move inside the leash costs zero recomposites.",
  },
  "Placement grid": {
    group: "annotate",
    title: "Placement grid",
    plain: "Snap a text or shape into any ninth of the canvas.",
    detail:
      "Nine-cell grid in the Text and Shapes panels; Rust centers the bounding box in the cell (align_annotation) as one undo step.",
  },
  "Shape action bar": {
    group: "annotate",
    title: "Shape action bar",
    plain:
      "Apply, Cancel, Duplicate and Connect right under the shape — arrows lay copies, pigtails draw connectors.",
    detail:
      "Eight ports on the bounding box; copies counted per port from the original (lib/shapePorts.ts), engine-side struct clone; connectors are arrow annotations.",
  },
  OCR: {
    group: "annotate",
    title: "OCR",
    plain: "Read the text out of an image. Pro, with online features on.",
    detail:
      "Its own sub-tool, Create → OCR. It opens for everyone, even with online features off, and the panel says what it still needs. Nothing is sent until they're on.",
  },

  // ── Select & mask ────────────────────────────────────────────────────
  "Select group": {
    group: "select",
    title: "Select group",
    plain:
      "Six ways to pick: magic wand, edge-aware wand, magnetic lasso, color range, rectangle and ellipse.",
    detail:
      "Flood-fill, mask and delete are Rust (magic_wand_select / delete_selection); Alt+A select all, Alt+D deselect.",
  },
  "Erasers and AI removal": {
    group: "select",
    title: "Erasers and AI removal",
    plain:
      "Erase to transparent, or paint over something and have it filled in — locally and free. Pro adds background and object removal.",
    detail:
      "Eraser and Magic Eraser (PatchMatch) run locally; Background Removal (rembg) and Object Removal (LaMa) run on Replicate. Pro buttons wear a small gold key and stay pressable: without a plan, or offline, pressing one says why.",
  },
  "Copy/Paste Regions": {
    group: "select",
    title: "Copy / Paste regions",
    plain:
      "Copy a region from one photo and paste it into another, or paste from your clipboard. Move, resize and turn it, then use the bar under it: Resize & Compress, Fill / Fit, New image, Delete or Place.",
    detail:
      "New image sends the paste to the gallery as its own photo instead. No room under the box? Tools › Layers opens with the same buttons. The placement box has a rotate handle (Shift snaps to 15°); the preview samples nearest-neighbor and the commit resamples smoothly.",
  },
  "Color Picker": {
    group: "select",
    title: "Color Picker",
    plain: "Hover for a magnified look, click to pick a color for brush and text.",
    detail: "Edit → Color Picker; 11×11 magnifier sourced from Rust get_pixel_region.",
  },
  "Color picker history": {
    group: "select",
    title: "Color picker history",
    plain: "Recent picked colors, one click to reuse.",
    detail: "Per-session list under Edit → Color Picker; same list UI as guides.",
  },

  // ── Enhance ──────────────────────────────────────────────────────────
  Adjustments: {
    group: "enhance",
    title: "Adjustments",
    plain:
      "Brightness, contrast, saturation, shadows, highlights, blur and sharpen. Auto picks a starting point from the histogram.",
    detail:
      "Enhance → Adjustments. The photo updates as you drag and letting go is one undo step. Every slider has its own reset, and it puts back exactly what was there (src/adjust.rs). Copy look (Ctrl+Alt+C) carries the result to other photos.",
  },
  Levels: {
    group: "enhance",
    title: "Levels",
    plain: "Black point, white point and midtones, each with its own reset, over a live histogram.",
    detail:
      "Preview from a copy of the layer through a 256-entry LUT so moves never compound; Apply is one undo step (src/levels.rs). No curve chart: the histogram is pinned under the panel.",
  },
  Presets: {
    group: "enhance",
    title: "Presets",
    plain: "Twelve one-click looks — hover to preview on your photo, click to keep.",
    detail:
      "Five numbers run through filters the engine already had (apply_stack in src/presets.rs). No hue control, so Warm and Cool are saturation looks.",
  },
  "Copy look / Paste look": {
    group: "enhance",
    title: "Copy look / Paste look",
    plain: "Get one photo looking right, then give the rest the same look.",
    detail:
      "Ctrl+Alt+C copies the open photo's Adjustments, Preset and Levels; Ctrl+Alt+V pastes them, with a checkbox per kind. Every photo gets the same values, not the same nudge. The open photo is one undo step; the rest have their stored files rewritten, and photos with edits of their own are skipped and named.",
  },
  Histogram: {
    group: "enhance",
    title: "Histogram",
    plain: "A live RGB / luma scope while you work, pinned under Adjustments, Levels and Presets.",
    detail:
      "Computed in Rust (calculate_histogram) from the composite buffer — no offscreen-canvas sampling.",
  },
  "Resize & Compress": {
    group: "enhance",
    title: "Resize & Compress",
    plain:
      "Resize, then Compress, then what the file would weigh against Google's limit for that many pixels. Or one click: Resize Image, or Compress Image. Where there's room, a grid sets scale and quality together.",
    detail:
      "Resize Image fits the photo within 2500 px a side. Compress Image does that too, then tries quality 75 and lower, keeping the first that passes Google's limit, or 50 if none does. On a PNG it's size only. Both apply at once. Resampling is fully in WASM and lands on the exact size you type. Image weight is the measured file Apply would write; the WebP · JPEG · PNG · AVIF row is a preview, and Apply keeps the photo's own format.",
  },
  "PageSpeed budget (Beta: Settings › Beta)": {
    group: "enhance",
    title: "PageSpeed budget (Beta)",
    plain:
      "Beta: Compress All aims for the size Google allows each photo, instead of a flat 200 KB.",
    detail:
      "Bytes ≤ width × height ÷ 6, from Lighthouse's image audit, kept between 28 KB and 1 MB. For everyone, Compress All never writes a bigger file than it replaced.",
  },
  "Perspective / Distort / Skew": {
    group: "enhance",
    title: "Perspective / Distort / Skew",
    plain:
      "Drag four corners to warp a shape, text or the photo itself — and the warped object stays editable.",
    detail:
      "Corners stored on the object as fractions of its box; homography and resampler in Rust (src/perspective.rs), drag rules in TypeScript.",
  },

  // ── Edit & layout ────────────────────────────────────────────────────
  "Edit group (Crop · Transform · Perspective · Color Picker · Layers · Canvas Size · Guides · Rulers and Grid)":
    {
      group: "edit",
      title: "Edit group",
      plain:
        "Crop, transform, canvas size, guides, rulers and grid — each its own tool with its own link.",
      detail:
        "Crop: SVG overlay with rule-of-thirds guides and 8 handles, committed through Rust. Transform: flip and rotate 90°.",
    },
  "Rulers & Grids": {
    group: "edit",
    title: "Rulers & Grids",
    plain: "Pixel rulers plus a grid overlay: square spacing, golden ratio, or N×M.",
    detail: "Geometry computed in Rust (grid_lines) as the single source, projected to an SVG overlay.",
  },
  "Blank Canvas": {
    group: "edit",
    title: "Blank Canvas",
    plain: "Start from nothing: a size preset and a white, black, hex or transparent background.",
    detail:
      "FHD / Square / Story / 4×6 / 5×7 / 8×10; the fill is generated in Rust (blank_png → codec::export_png).",
  },
  "Paste SVG": {
    group: "edit",
    title: "Paste SVG",
    plain: "Paste SVG code and get a canvas: pick the size and background, then Create Canvas.",
    detail:
      "An icon copied from a web page works. The size keeps the drawing's shape, and it can still go back out as an SVG.",
  },
  "Create AI Image": {
    group: "edit",
    title: "Create AI Image",
    plain: "Describe a picture and get a new photo in your gallery. Six models to pick from; Paid, with online features on.",
    detail:
      "Flux Schnell / Dev / 1.1 Pro / Kontext Pro, Stable Diffusion 3.5 Large and Ideogram v3 Turbo on Replicate; references for the three that read them. Finished jobs release reference uploads unless another record still uses them.",
  },
  "Pan (H or Space)": {
    group: "edit",
    title: "Pan",
    plain: "Hold H or Space to move around; tap H to stay in pan mode.",
    detail: "All tool handlers bypassed during a pan; typing h in a text field does nothing.",
  },
  "A/B Compare Slider": {
    group: "edit",
    title: "A/B Compare",
    plain: "Drag a divider across the photo to see original versus edited, over any tool.",
    detail:
      "Overlay positioned exactly over the canvas box (ResizeObserver) so layers stay pixel-aligned; disabled in Batch.",
  },

  // ── Layers & history ─────────────────────────────────────────────────
  Layers: {
    group: "layers",
    title: "Layers",
    plain: "A real layer stack per photo — 8 layers, 16 on Pro. Move, mask, tint, reorder, flatten.",
    detail: "Lives in the Rust engine and is saved with the edit; Review → Layers and Edit → Layers.",
  },
  History: {
    group: "layers",
    title: "History",
    plain: "Undo and redo with labeled steps; jump to any point. 50 steps by default, up to 1000.",
    detail:
      "Snapshots include dimensions for crop/resize/rotate correctness; status bar shows Undo NN%.",
  },
  "History forks (Beta: Settings › Beta)": {
    group: "layers",
    title: "History forks (Beta)",
    plain:
      "Beta: undo a few steps, make a different edit, and the steps you undid stay as a branch you can click back to.",
    detail:
      "A Time Machine list under History. Branches are saved with the photo and come back after a reload (ADR-113); they are the first thing dropped when the undo budget runs short (ADR-086).",
  },
  "Per-photo Edit Persistence": {
    group: "layers",
    title: "Per-photo edit persistence",
    plain: "Switch photos and come back to the exact same session, undo history included.",
    detail: "The canvas and the undo/redo stack are saved to IndexedDB, and every saved step keeps its own layers, shapes and texts.",
  },
  "Undo survives a reload, objects and all": {
    group: "layers",
    title: "Undo survives a reload",
    plain:
      "Reopen a photo, press undo, and a shape comes back as a shape you can select, not paint. Every saved step keeps its layers.",
    detail:
      "After a reopen, the older steps are rebuilt from the op log while the editor is idle, so the first save after a reopen went from 4.8 s to 168 ms in our test. The archive is still v6 plus a trailer, so going back to v9.84 still opens every photo (ADR-112).",
  },
  "Image Horse project file (.ihorse)": {
    group: "layers",
    title: "Project file (.ihorse)",
    plain: "Save a photo as a project and open it again later, here or on another device, with its text, arrows and pins still editable.",
    detail:
      "Save Project in Export (the IHORSE tile), the command palette or Settings › Import / Export. Drop a .ihorse on the window to open it. Every layer, mask and color overlay is kept; hidden layers and what a mask hides travel with the file, and Save says so. No undo history. The status bar names the file and says when your edits aren't in it yet. imagehorse.app/ihorse opens one in the browser.",
  },
  "OpenRaster export and import": {
    group: "layers",
    title: "OpenRaster import & export",
    plain: "Save the whole project, every layer, to a file Krita and GIMP open.",
    detail: "Settings → Import / Export writes and reads .ora with the layer stack intact.",
  },
  Thumbnails: {
    group: "layers",
    title: "Thumbnails",
    plain: "Fast gallery thumbnails without decoding twice.",
    detail:
      "256px WebP via Rust resize_pixels from the already-decoded pixels; working canvas ≤2048px.",
  },

  // ── Import, export & share ───────────────────────────────────────────
  Upload: {
    group: "export",
    title: "Upload",
    plain: "Drag and drop, browse, or paste from the clipboard.",
    detail:
      "New opens two rows of three: Browse Files · Paste · New Canvas, then Sample Images · Create AI Image · Paste SVG. Ctrl+V pastes too.",
  },
  "Multi-photo Gallery": {
    group: "export",
    title: "Multi-photo gallery",
    plain: "Work on many photos at once, with clear loading previews: add, switch, duplicate, multi-select and export together. Previous and Next buttons step through them on a desktop.",
    detail:
      "Content-addressed, zero-copy duplicates carry edits; originals preserved at full resolution in IndexedDB. A photo still importing shows a placeholder tile, a slow switch says which photo it's loading, and Download All shows its progress and skips a photo it can't read. Docked rows scroll without overlapping; hover reveals only that photo's controls. Welcome Back previews keep their space while loading and show a fallback if an image cannot be displayed. With two photos or more, a Previous / Next pair sits where every photo leaves room, so it never moves as you step. A photo imported before start-up has read the saved gallery no longer replaces it.",
  },
  "Select by": {
    group: "export",
    title: "Select by",
    plain:
      "Tick photos by rule: portrait, landscape, square, larger than a size, edited, unedited, or the opposite. Find duplicates ticks the extra copies.",
    detail:
      "Select ▾ in the gallery bar. The ticks are Batch's Exceptions, so a rule picks who gets the Exceptions settings. Find duplicates marks one Keep per group and never pre-ticks an edited photo.",
  },
  "Find duplicates": {
    group: "export",
    title: "Find duplicates",
    plain: "Find the burst shots, re-saves and turned or mirrored copies in your gallery, and tick the extras.",
    detail:
      "Select ▾ → Find duplicates…. The engine fingerprints each thumbnail in all 8 orientations and keeps the fingerprints with the photo, so a reload hashes nothing and an edited photo still matches its original. The biggest copy, or the only edited one, is marked Keep, and an edited photo is never ticked for you. Nothing is deleted until you confirm.",
  },
  "Export recipes": {
    group: "export",
    title: "Export recipes",
    plain: "Article image, Product photo, Social card, Web 1600, Email small, or a recipe you save. Use one on a single image or the whole ZIP.",
    detail:
      "A recipe sets size, format, quality and camera info, plus a name pattern for the ZIP. One image keeps the name you typed. Photos in the gallery stay as they are. Saved recipes sync when you're signed in.",
  },
  "Export under a file size limit": {
    group: "export",
    title: "Under a file size",
    plain: "Type Under 150 KB and Export keeps the best quality whose file fits, for an upload form or a CMS with a cap.",
    detail:
      "Export › Selected image › Limit file size, for JPEG, WebP, AVIF or PNG with no recipe picked. It measures the final file, camera info included, and says what it got: 147 KB · WebP · Quality 63, then the exact bytes. Download writes that same file. 1 KB here is 1,000 bytes, as upload forms count it. If it can't fit, it says so and offers Resize. PNG is lossless, so it is measured once and fits or doesn't.",
  },
  "Compare Edited and Export": {
    group: "export",
    title: "Compare Edited and Export",
    plain: "See the file you're about to download next to your edit, before you send it.",
    detail:
      "Compare… under the measured size. Split, Edited, Export or Difference, at Fit or 100%. Export is the very file Download writes, decoded the way a viewer opens it. Difference shows the change ×8 and counts the pixels it touched.",
  },
  "Compare qualities": {
    group: "export",
    title: "Compare qualities",
    plain: "See the same detail at quality 50, 70, 80 and 90 side by side, each with its real file size, and pick by eye.",
    detail:
      "Export › Selected image › Compare qualities…, for JPEG, WebP and AVIF with no recipe and Limit file size off. Every tile is the whole file, measured, and shown at 100%. Download writes the very file you picked. Resize & Compress's own Quality isn't changed.",
  },
  "Responsive set": {
    group: "export",
    title: "Responsive set",
    plain: "One photo at several sizes for a web page, as one ZIP, with an HTML example if you want it.",
    detail:
      "Export › Selected image › Responsive set…. Widths 480, 768, 1200 and 1920 by WebP, AVIF and JPEG; each tick is one file. Every file comes from one capture of your edit, and nothing is enlarged. If one fails, only the missing files are made again.",
  },
  "Photoshop (.psd)": {
    group: "export",
    title: "Photoshop (.psd)",
    plain: "Open a .psd with its layers and save your work as one. Built in, with nothing to add.",
    detail:
      "Drop one on the window or use Browse Files; it opens as a new photo. Save with Export's PSD tile. Layer masks and one plain color overlay stay editable, text and shapes are drawn into their layer, and 16-bit opens as 8-bit. CMYK and 32-bit files are turned away with what to do instead.",
  },
  "Open iPhone photos (HEIC) (Beta: Settings › Beta)": {
    group: "export",
    title: "Open iPhone photos (Beta)",
    plain: "Beta: the .heic photos an iPhone takes open like any other photo.",
    detail:
      "Decoded on your machine and saved as WebP, with the camera info kept. The 2 MB decoder downloads the first time you open one, and never otherwise (ADR-087).",
  },
  "Full-screen Gallery": {
    group: "export",
    title: "Full-screen gallery",
    plain: "Look through your photos on the whole screen, tick the ones you want, and export just those.",
    detail:
      "Small, medium or large previews. Open a photo to see it at Fit or 100%, move with the arrow keys, and tick as you go. Open in Editor is the only button that changes the canvas. Needs sign-in.",
  },
  // Keyed by the feature name in features.ts (docs/04-Features.md); the two move together.
  "Compare two photos": {
    group: "edit",
    title: "Compare two photos",
    plain: "Turn on Compare, tick two photos in the gallery, and see exactly what's different. Every changed pixel gets tinted.",
    detail:
      "Overlay, Side by side, Blink or Slider. If neither photo is open, the second one you tick opens and the compare starts once it's loaded.",
  },

  "Masonry view": {
    group: "edit",
    title: "Masonry view",
    plain: "See every photo in Batch at its own shape, in scrolling columns.",
    detail: "Zooming changes the column count, from 2 to 10. Batch remembers the layout you left it on.",
  },

  "Batch Crop": {
    group: "edit",
    title: "Batch Crop",
    plain:
      "Crop every open photo to the same shape at once. Tick the exceptions and they get a crop of their own.",
    detail:
      "Batch › Crop. Main and Exceptions each keep their own ratio, and one press crops both. Nine-cell anchor, or drag each photo's own frame on the preview; the other thumbnails shade what they will lose. Shift breaks the ratio, Enter crops them all. Grid previews keep their space while loading, show when an image is unavailable, and keep the previous preview visible while an edit loads.",
  },
  "Batch Resize & Compress": {
    group: "edit",
    title: "Batch Resize & Compress",
    plain:
      "One size, format and quality for the whole gallery, then File savings tells you how much smaller it all got.",
    detail:
      "Batch › Resize & Compress. Set Under N KB (1,000 bytes) and each photo gets the best quality that fits. Every photo is done from its full-size original, one at a time, and a result bigger than the stored file is never written. Exceptions get their own size in the same pass. Stop after this photo ends a run between photos and keeps what was done.",
  },
  "Batch Redact": {
    group: "edit",
    title: "Batch Redact",
    plain:
      "Hide the email in the nav bar on every screenshot at once. Draw the box once; Pixelate, Blur or Solid.",
    detail:
      "Batch › Redact. Up to 10 boxes, at the same spot on every photo or pinned to a corner. Strong enough that 12 px text can't be read. The open photo is one undo step; the rest are redacted in their stored files.",
  },
  "Batch Strip info": {
    group: "privacy",
    title: "Batch Strip info",
    plain: "Take the location out of every photo you've stored, before any of them leave.",
    detail:
      "Batch › Strip info. Remove location or all camera info from the stored files. It asks first, and only the metadata changes, never a pixel.",
  },
  "SVG → SVG": {
    group: "export",
    title: "SVG in, SVG out",
    plain: "An SVG you uploaded can be downloaded as an SVG again, cropped the way you cropped it.",
    detail:
      "Only the root viewBox is rewritten, so the drawing stays a vector. One image, or a .zip of every SVG. Kept for the session, not across a reload.",
  },
  Plugins: {
    group: "export",
    title: "Plugins",
    plain:
      "Add a file format the app doesn't ship, from a file or a link you choose. It stays in your browser on that device, and nothing switches on until you say so.",
    detail:
      "Settings → Plugins, with a master switch and one per plugin. A format plugin adds a Download tile and an Import / Export pair; importing always makes a new photo. Photoshop .psd began as a plugin and is built in now.",
  },
  Export: {
    group: "export",
    title: "Export",
    plain:
      "Alt+E opens one screen: this image or all of them, then one Format row. What doesn't apply is left out.",
    detail:
      "The footer says how compressed the download is, unless a recipe is picked, since the recipe re-encodes it. Lossless PNG via the Rust encoder; JPEG and WebP via the browser; AVIF through an encoder that loads on first use. An uploaded SVG comes back out as an SVG.",
  },
  "Export formats": {
    group: "export",
    title: "Export formats",
    plain: "One row of tiles in Export: JPEG, PNG, WebP, AVIF · SVG · IHORSE, ORA, PSD, with one line about the one you pick.",
    detail:
      "SVG shows for an uploaded SVG, and IHORSE, ORA and PSD for one image at a time. All three are built in, and a format plugin adds its own tile. The top bar's Export button, or Alt+E, opens the dialog.",
  },
  "Share links, and Settings → Shared": {
    group: "export",
    title: "Share links",
    plain:
      "Share a link anyone can open. See how often it was viewed, and let it switch off after N views or on a date.",
    detail:
      "Export → Share link uploads a flattened PNG; Settings → Shared lists every link. Each opening is stored as a time only. The public image shows a loading placeholder until it is ready, with Try again if it fails. List previews load near the viewport and keep the previous picture while a renewed image address loads.",
  },
  "Camera info on export": {
    group: "export",
    title: "Camera info on export",
    plain: "Keep all, Remove location or Remove all, in Export's Privacy & metadata drop-down. Location leaves with a photo only when you say so.",
    detail:
      "The same setting as Settings › Security, in Export, recipes and the phone's Save. Kept camera info no longer turns a portrait photo sideways.",
  },
  "Security tab": {
    group: "export",
    title: "Security tab",
    plain: "Keep or strip location, time and lens data on every export — your choice, saved once.",
    detail:
      "EXIF keep/strip moved out of Compress into Settings → Security; applies to every export path.",
  },

  // ── Privacy, sync & settings ─────────────────────────────────────────
  "Settings sync — every tab, every signed-in device": {
    group: "privacy",
    title: "Settings sync",
    plain:
      "Change a setting in one tab and the others follow. Sign in and your phone follows too. Photos never travel.",
    detail:
      "BroadcastChannel across tabs; one reactive Convex query across devices; adopt / push / hold / idle as one pure function. See ADR-061.",
  },
  Language: {
    group: "privacy",
    title: "Language",
    plain: "Pick the app's language in Settings: match your browser, English (US), English (UK), Spanish or French. It follows you to your other devices when you're signed in.",
    detail:
      "Typed dictionaries in shared/i18n, read through t() / useT(), which also set <html lang>. A synced preference (format 5, ADR-125). Spanish and French are Beta: machine translations no native speaker has checked yet. Voice commands follow it too, and English ones work in every language (ADR-126).",
  },
  "Install as an app": {
    group: "privacy",
    title: "Install as an app",
    plain: "Put Image Horse on your computer as an app, with its own window and icon. It still needs a connection to start.",
    detail:
      "Settings › General › Install, where the browser offers it (Chrome and Edge). A web app manifest and icons, no service worker (ADR-123).",
  },
  "Beta features": {
    group: "privacy",
    title: "Beta features",
    plain: "Try unfinished things early — nine switches today — or hand a friend a link that turns one on for them.",
    detail:
      "Settings → Beta: the Smart Brush, Blur on the graphics card, Keep the steps you undo, the PageSpeed budget, photo info in the engine, Pair a phone, Send photos from your phone, Trash for share links and the MCP preview. Voice commands are Beta too, but on by default, with their switch in Security. ?beta=none clears them all.",
  },
  "Photo info, handled by the engine (Beta: Settings › Beta)": {
    group: "privacy",
    title: "Photo info in the engine (Beta)",
    plain: "Beta: camera info and location are read, stripped and kept by the Rust engine.",
    detail:
      "Checked byte for byte against the JavaScript way on every photo. If the two disagree you get the old result, and the difference goes to Diagnostics.",
  },
  "MCP Connections preview (Beta: Settings › Beta)": {
    group: "privacy",
    title: "MCP Connections preview (Beta)",
    plain:
      "Beta: a Settings page that shows what an AI app such as Claude could reach in your account. Nothing connects yet.",
    detail:
      "A readiness checklist, an access summary and three example prompts. The account-access switch stays grayed out until sign-in checks and the server side are switched on (ADR-095).",
  },
  "Send photos from your phone (Beta: Settings › Beta)": {
    group: "privacy",
    title: "Send photos from your phone (Beta)",
    plain: "Beta: pick photos on your phone and they wait in an Inbox in the editor's gallery.",
    detail:
      "Needs sign-in on both devices. Up to 50 photos of 50 MB each, kept for 7 days. A photo leaves the server only after the gallery on your computer has saved it.",
  },
  "Pair a phone (Beta: Settings › Beta)": {
    group: "privacy",
    title: "Pair a phone (Beta)",
    plain: "Beta: scan a QR code and your phone and computer connect straight to each other. No sign-in.",
    detail:
      "Send to phone, and the phone's own send, move photos either way, up to 50 at a time. The server only introduces the two devices, and no photo goes through it (ADR-105).",
  },
  "Light / Dark / System theme": {
    group: "privacy",
    title: "Light / Dark / System theme",
    plain: "Warm dark, warm paper light, or follow the OS.",
    detail:
      "CSS-variable tokens, matchMedia for System, pre-paint guard in index.html (no FOUC).",
  },
  "Keyboard accessibility": {
    group: "privacy",
    title: "Keyboard accessibility",
    plain: "Skip to canvas, named controls, keyboard navigation in Settings, and readable help text in both themes.",
    detail: "Enter or Space works on gallery tiles and their Remove/Select buttons; toggling a selection keeps the current photo open. Up/Down moves through Settings sections, Home/End jumps to the first or last, and Tab reaches the selected section. Escape closes dialogs. Muted help text and shortcut headings meet AA contrast in light and dark themes, alongside the tool / number / Alt shortcuts.",
  },
  "Keyboard Shortcut Modal": {
    group: "privacy",
    title: "Keyboard shortcut sheet",
    plain: "Alt+/ shows every shortcut, grouped. On a Mac they read ⌘, ⌥ and ⇧.",
    detail: "Full reference overlay, two columns per group.",
  },
  "Voice commands": {
    group: "privacy",
    title: "Voice commands (Beta)",
    plain:
      "Click Voice or press Alt+M and say a command, like “zoom in”, “undo” or “brush size 40”. Misheard? Fix the words, or type the command instead. Esc closes it.",
    detail:
      "Runs palette commands, numbers and “again”, and edits the photo: draw, write, recolor, move, adjust, layers. Deleting a layer or everything asks first; deleting one shape doesn't, and Undo brings it back. Your browser turns the speech into text (Chrome → Google, Edge → Microsoft, Safari on the device or Apple); never a photo, nothing to our server. On by default; Settings › Security turns it off.",
  },
  "Responsive / snapped windows": {
    group: "privacy",
    title: "Responsive windows",
    plain: "Panels float on narrow screens; phones get a view-and-gallery surface.",
    detail:
      "One useBreakpoint hook: the top bar goes icon-only when its labeled row, Voice included, doesn't fit; overlay drawers below ~900px; phone surface below ~600px.",
  },
  "Diagnostics Log": {
    group: "privacy",
    title: "Diagnostics log",
    plain: "A log of what the engine and storage are doing — in memory, never sent.",
    detail: "Alt+Delete; engine, IndexedDB, Convex, AI and console entries, up to 500.",
  },

  // ── Under the hood ───────────────────────────────────────────────────
  "Fast integer compositing": {
    group: "hood",
    title: "Fast integer compositing",
    plain: "Blending without floating point — verified within ±1 of the old result.",
    detail: "blend_pixel / blend_over use integer source-over math.",
  },
  "Five-group toolbar": {
    group: "hood",
    title: "Five-group toolbar",
    plain: "Enhance · Select · Create · Edit · Batch, owning 43 sub-tools from one registry.",
    detail:
      "features/tools/toolGroups.ts drives the rail, sub-tool row, digits 1–5, shortcut sheet, dispatch and cursor.",
  },
  "Sub-tool routing": {
    group: "hood",
    title: "Sub-tool routing",
    plain: "Every tool has its own address, so a link opens the exact tool.",
    detail:
      "#/create/brush, #/edit/color-picker; 35 older URL shapes redirect, each pinned by a test.",
  },
  "Sub-tool canvas dispatch": {
    group: "hood",
    title: "Sub-tool canvas dispatch",
    plain: "The lit sub-tool decides what a drag does and which cursor you get.",
    detail:
      "A sub-tool with no canvas gesture idles instead of inheriting the clone stamp's behavior.",
  },
  "Review Panel": {
    group: "hood",
    title: "Review panel",
    plain: "Up to three stacked sections sharing the right-hand panel.",
    detail: "Alt+R; each open section gets the room its rows need, never less than a couple of rows, and the panel scrolls when they don't all fit. The arrow on Reselect picks several objects at once, the same as pressing V.",
  },
  "Animated Panels": {
    group: "hood",
    title: "Animated panels",
    plain: "Panels slide in on open, in order.",
    detail:
      "TopBar → Sidebar → Gallery, Framer Motion springs; Reduce Motion suppresses them.",
  },
  "State management (Zustand)": {
    group: "hood",
    title: "State management",
    plain: "Small, separate stores instead of one giant component.",
    detail:
      "Zustand: 22 stores, among them UI, tool, gallery, annotation and guides; durable prefs to IndexedDB via a write-deduped adapter.",
  },
};

interface Card {
  /** The generated name — also what the anchor id is slugged from, so the
   *  ⌘K palette's /features#<slug> deep links keep landing. */
  name: string;
  title: string;
  plain: string;
  detail: string;
}

export interface CardSection {
  key: CardGroupKey;
  items: Card[];
}

const ORDER = Object.keys(CARD_COPY);

/** Every generated feature, placed in its card group. */
export const CARD_SECTIONS: CardSection[] = (() => {
  const all = FEATURES.flatMap((g) => g.items);
  const byGroup = new Map<CardGroupKey, Card[]>(CARD_GROUPS.map((key) => [key, []]));
  for (const f of all) {
    const copy = CARD_COPY[f.name];
    byGroup.get(copy?.group ?? "hood")!.push(
      copy
        ? { name: f.name, title: copy.title, plain: copy.plain, detail: copy.detail }
        : // No card copy yet: the repo line stands in for both.
          { name: f.name, title: f.name, plain: f.body, detail: "" },
    );
  }
  const rank = (n: string) => {
    const i = ORDER.indexOf(n);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return CARD_GROUPS.map((key) => ({
    key,
    items: byGroup.get(key)!.sort((a, b) => rank(a.name) - rank(b.name)),
  }));
})();

export const CARD_TOTAL = CARD_SECTIONS.reduce((n, g) => n + g.items.length, 0);

/** Card entries whose key no longer matches a generated feature name. */
export const unmatchedCardKeys = (): string[] => {
  const names = new Set(FEATURES.flatMap((g) => g.items.map((f) => f.name)));
  return ORDER.filter((k) => !names.has(k));
};
