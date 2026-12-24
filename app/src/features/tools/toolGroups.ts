// ===== FILE: app/src/features/tools/toolGroups.ts =====
// THE FIVE-GROUP REGISTRY — the single definition site for the restructured
// toolbar: five top-level groups, each owning an exclusive set of sub-tools.
//
// Everything downstream DERIVES from this file and nothing hand-maintains a
// second copy:
//   • ToolGrid          — draws the five group tiles
//   • SubtoolRow        — draws the active group's sub-tools
//   • features/routing  — #/tool/<group>/<subtool> for all 33
//   • commandPalette    — one entry per group + one per sub-tool
//   • ShortcutModal     — the digits 1-5 table
//   • useEffectiveTool  — the per-group canvas dispatch
// The fourth-copy problem this replaces is real and recent: ShortcutModal used
// to keep its own hand-written tool list and silently omitted Select for three
// releases. Derived-or-nothing is the rule now.
//
// ─────────────────────────────────────────────────────────────────────────────
// LEGACY IDS ARE LOAD-BEARING AND ARE NOT RENAMED HERE.
// A sub-tool is a *view* onto an existing `(ToolType, mode)` pair. `compress`,
// `crop`, `arrow`, `ai`, `stamp` and `emoji` remain exactly what they were —
// persistence keys, `TOOL_BY_KEY`, the inbound route aliases and the whole of
// AppShell still speak them. This file adds a layer ABOVE that axis; it does
// not renumber it. Ids are renamed during a tool's own migration session and
// at no other time (CLAUDE.md).
//
// WHY SUB-TOOL IDENTITY IS ITS OWN FIELD, not derived from (tool, mode):
// 27 of the 33 sub-tools are uniquely identified by their (tool, mode) pair.
// The other six are not — Crop / Transform / Color Picker all resolve to
// `crop` with no mode, and Resize Layer / Canvas Size / Guides all resolve to
// `arrow` with no mode, because those two tools are single-mode tools whose
// panels hold several features apiece. Derive identity and those six tiles
// light up three-at-a-time. So each sub-tool carries its own stable id and the
// store tracks the active one. See docs/archive/toolbar-migration-map.md § Design note.
import type { ToolType } from "@/lib/types";
import * as ToolIcons from "./toolIconsSelected";
import { t } from "@/lib/i18n";
import { shortcutLabel } from "@/lib/platform";

export type ToolGroupId = "enhance" | "select" | "create" | "edit" | "batch";

/** Controls a sub-tool preselects on activation, beyond its `(tool, mode)`.
 *
 *  Deliberately a tiny closed set rather than a general "run this side effect"
 *  escape hatch — every field here is a control the user could click by hand
 *  today, so activating the sub-tool stays behavior-preserving rather than
 *  becoming a second, privileged way to drive the app. */
interface SubToolPreselect {
  /** Edit › Color Picker. Exactly what the panel's existing toggle sets. */
  colorPicker?: boolean;
}

interface SubToolBase {
  /** Stable id, unique WITHIN its group. This is the URL segment:
   *  `#/tool/create/clone-stamp`. Never rename — links and bookmarks. */
  id: string;
  /** `label` and `description` are getters below: read when shown, in the
   *  person's language. Spreading or copying a row freezes them. */
  label: string;
  /** Second tooltip line — what this sub-tool actually does. The rail tiles
   *  have carried a description since before the restructure; the sub-tool
   *  tiles showed only their label, which made the widest group (Create, 13
   *  tiles) a wall of icons you had to click to identify. */
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Fuzzy-search terms for the command palette, beyond the label. */
  keywords: string[];
  /**
   * Who can actually run this. Defaults to `"free"` when absent.
   *
   * ⚠️ THIS IS THE ONE PUBLISHER. Three consumers read it and nothing else
   * does: the key badge on a tile, the consent line in a dialog, and the
   * settings page that lists every feature able to leave the tab. Anything
   * that hand-maintains a second list of "which features are Pro" is the
   * fourth-copy problem this file's header already describes — ShortcutModal
   * kept its own tool list and silently omitted Select for three releases.
   */
  tier?: "free" | "pro";
  /**
   * Does using this send anything off the machine? Defaults to `false`.
   *
   * ⚠️ THE MARKETING CLAIM RESTS ON THIS FIELD BEING HONEST. "Nothing leaves
   * your tab by accident" is only writable if the set of things that DO leave
   * is enumerated somewhere a human maintains deliberately. A feature that
   * quietly gains a `fetch` without flipping this makes the sentence false,
   * which is why `networkFlagCoverage.contract.test.ts` exists.
   */
  requiresNetwork?: boolean;
  /** Openable while online features are off (10-08): the panel shows its
   *  buttons, and its handlers refuse the network call with a toast naming
   *  the switch. Enhance › AI and Create › OCR — online features are OFF by default, so
   *  without this nobody saw the AI buttons at all. Every request is still
   *  gated. Create › OCR too, since 12-01-2026. */
  openOffline?: boolean;
}

