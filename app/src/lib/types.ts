// ===== FILE: app/src/lib/types.ts =====

export interface ImageData {
  id: string;
  file: File;
  url: string;
  name: string;
  size: number;
}

export type ToolType =
  | "stamp"
  | "compress"
  | "crop"
  | "select"    // Selection split out of "Adjust & Select" — born matching its label
  | "brush"
  | "text"
  | "arrow"
  | "ai"
  | "shapes"
  | "effects"   // was "blur" — now includes brightness, contrast, blur
  | "perspective" // Perspective tool — born matching its label, like "select"
  | "emoji";

export interface StampSettings {
  brushSize: number;
  hardness: number;
  opacity: number;
}

/** The diagram shapes the Arrows & Diagram Shapes tool draws — engine kinds 11..=40,
 *  in the order of `DIAGRAM_SHAPES` (lib/diagramShapes.ts). */
export type DiagramShapeName =
  | "terminator" | "data" | "document" | "multiDocument" | "predefinedProcess"
  | "manualInput" | "manualOperation" | "preparation" | "database"
  | "internalStorage" | "offPageConnector" | "delay" | "display" | "storedData"
  | "merge" | "card" | "punchedTape" | "summingJunction"
  | "pentagon" | "octagon" | "cloud" | "callout" | "cross" | "cube" | "note"
  | "blockArrow" | "doubleBlockArrow" | "quadArrow" | "chevron" | "stepArrow";

/** The shapes the Shapes tool can draw. The Rust `kind` bytes: 0 rect, 1
 *  circle, 2 line, 8 diamond, 9 star, 10 triangle, 11..=40 the diagram shapes,
 *  41 oval (kind 3, the legacy hand-drawn circle, is no longer creatable but
 *  still renders from old documents). The oval has no panel button: a circle
 *  becomes one when its oval handle (left of the edit box) is dragged. */
export type ShapeName =
  | "rect" | "circle" | "line" | "diamond" | "star" | "triangle" | "oval"
  | DiagramShapeName;

/** Where a text sits in its box: a cell of the 3×3 grid (the column places
 *  each line, the row places the block in a taller box). Same ids as the
 *  Placement grid's cells. */
export type TextAlign =
  | "top-left" | "top-center" | "top-right"
  | "middle-left" | "center" | "middle-right"
  | "bottom-left" | "bottom-center" | "bottom-right";

export interface ToolSettings extends StampSettings {
  strokeWidth: number;
  strokeColor: string;
  arrowStyle: "single" | "double";
  brushColor: string;
  brushOpacity: number;
  /** Paint brush edge hardness (0-100%): 100 = crisp edge, lower = softer skirt. */
  brushHardness: number;
  /** Paint stroke stabilizer strength (pulled-string "lazy mouse"). Off by default.
   *  Shared by the Paint brush and the Eraser. */
  paintStabilizer: "off" | "low" | "med" | "high";

  // Eraser (Paint tool → Eraser sub-mode) — clears the active layer to
  // transparency. Reuses the paint stroke engine + paintStabilizer.
  eraserSize: number;       // brush footprint (px)
  eraserOpacity: number;    // erase strength (0-100%)
  eraserHardness: number;   // edge hardness (0-100%)

  // Layer-mask brush (Layers panel → Paint mask) — its own size and feather,
  // NOT the Paint brush's: masking scrubs areas in and out, so it wants a
  // bigger default footprint and a softer edge than detail painting, and
  // resizing one must not resize the other. Feather is the Photoshop word for
  // the soft skirt; the engine takes hardness, so it receives (100−feather).
  maskBrushSize: number;    // brush footprint (px)
  maskFeather: number;      // edge softness (0-100%): 0 = crisp, 100 = fully soft
  fontSize: number;
  /** CSS `font-family` for the TEXTAREA preview and the recent-text chips.
   *  DERIVED from `textFontId` — see `engineFonts.faceCss`. Kept as its own
   *  field because it is persisted in the Convex `recentTexts` table, where
   *  rows predating fonts hold plain CSS like "sans-serif". */
  fontFamily: string;
  /** Which typeface the ENGINE rasterises with. `""` is the embedded
   *  Liberation Sans; anything else is an id registered through
   *  `ensureEngineFonts`. This is the SSOT — `fontFamily` follows it.
   *
   *  ⚠️ Never set to a face `has_font` reports false for. `textMetricsCache`
   *  keys on this, and a measurement taken before the face is registered
   *  answers in the FALLBACK and is then cached against the real id forever.
   *  `ensureEngineFonts` exists to make that impossible; await it. */
  textFontId: string;
  /** Where the text sits in its box (v16, ADR-104). Absent = top-left, what
   *  every text before it was. No justify: greedy wrapping at small widths
   *  makes it look bad. */
  textAlign?: TextAlign;
  fontWeight: "normal" | "bold";
  textColor: string;
  shape?: ShapeName;
  /** What the Arrows & Diagram Shapes tool draws next: the line arrow (`arrowStyle`
   *  picks one head or two) or one of the diagram shapes. Its own field, not
   *  `shape`, so picking a flowchart shape there does not change the tile
   *  the Shapes tool has selected. Absent = the arrow. */
  arrowShape?: "arrow" | DiagramShapeName;