/** A sub-tool that resolves to something the app can actually do. */
export interface LiveSubTool extends SubToolBase {
  comingSoon?: false;
  /** Legacy tool id — load-bearing, see the file header. */
  tool: ToolType;
  /** Sub-mode within that tool, when it has one. Absent for single-mode tools
   *  (`effects`, `crop`, `arrow`). */
  mode?: string;
  preselect?: SubToolPreselect;
  /** CSS cursor while this sub-tool is active over the canvas. Omitted means
   *  the default arrow — correct for every sub-tool with NO canvas gesture
   *  (all of Enhance and Batch, plus Transform / Canvas Size / Guides), which
   *  is exactly the set that must also idle in dispatch. The cursor and the
   *  handlers are two views of the same fact, so they live on the same row.
   *
   *  Two cursors stay DYNAMIC and are resolved at the canvas rather than here,
   *  because they depend on live state a static table can't see: Select's
   *  add/subtract badge (Shift/Alt held) and Resize Layer's `move` (only while
   *  the Move toggle is on). */
  cursor?: string;
  /** Live and routable (URL, palette, shortcut) but not drawn as a tile in
   *  the sub-tool row. Select objects (11-23): it is reached from the arrow in
   *  Review › Reselect, the canvas right-click menu and `V`, and a tile in
   *  Create read as one more drawing tool. */
  hiddenFromRail?: boolean;
}

/** A sub-tool that is announced but not built. Renders disabled with a
 *  tooltip and is UNREACHABLE by route or palette — enforced by the type: it
 *  carries no `tool`, so there is nothing for a route or a dispatch case to
 *  resolve to, and the exhaustive checks downstream can't accidentally treat
 *  it as live. */
interface ComingSoonSubTool extends SubToolBase {
  comingSoon: true;
  /** Shown in the disabled tile's tooltip. */
  note: string;
}

export type SubToolDefinition = LiveSubTool | ComingSoonSubTool;

export interface ToolGroupDefinition {
  id: ToolGroupId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  /** Digits 1-5, in rail order. Sub-tools are palette- and click-reachable
   *  only — there is no second digit axis, and no letter bindings were minted
   *  for them (the brief: "unless a binding is obvious", and none is). */
  shortcutKey: string;
  subTools: readonly SubToolDefinition[];
}

// ── Enhance ──────────────────────────────────────────────────────────────────
// Compress + Resize are ONE sub-tool now (they were two `compress` sub-modes
// until they merged onto a single panel). Adjustments is
// the whole Effects panel. AI is the Replicate half of AISettings — the
// `brush`/`magic` half of that same panel belongs to Create, which is the one
// place a panel's own mode toggle crosses a group boundary (AMBIGUOUS-3).
const enhanceGroup: ToolGroupDefinition = {
  id: "enhance",
  get label() { return t("commands.tool.enhance"); },
  icon: ToolIcons.EnhanceIcon,
  get description() { return t("commands.tool.enhance.body"); },
  shortcutKey: "1",
  subTools: [
    {
      // ONE tile, was two. Compress and Resize both move the SAME two numbers —
      // Image weight and Smaller-than-upload read dimensions AND
      // format/quality together — so splitting them put the scores under one
      // tile and half their inputs under the other. Squoosh keeps the whole
      // pipeline on one panel for the same reason. Keeps the `compress` id
      // (shortcut `1`, the ToolType union and persistence all depend on it)
      // and the Compress icon; the label leads with Resize because that is the
      // order the pixels go through, and the panel is ordered to match.
      id: "compress",
      get label() { return t("commands.tool.enhance.compress"); },
      get description() { return t("commands.tool.enhance.compress.body"); },
      icon: ToolIcons.EnhanceCompressIcon,
      tool: "compress",
      keywords: [
        "compress", "file size", "quality", "shrink", "optimize",
        "resize", "dimensions", "scale", "pixels", "width", "height",
      ],
    },
    {
      id: "adjustments",
      get label() { return t("commands.tool.enhance.adjustments"); },
      get description() { return t("commands.tool.enhance.adjustments.body"); },
      icon: ToolIcons.EnhanceAdjustmentsIcon,
      tool: "effects",
      // Adjustments and Levels share the `effects` tool id, so each carries a
      // mode — it is what selects the panel (toolModes.ts MODE_ACCESS).
      mode: "adjust",
      keywords: [
        "brightness", "contrast", "saturation", "shadows", "highlights",
        "sharpen", "effects", "adjust",
      ],
    },
    {
      // Its own tile because it is a different job: set the black and white
      // points and the midtones against the histogram, with the photo updating
      // as you drag. It also records into the op log as `Op::Levels`, which the
      // Adjustments sliders do not (ADR-052).
      id: "levels",
      get label() { return t("commands.tool.enhance.levels"); },
      get description() { return t("commands.tool.enhance.levels.body"); },
      icon: ToolIcons.EnhanceLevelsIcon,
      tool: "effects",
      mode: "levels",
      keywords: [
        "levels", "black point", "white point", "midtones", "gamma",
        "histogram", "tones", "exposure",
      ],
    },
    {
      // Its own tile because it is a different job again: one click for a whole
      // look, rather than five sliders. Each preset is a named stack of the
      // Adjustments filters (src/presets.rs) and commits as ONE undo step —
      // the four-button Quick Adjust grid inside Adjustments cost two.
      id: "presets",
      get label() { return t("commands.tool.enhance.presets"); },
      get description() { return t("commands.tool.enhance.presets.body"); },
      icon: ToolIcons.EnhancePresetsIcon,
      tool: "effects",
      mode: "presets",
      keywords: [
        "presets", "looks", "filters", "vivid", "fade", "warm", "cool",
        "one click", "color", "color", "style",
        // The six added in the twelve-preset pass. "black and white" is the
        // phrase people actually type; "mono" and "noir" are the labels.
        "mono", "black and white", "monochrome", "noir", "airy", "moody",
        "recover", "highlights", "lift", "shadows",
      ],
    },
    {
      // ONE sub-tool spanning two eraser modes: `rembg` is the entry, and
      // AISettings' own toggle reaches `inpaint`. The 33-sub-tool count in the
      // brief is what confirms this is one tile and not three.
      id: "ai",
      get label() { return t("commands.tool.enhance.ai"); },
      get description() { return t("commands.tool.enhance.ai.body"); },
      icon: ToolIcons.EnhanceAIIcon,
      tool: "ai",
      mode: "rembg",
      keywords: [
        "ai", "background removal", "rembg", "object removal", "inpaint",
        "upscale", "replicate",
      ],
      // Replicate-backed: the image is uploaded and a model runs on it.
      tier: "pro",
      requiresNetwork: true,
      openOffline: true,
    },
  ],
};

// ── Select ───────────────────────────────────────────────────────────────────
// The existing six, unchanged — already one exclusive set (`SelectionKind`,
// collapsed onto one axis in v7.47 / ADR-022). A straight re-parent: zero
// behavior change, zero new state.
const selectGroup: ToolGroupDefinition = {
  id: "select",
  get label() { return t("commands.tool.select"); },
  icon: ToolIcons.SelectIcon,
  get description() { return t("commands.tool.select.body"); },
  shortcutKey: "2",
  subTools: [
    {
      id: "magic-wand",
      get label() { return t("commands.tool.select.magicWand"); },
      get description() { return t("commands.tool.select.magicWand.body"); },
      icon: ToolIcons.SelectMagicWandIcon,
      tool: "select",
      mode: "wand",
      cursor: "crosshair",
      keywords: ["wand", "flood fill", "tolerance", "magic"],
    },
    {
      id: "edge-aware",
      get label() { return t("commands.tool.select.edgeAware"); },
      get description() { return t("commands.tool.select.edgeAware.body"); },
      icon: ToolIcons.SelectEdgeAwareIcon,
      tool: "select",
      mode: "edge",
      cursor: "crosshair",
      keywords: ["edge", "sobel", "outline", "boundary"],
    },
    {
      id: "magnetic-lasso",
      get label() { return t("commands.tool.select.magneticLasso"); },
      get description() { return t("commands.tool.select.magneticLasso.body"); },
      icon: ToolIcons.SelectMagneticLassoIcon,
      tool: "select",
      mode: "lasso",
      cursor: "crosshair",
      keywords: ["lasso", "magnetic", "anchors", "path", "trace"],
    },
    {
      id: "color-range",
      get label() { return t("commands.tool.select.colorRange"); },
      get description() { return t("commands.tool.select.colorRange.body"); },
      icon: ToolIcons.SelectColorRangeIcon,
      tool: "select",
      mode: "colorRange",
      cursor: "crosshair",
      keywords: ["color range", "color range", "similar", "hue", "sample"],
    },
    {
      id: "rectangle",
      get label() { return t("commands.tool.select.rectangle"); },
      get description() { return t("commands.tool.select.rectangle.body"); },
      icon: ToolIcons.SelectRectangleIcon,
      tool: "select",
      mode: "rect",
      cursor: "crosshair",
      keywords: ["rectangle", "marquee", "box", "drag"],
    },
    {
      id: "ellipse",
      get label() { return t("commands.tool.select.ellipse"); },
      get description() { return t("commands.tool.select.ellipse.body"); },
      icon: ToolIcons.SelectEllipseIcon,
      tool: "select",
      mode: "ellipse",
      cursor: "crosshair",
      keywords: ["ellipse", "circle", "oval", "marquee"],
    },
  ],
};