  // Interior fill, painted under the stroke — the STROKE-FIRST set's: a
  // diagram shape's Fill dropdown and the Pen's Background. The Shapes tab's
  // own shapes read `shapeFillMode` / `shapeFillColor` below instead, and
  // share only the gradient's second stop, its angle and the mosaic block.
  /** "none" = outline only, "solid" = fillColor, "gradient" = fillColor→fillColor2,
   *  "pixelate" = mosaic the pixels beneath (a re-selectable redaction box). */
  fillMode: "none" | "solid" | "gradient" | "pixelate";
  fillColor: string;       // solid fill / gradient stop 0 (hex)
  fillColor2: string;      // gradient stop 1 (hex)
  gradientAngle: number;   // degrees: 0 →, 45 ↘, 90 ↓, 135 ↙
  fillBlock: number;       // mosaic block size (px) for fillMode "pixelate"

  // The Shapes tab's shapes with an interior — rect, circle, oval, diamond,
  // star, triangle — are FILL FIRST (11-19-2026): the panel leads with Fill
  // Color and the stroke is an optional extra, off by default. They read these
  // four instead of `strokeColor` / `strokeWidth` / `fillMode` / `fillColor`,
  // which stay with the stroke-first things (line, arrow, diagram shapes,
  // pins, pen) — one shared width could not be 0 for a square and 3 for the
  // arrow drawn next. `drawEditState.panelShapeStyle` is the one place that
  // picks between the two sets.
  /** "solid" unless a reselected older shape brought its own mode with it. */
  shapeFillMode: "none" | "solid" | "gradient" | "pixelate";
  shapeFillColor: string;
  shapeStrokeColor: string;
  /** px; 0 = no stroke, the default. */
  shapeStrokeWidth: number;

  /** Shape stroke sloppiness 0-100: how hand-drawn the outline is. 0 = firm
   *  straight/clean edges; 100 = the old hand-drawn look (wobbly, ends that
   *  don't quite meet). Applied to EVERY shape, not just the circle. */
  sloppiness: number;

  /** How many points the Star has, 3–12. The star is the shape that takes a
   *  count because a star with 4 or 8 points is still a star — a triangle
   *  with 5 points is a pentagon, and the button would be lying. */
  starPoints: number;

  /** Corner radii in px for the rect, diamond, star and triangle (Figma's
   *  corner radius): TL, TR, BR, BL on the rect, top/right/bottom/left on the
   *  diamond, apex/right/left on the triangle; the star uses the first for
   *  every corner. The panel slider sets all four; Shift-dragging a corner
   *  dot on the canvas sets one. */
  cornerRadii: readonly [number, number, number, number];

  // Effects (was Blur) — the Paint tool's Blur Brush + the Levels panel.
  /** Blur-brush effect: "gaussian" softens, "pixelate" mosaics, "solid" redacts. */
  blurMode: "gaussian" | "pixelate" | "solid";
  blurSize: number;          // brush footprint (shared by all blur-brush modes)
  blurIntensity: number;     // gaussian kernel radius (px)
  pixelSize: number;         // mosaic block size (px) for "pixelate"
  redactColor: string;       // opaque fill color for "solid"
  effectBrightness: number;  // -100 to +100, applied on commit
  effectContrast: number;    // 0 to 300, applied on commit (100 = neutral)

  // Emoji
  emoji: string;
  emojiSize: number;

  // Text Background (renders inside the text annotation tile)
  bgKind: "none" | "rect" | "bubble";
  bgColor: string;
  bgOpacity: number;        // 0-100
  bgPadding: number;        // 0-40 px
  bgCornerRadius: number;   // 0-32 px (rect only)
  /** Speech-bubble tail angle in degrees (0-359), sweeping the tail around
   *  the bubble. Only meaningful when bgKind === "bubble". */
  bgTail: number;

  // Text drop shadow (soft, Rust-rendered) — shared color/offset/blur with
  // independent "apply to box" / "apply to text" toggles.
  shadowBox: boolean;
  shadowText: boolean;
  shadowColor: string;      // hex
  shadowOpacity: number;    // 0-100
  shadowOffsetX: number;    // px
  shadowOffsetY: number;    // px
  shadowBlur: number;       // px

  // Text outline (Rust-rendered, drawn OUTSIDE the glyphs) — the text twin of
  // a shape's stroke. Width 0 = no outline.
  textStrokeWidth: number;  // 0-20 px
  textStrokeColor: string;  // hex
  textStrokeOpacity: number; // 0-100

  // Box border (Rust-rendered, drawn INSIDE the box edge) — around the
  // background rect or bubble, not the glyphs. Width 0 = none; it only shows
  // when bgKind isn't "none". v17, ADR-109: a stamp is text with one.
  textBorderWidth: number;   // 0-20 px
  textBorderColor: string;   // hex
  textBorderOpacity: number; // 0-100

  // Stamps (Create › Stamps, the Text tool's `stamps` mode, ADR-109): what a
  // click on empty canvas places. The panel writes these and the Text tool's
  // click reads them — the store replaces the window CustomEvent that used to
  // carry the pick from panel to canvas.
  stampLabel: string;  // the word; placed in capitals
  stampColor: string;  // hex, for the word and its border
  stampSize: number;   // font size, canvas px

  // Pins (Shapes tool → Pins tab) — drop auto-sequenced callout discs.
  /** Pin label style: numbers (1, 2, 3…) or letters (A, B, C…). */
  pinLabel: "numbers" | "letters" | "roman";
}