// ── Create ───────────────────────────────────────────────────────────────────
// The widest group at 12. Absorbs Paint, Stamps, Shapes, the hand Eraser and
// Text, so the panel switch here MUST route on sub-tool rather than on legacy
// tool id — five different `ToolType`s feed this one group.
const createGroup: ToolGroupDefinition = {
  id: "create",
  get label() { return t("commands.tool.create"); },
  icon: ToolIcons.CreateIcon,
  get description() { return t("commands.tool.create.body"); },
  shortcutKey: "3",
  subTools: [
    {
      id: "brush",
      get label() { return t("commands.tool.create.brush"); },
      get description() { return t("commands.tool.create.brush.body"); },
      icon: ToolIcons.CreateBrushIcon,
      tool: "brush",
      mode: "paint",
      cursor: "crosshair",
      keywords: ["brush", "paint", "freehand", "draw"],
    },
    {
      id: "pen",
      get label() { return t("commands.tool.create.pen"); },
      get description() { return t("commands.tool.create.pen.body"); },
      icon: ToolIcons.CreatePenIcon,
      tool: "brush",
      mode: "pen",
      cursor: "crosshair",
      keywords: ["pen", "bezier", "path", "vector", "curve"],
    },
    {
      id: "clone-stamp",
      get label() { return t("commands.tool.create.cloneStamp"); },
      get description() { return shortcutLabel(t("commands.tool.create.cloneStamp.body")); },
      icon: ToolIcons.CreateCloneStampIcon,
      tool: "stamp",
      mode: "clone",
      cursor: "crosshair",
      keywords: ["clone", "heal", "duplicate", "source point"],
    },
    {
      id: "blur-brush",
      get label() { return t("commands.tool.create.blurBrush"); },
      get description() { return t("commands.tool.create.blurBrush.body"); },
      icon: ToolIcons.CreateBlurBrushIcon,
      tool: "brush",
      mode: "blur",
      cursor: "crosshair",
      keywords: ["blur", "soften", "smudge", "brush"],
    },
    {
      // This is the ONLY Eraser now, and it is the one in AISettings, sitting
      // directly beside Magic Eraser exactly as the brief lists them.
      //
      // There used to be a second: Paint's `brushMode: "erase"`, unreachable
      // since its tile left PAINT_MODES (ORPHAN O-1) and kept dormant on the
      // chance a persisted value still named it. **Deleted 10-01-2026 (Chris).**
      // A stored "erase" now falls back to "paint" through the validator that
      // exists for exactly that, so the name is unambiguous again.
      id: "eraser",
      get label() { return t("commands.tool.create.eraser"); },
      get description() { return t("commands.tool.create.eraser.body"); },
      icon: ToolIcons.CreateEraserIcon,
      tool: "ai",
      mode: "brush",
      cursor: "crosshair",
      keywords: ["eraser", "erase", "rub out", "delete pixels"],
    },
    {
      id: "magic-eraser",
      get label() { return t("commands.tool.create.magicEraser"); },
      get description() { return t("commands.tool.create.magicEraser.body"); },
      // NOT `Wand2` — that is the SELECT group's Magic Wand, still on it a
      // hundred lines up. Two different tools sharing one glyph read as the
      // same feature in two places.
      icon: ToolIcons.CreateMagicEraserIcon,
      tool: "ai",
      mode: "magic",
      cursor: "crosshair",
      keywords: ["magic eraser", "patchmatch", "inpaint", "content aware"],
    },
    {
      // Text's `background` and `ocr` modes stay reachable inside TextSettings'
      // own toggle — ORPHAN O-2/O-3, no sub-tool tile in the brief.
      id: "text",
      get label() { return t("commands.tool.create.text"); },
      get description() { return t("commands.tool.create.text.body"); },
      icon: ToolIcons.CreateTextIcon,
      tool: "text",
      mode: "text",
      cursor: "text",
      keywords: ["text", "type", "caption", "label", "words"],
    },
    {
      // Text's third mode, promoted to a sub-tool of its own so it is reachable
      // from the rail rather than only from inside the Text panel. Reads text
      // out of the image; no canvas gesture, so no cursor and it idles.
      id: "ocr",
      get label() { return t("commands.tool.create.ocr"); },
      get description() { return t("commands.tool.create.ocr.body"); },
      icon: ToolIcons.CreateOCRIcon,
      tool: "text",
      mode: "ocr",
      keywords: ["ocr", "read text", "extract", "scan", "recognize"],
      // Replicate-backed too — `useAIJob`'s "ocr" job. Easy to miss, because
      // it lives under Create with the drawing tools rather than next to AI.
      tier: "pro",
      requiresNetwork: true,
      // Opens with online features off (12-01-2026), like Enhance › AI: the
      // panel says the switch is off and its button stays off, and useAIJob
      // refuses the upload. A tile nobody could open hid OCR from everyone.
      openOffline: true,
    },
    {
      id: "shapes",
      get label() { return t("commands.tool.create.shapes"); },
      get description() { return t("commands.tool.create.shapes.body"); },
      icon: ToolIcons.CreateShapesIcon,
      tool: "shapes",
      mode: "shapes",
      cursor: "crosshair",
      keywords: ["shape", "rectangle", "circle", "box", "hand-drawn"],
    },
    {
      // `shapesMode: "pens"` is labeled "Pins" in toolModes.ts but carries a
      // MapPin icon and drives PIN_LABELS (Numbers / Letters) — it is the
      // pin-drop feature, not the Bézier pen. The brief separates the two
      // correctly; the stale label is what made them look like one thing.
      id: "pins",
      get label() { return t("commands.tool.create.pins"); },
      get description() { return t("commands.tool.create.pins.body"); },
      icon: ToolIcons.CreatePinsIcon,
      tool: "shapes",
      mode: "pens",
      cursor: "crosshair",
      keywords: ["pin", "marker", "numbers", "letters", "annotate", "callout"],
    },
    {
      // Multi-select (Night 10-22). No canvas gesture of its own in dispatch
      // (useEffectiveTool idles it): AnnotationSelectionLayer takes the press —
      // click to pick, marquee to pick everything inside, drag to move. Shares
      // the Shapes tool and carries NO mode, like the Edit tiles that share
      // `crop`: it lives on the stored key (routeState.test.ts).
      id: "select-objects",
      get label() { return t("commands.tool.create.selectObjects"); },
      get description() { return t("commands.tool.create.selectObjects.body"); },
      icon: ToolIcons.CreateSelectObjectsIcon,
      tool: "shapes",
      hiddenFromRail: true,
      keywords: ["select", "multi", "several", "align", "distribute", "marquee", "group"],
    },
    {
      // One name everywhere (Night 10-28): this tile, the panel header, the
      // palette and docs/04-Features.md. "Arrows & Shapes" sat next to the
      // Shapes tile and read as the same tool. The id stays `arrow` — URLs.
      id: "arrow",
      get label() { return t("commands.tool.create.arrow"); },
      get description() { return t("commands.tool.create.arrow.body"); },
      icon: ToolIcons.CreateArrowIcon,
      tool: "shapes",
      mode: "arrows",
      cursor: "crosshair",
      keywords: [
        "arrow", "pointer", "annotate", "single", "double",
        "diagram", "flowchart", "process", "decision", "database", "cylinder",
        "document", "cloud", "callout", "block arrow", "chevron", "lucidchart", "draw.io",
      ],
    },
    {
      id: "emoji",
      get label() { return t("commands.tool.create.emoji"); },
      get description() { return t("commands.tool.create.emoji.body"); },
      icon: ToolIcons.CreateEmojiIcon,
      tool: "stamp",
      mode: "emojis",
      cursor: "crosshair",
      keywords: ["emoji", "sticker", "reaction", "face"],
    },
    {
      id: "stamps",
      get label() { return t("commands.tool.create.stamps"); },
      // A Text mode since v17 (ADR-109), like OCR: a stamp is a text, so the
      // Text tool's click, re-edit, move and rotate all apply to it. The id
      // stays `stamps` — URLs.
      get description() { return t("commands.tool.create.stamps.body"); },
      icon: ToolIcons.CreateStampsIcon,
      tool: "text",
      mode: "stamps",
      cursor: "crosshair",
      keywords: ["stamp", "red", "marker", "approved", "rejected", "draft", "confidential", "paid"],
    },
  ],
};

// ── Edit ─────────────────────────────────────────────────────────────────────
// Every live sub-tool here is an EXISTING section card. TransformCropSettings
// already renders Crop / Transform / Color Picker; LayerSettings already
// renders Move-or-Resize Layer / Guides / Background Canvas Size. The brief is
// describing structure the app has, which is why this group needs no invention
// — but it is also why three tiles share `crop` and three share `arrow`, and
// therefore why sub-tool identity is a field rather than a derivation.
const editGroup: ToolGroupDefinition = {
  id: "edit",
  get label() { return t("commands.tool.edit"); },
  icon: ToolIcons.EditIcon,
  get description() { return t("commands.tool.edit.body"); },
  shortcutKey: "4",
  subTools: [
    {
      id: "crop",
      get label() { return t("commands.tool.edit.crop"); },
      get description() { return t("commands.tool.edit.crop.body"); },
      icon: ToolIcons.EditCropIcon,
      tool: "crop",
      cursor: "crosshair",
      keywords: ["crop", "trim", "ratio", "aspect"],
    },
    {
      id: "transform",
      get label() { return t("commands.tool.edit.transform"); },
      get description() { return t("commands.tool.edit.transform.body"); },
      icon: ToolIcons.EditTransformIcon,
      tool: "crop",
      keywords: ["transform", "flip", "rotate", "mirror"],
    },
    // ── Perspective, as THREE sub-tools ────────────────────────────────────
    // One quad, three drag rules — and in this registry a rule IS a sub-tool,
    // because that is how every other multi-mode tool surfaces its modes.
    // Select's six kinds, Paint's four brushes and Resize's two modes are all
    // group sub-tools backed by one ToolType; SubtoolRow renders the group, so
    // a mode with no sub-tool of its own has nowhere to appear. Shipping this
    // as a single tile left the three rules unreachable — the tool worked and
    // the picker did not exist.
    //
    // All three carry `tool: "perspective"` and differ only in `mode`, so
    // `subToolForToolMode` resolves each one exactly (they are not part of the
    // six ambiguous Edit tiles that share a tool with no mode).
    //
    // The slot was held by a single `comingSoon` entry since the five-group
    // restructure. Coming Soon carries no `tool` BY TYPE, so nothing downstream
    // had ever resolved a route or palette entry for it and switching it on is
    // purely additive.
      // THREE TILES, one per drag rule — ADR-034 decision 1, RESTORED by
      // ADR-036 after v8.44/v8.45 briefly collapsed them into one tile with an
      // in-panel row. The collapse was a fix for the wrong thing: the reported
      // symptom ("none of them highlight") was the FOURTH copy of the sub-mode
      // axis in activateSubTool.ts, not the placement. With that copy deleted
      // (one `selectModeOf()` now) each tile lights on its own mode, which is
      // what was wanted all along — and the toolbar keeps one rule for where
      // modes live: sibling tiles in SubtoolRow, same as Select and Paint.
      //
      // Each entry MUST carry its `mode`: `useActiveSubTool` keeps the stored
      // key only while `stored.subTool.mode === the live mode`, so the mode is
      // what makes the RIGHT one of the three light rather than all or none.
    {
      id: "perspective",
      get label() { return t("commands.tool.edit.perspective"); },
      get description() { return t("commands.tool.edit.perspective.body"); },
      icon: ToolIcons.EditPerspectiveIcon,
      tool: "perspective",
      mode: "perspective",
      cursor: "crosshair",
      keywords: [
        "perspective", "keystone", "trapezoid", "receding", "depth", "warp",
      ],
    },
    {
      id: "distort",
      get label() { return t("commands.tool.edit.distort"); },
      get description() { return t("commands.tool.edit.distort.body"); },
      icon: ToolIcons.EditDistortIcon,
      tool: "perspective",
      mode: "distort",
      cursor: "crosshair",
      keywords: [
        "distort", "perspective", "corner pin", "free transform", "warp",
        "four point", "quad",
      ],
    },
    {
      id: "skew",
      get label() { return t("commands.tool.edit.skew"); },
      get description() { return t("commands.tool.edit.skew.body"); },
      icon: ToolIcons.EditSkewIcon,
      tool: "perspective",
      mode: "skew",
      cursor: "crosshair",
      keywords: ["skew", "shear", "slant", "italic", "lean", "parallel"],
    },
    {
      // Maps to `crop` PLUS the panel's existing Color Picker toggle — which is
      // exactly what clicking that toggle does today, so this is a shortcut to
      // an existing state rather than a new activation path.
      id: "color-picker",
      get label() { return t("commands.tool.edit.colorPicker"); },
      get description() { return t("commands.tool.edit.colorPicker.body"); },
      icon: ToolIcons.EditColorPickerIcon,
      tool: "crop",
      preselect: { colorPicker: true },
      cursor: "crosshair",
      keywords: ["color picker", "color picker", "eyedropper", "sample", "pick"],
    },
    {
      // Label went "Resize Layer" -> "Layers" in v8.38 when the panel grew
      // the layer dropdown + the mask controls (moved from Review's per-row
      // buttons) — it stopped being only a resize tile. The ID stays
      // `resize-layer` on purpose: ids get renamed during the registry
      // migration only (CLAUDE.md known-debt rule).
      id: "resize-layer",
      get label() { return t("commands.tool.edit.resizeLayer"); },
      get description() { return t("commands.tool.edit.resizeLayer.body"); },
      icon: ToolIcons.EditResizeLayerIcon,
      tool: "arrow",
      keywords: ["layers", "resize layer", "move layer", "scale layer", "reposition", "layer mask"],
    },
    {
      id: "canvas-size",
      get label() { return t("commands.tool.edit.canvasSize"); },
      get description() { return t("commands.tool.edit.canvasSize.body"); },
      icon: ToolIcons.EditCanvasSizeIcon,
      tool: "arrow",
      keywords: ["canvas size", "background", "artboard", "extend", "pad"],
    },
    {
      // Live, not Coming Soon: the guides overlay is built and works. The
      // earlier Ruler ICON was the problem — it read as a measurement tool
      // that doesn't exist. Grid2x2 says "alignment lines" without promising
      // a ruler. No canvas gesture of its own (guides are added from the
      // panel, then dragged on the existing overlay), so no cursor.
      id: "guides",
      get label() { return t("commands.tool.edit.guides"); },
      get description() { return t("commands.tool.edit.guides.body"); },
      icon: ToolIcons.EditGuidesIcon,
      tool: "arrow",
      keywords: ["guides", "horizontal", "vertical", "snap", "alignment"],
    },
    {
      // The rulers + grid overlay, moved out of Settings (it was a tab there,
      // which is where you go to configure the app, not to reach for a tool
      // mid-edit). Shares `tool: "arrow"` with Guides and Layers — the same
      // pattern those two already use — and picks its panel by `section`.
      id: "rulers",
      get label() { return t("commands.tool.edit.rulers"); },
      get description() { return t("commands.tool.edit.rulers.body"); },
      icon: ToolIcons.EditRulersIcon,
      tool: "arrow",
      keywords: ["rulers", "ruler", "grid", "guides", "units", "inches", "cm", "golden ratio"],
    },
  ],
};

// ── Batch ────────────────────────────────────────────────────────────────────
// Legacy id `emoji` — retained, load-bearing for persistence and the existing
// `#/tool/batch` slug. Gated on 2+ photos, same as today.
const batchGroup: ToolGroupDefinition = {
  id: "batch",
  get label() { return t("commands.tool.batch"); },
  icon: ToolIcons.BatchIcon,
  get description() { return t("commands.tool.batch.body"); },
  shortcutKey: "5",
  subTools: [
    {
      id: "logo",
      get label() { return t("commands.tool.batch.logo"); },
      get description() { return t("commands.tool.batch.logo.body"); },
      icon: ToolIcons.BatchLogoIcon,
      tool: "emoji",
      mode: "logo",
      keywords: ["logo", "watermark", "brand", "bulk"],
    },
    {
      id: "text",
      get label() { return t("commands.tool.batch.text"); },
      get description() { return t("commands.tool.batch.text.body"); },
      icon: ToolIcons.BatchTextIcon,
      tool: "emoji",
      mode: "text",
      keywords: ["text", "caption", "bulk", "overlay"],
    },
    {
      // `toolModes.ts`'s legacy emoji row and `BATCH_TOOL_MODES` in
      // BatchSettings carry the same label; all three move together.
      id: "crop",
      get label() { return t("commands.tool.batch.crop"); },
      get description() { return t("commands.tool.batch.crop.body"); },
      icon: ToolIcons.BatchCropIcon,
      tool: "emoji",
      mode: "crop",
      keywords: [
        "crop",
        "carousel",
        "aspect ratio",
        "same size",
        "bulk",
        "batch",
        "exception",
        "odd one out",
        "except",
        "exclude",
        "skip",
        "most",
      ],
    },
    {
      id: "rename",
      get label() { return t("commands.tool.batch.rename"); },
      get description() { return t("commands.tool.batch.rename.body"); },
      icon: ToolIcons.BatchRenameIcon,
      tool: "emoji",
      mode: "rename",
      keywords: ["rename", "filename", "bulk", "sequence"],
    },
    {
      id: "ai-rename",
      get label() { return t("commands.tool.batch.aiRename"); },
      get description() { return t("commands.tool.batch.aiRename.body"); },
      icon: ToolIcons.BatchAIRenameIcon,
      tool: "emoji",
      mode: "airename",
      keywords: [
        "ai rename",
        "smart rename",
        "describe",
        "content",
        "auto name",
        "bulk",
      ],
    },
    {
      // Night 11-21 (231, ADR-108): remove location (or all camera info) from
      // every photo's stored file. Main | Exceptions like the others.
      id: "stripinfo",
      get label() { return t("commands.tool.batch.stripinfo"); },
      get description() { return t("commands.tool.batch.stripinfo.body"); },
      icon: ToolIcons.BatchStripinfoIcon,
      tool: "emoji",
      mode: "stripinfo",
      keywords: ["strip", "exif", "gps", "location", "privacy", "metadata", "camera info", "bulk"],
    },
    {
      // Night 10-28 (227): one size, format and quality for the whole
      // gallery, from each stored original. Main | Exceptions like Crop.
      id: "resize",
      get label() { return t("commands.tool.batch.resize"); },
      get description() { return t("commands.tool.batch.resize.body"); },
      icon: ToolIcons.BatchResizeIcon,
      tool: "emoji",
      mode: "resize",
      keywords: ["resize", "compress", "shrink", "width", "long edge", "kb", "webp", "bulk"],
    },
    {
      // Night 11-21 (230, ADR-108): boxes drawn once, pixelated / blurred /
      // filled on every photo in the same place. Main | Exceptions.
      id: "redact",
      get label() { return t("commands.tool.batch.redact"); },
      get description() { return t("commands.tool.batch.redact.body"); },
      icon: ToolIcons.BatchRedactIcon,
      tool: "emoji",
      mode: "redact",
      keywords: ["redact", "hide", "pixelate", "blur", "censor", "privacy", "screenshot", "email", "bulk"],
    },
  ],
};

/** The five groups, in rail order. Digits 1-5 follow this order. */
export const TOOL_GROUPS: readonly ToolGroupDefinition[] = [
  enhanceGroup,
  selectGroup,
  createGroup,
  editGroup,
  batchGroup,
];

// ── Derived lookups ──────────────────────────────────────────────────────────
// Built once from TOOL_GROUPS. Nothing below is hand-maintained; if a table
// here disagreed with the groups above, that would be the fourth-copy bug
// again, one level down.

/** Globally-unique key for a sub-tool. Sub-tool ids are unique only WITHIN a
 *  group — Create and Batch both have a `text` — so anything holding a flat
 *  map keys on this. The route form is the same string: `create/text`. */
export function subToolKey(group: ToolGroupId, subToolId: string): string {
  return `${group}/${subToolId}`;
}

export interface ResolvedSubTool {
  group: ToolGroupDefinition;
  subTool: SubToolDefinition;
  key: string;
}

const BY_KEY: ReadonlyMap<string, ResolvedSubTool> = (() => {
  const map = new Map<string, ResolvedSubTool>();
  for (const group of TOOL_GROUPS) {
    for (const subTool of group.subTools) {
      map.set(subToolKey(group.id, subTool.id), { group, subTool, key: subToolKey(group.id, subTool.id) });
    }
  }
  return map;
})();

const GROUP_BY_ID: ReadonlyMap<string, ToolGroupDefinition> = new Map(
  TOOL_GROUPS.map((g) => [g.id, g]),
);

/** Every sub-tool, flattened, in rail order. The palette, the route table and
 *  the contract test all walk this. */
export const ALL_SUB_TOOLS: readonly ResolvedSubTool[] = [...BY_KEY.values()];

/** Only the ones that actually go somewhere. Coming Soon items are excluded by
 *  construction, which is what makes them unreachable by route and palette
 *  rather than merely rendered disabled. */
export const LIVE_SUB_TOOLS: readonly (ResolvedSubTool & { subTool: LiveSubTool })[] =
  ALL_SUB_TOOLS.filter(
    (r): r is ResolvedSubTool & { subTool: LiveSubTool } => !r.subTool.comingSoon,
  );

export function groupById(id: string): ToolGroupDefinition | undefined {
  return GROUP_BY_ID.get(id.toLowerCase());
}

export function resolveSubTool(
  group: string,
  subToolId: string,
): ResolvedSubTool | undefined {
  return BY_KEY.get(subToolKey(group.toLowerCase() as ToolGroupId, subToolId.toLowerCase()));
}

export function subToolByKey(key: string): ResolvedSubTool | undefined {
  return BY_KEY.get(key);
}

/** The sub-tool a group activates when you click its rail tile: its first
 *  live one. (Last-used-per-group would be nicer and is deliberately NOT done
 *  here — it needs persisted state, and this restructure is scoped to stay out
 *  of the persisted store. Parked in the migration map.) */
export function defaultSubToolOf(group: ToolGroupDefinition): LiveSubTool {
  const first = group.subTools.find((s): s is LiveSubTool => !s.comingSoon);
  // Every group ships at least one live sub-tool; a group that didn't would be
  // a rail tile that does nothing, so fail loudly at module load rather than
  // silently rendering a dead tile.
  if (!first) throw new Error(`Tool group "${group.id}" has no live sub-tools`);
  return first;
}

/** Best-effort reverse lookup: which sub-tool does this (tool, mode) pair mean?
 *
 *  Used to re-derive the active sub-tool after a reload, and whenever something
 *  outside the toolbar changes the tool (a legacy route, `TOOL_BY_KEY`, a
 *  panel's own mode toggle). Ambiguous for the six Edit sub-tools that share a
 *  tool — first match wins, which is why the store tracks the active sub-tool
 *  explicitly and only falls back to this. */
export function subToolForToolMode(
  tool: ToolType,
  mode: string | undefined,
): ResolvedSubTool | undefined {
  const live = LIVE_SUB_TOOLS.filter((r) => r.subTool.tool === tool);
  if (!live.length) return undefined;
  if (mode !== undefined) {
    const exact = live.find((r) => r.subTool.mode === mode);
    if (exact) return exact;
  }
  return live.find((r) => r.subTool.mode === undefined) ?? live[0];
}

/** Group digits, for `useKeyboardShortcuts` and ShortcutModal. Derived. */
export const GROUP_BY_KEY: Readonly<Record<string, ToolGroupId>> = Object.freeze(
  Object.fromEntries(
    TOOL_GROUPS.map((g) => [`Digit${g.shortcutKey}`, g.id]),
  ),
);
