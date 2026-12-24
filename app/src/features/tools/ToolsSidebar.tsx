// ===== FILE: app/src/features/tools/ToolsSidebar.tsx =====
// Item 7: "effects" replaces "blur" — includes brightness, contrast, blur
import type { MeasureApply } from "./settings/ResizeSettings";
import { motion } from "framer-motion";
import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useScrollMore } from "@/hooks/useScrollMore";
import { slideFromLeft } from "@/lib/animations";
import type {
  ToolType,
  StampSettings as StampSettingsType,
  ToolSettings,
} from "@/lib/types";
import type { ExportFormat } from "@/lib/exportImage";
import type { StampMode } from "./settings/StampSettings";
import type { ShapesMode } from "@/stores/useToolStore";
import { useToolStore } from "@/stores/useToolStore";
import type { AdjustControls, LevelsControls, PresetControls } from "@/hooks/useTransforms";
import { LevelsSettings } from "./settings/LevelsSettings";
import { PresetsSettings } from "./settings/PresetsSettings";
import { ToolGrid } from "./ToolGrid";
import { SubtoolRow } from "./SubtoolRow";
import { useActiveSubTool } from "./activateSubTool";
import { StampSettingsPanel } from "./settings/StampSettings";
import { PanelCloseButton } from "@/components/ui/panel-close-button";
import { TransformCropSettings } from "./settings/TransformCropSettings";
import type { PastePlacementActions } from "@/features/canvas/pastePlacementActions";
import {
  LayerSettings,
  type LayerMaskControls,
  type LayerOverlayControls,
} from "./settings/LayerSettings";
import type { LayerInfo } from "@/hooks/useEngineCore";
import { SelectSettings } from "./settings/SelectSettings";
import { PerspectiveSettings } from "./settings/PerspectiveSettings";
import type { SelectionControls } from "./settings/SelectSettings";
import type { PlacementCell } from "@/components/PlacementGrid";
import { ResizeSettings } from "./settings/ResizeSettings";
import { EffectsSettings } from "./settings/EffectsSettings";
import { ShapesSettings } from "./settings/ShapeSettings";
import { SelectObjectsSettings } from "./settings/SelectObjectsSettings";
import { BatchSettings } from "./settings/BatchSettings";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { ImageHorseTool } from "stamp_tool";
import { PaintSettings } from "./settings/PaintSettings";
import { TextSettings } from "./settings/TextSettings";
import { AISettings } from "./settings/AISettings";
import type { AIResultPixels } from "@/hooks/useAIJob";
import { RulersGridsPane } from "@/components/RulersGridsPane";
import type { Preferences } from "@/lib/preferences";
import { MASTER_BAR_CONTENT_BOX } from "@/components/master-bar/constants";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { PerPhotoRegion } from "./PerPhotoRegion";
import { HistogramFooter, useHistogramPinned, type HistogramFooterProps } from "./HistogramFooter";
import type { HistMode } from "@/features/canvas/HistogramView";
import { HISTOGRAM_FOOTER_SUB_TOOLS } from "./histogramFooterTools";
import { PhotoFooter } from "./PhotoFooter";
import { PanelBudgetProvider, usePanelBudget } from "@/components/ui/panel-density";

/** Panels whose values belong to the open photo (skeleton plan §1): the rest —
 *  brush, stamp, shapes, text, select, AI, batch — are per-tool settings and
 *  must not change, lock or carry a photo name when the photo does. */
/**
 * SUB-TOOL ids whose panel holds values belonging to ONE photo, and must lock
 * through a switch rather than keep showing the last photo's numbers.
 *
 * KEYED ON THE SUB-TOOL, NOT THE TOOL. This used to be a set of tool ids, which
 * stopped meaning what it said the moment the five-group restructure moved
 * panels onto sub-tools: `crop` also hosts Transform and Color Picker, `arrow`
 * also hosts Rulers and Grid, and `perspective` is three tiles. The symptom was
 * already visible as the `showRulersPanel` carve-out at the call site — a
 * special case bolted on because the set said "tool" where it meant "sub-tool".
 *
 * Per-photo is decided from `docs/06.1-UI-Consistency.md` §9, whose table lists the
 * panels in each kind. The ones left OUT deliberately:
 *   - `rulers` — an app preference, not a per-photo value
 *   - `select`, `batch` — the selection is cleared by `usePhotoSwitchReset`, and
 *     Batch › Crop's frame is the one batch value that is per-photo
 *   - every Create sub-tool — a brush size does not change because the photo did
 */
const PER_PHOTO_SUB_TOOLS: ReadonlySet<string> = new Set([
  // Enhance
  "compress", // Resize & Compress — W/H, quality
  "levels", // the curve
  // One-shot by §9, but its latched sliders and edited dots describe the photo
  // on screen, so they lock through a switch rather than show the last one's.
  "adjustments",
  // Edit
  "crop", // the crop box
  "perspective",
  "distort",
  "skew",
  "resize-layer", // the layer list
  "canvas-size", // W/H
  "guides",
]);

interface ToolsSidebarProps {
  /** Live preferences for the Rulers panel (Edit → Rulers). Optional so every
   *  other embedding of this sidebar keeps working without them. */
  rulersPrefs?: Preferences;
  /** Patch preferences from the Rulers panel. */
  onRulersChange?: (patch: Partial<Preferences>) => void;

  onClose: () => void;
  activeTool: ToolType;
  stampSettings: StampSettingsType;
  onStampSettingsChange: (s: StampSettingsType) => void;
  /** Place the selected object into one of the nine grid cells (Text / Shape). */
  onPlace?: (cell: PlacementCell) => void;
  /** Kind of the currently-selected object — gates the placement grid to the
   *  matching panel (text grid only when a text is selected, etc.). */
  selectedKind?: "text" | "shape" | null;
  /** Selection tools — the Select tool's panel controls. */
  selection?: SelectionControls;
  /** Move-layer toggle — Layer Settings tool. */
  moveActive?: boolean;
  onToggleMove?: () => void;
  /** Layer stack + selection + mask controls for the Layers panel (v8.38) —
   *  the same data/handlers ReviewPanel gets, one selection driving all. */
  layers?: LayerInfo[];
  onSelectLayer?: (id: number) => void;
  layerMask?: LayerMaskControls;
  /** Color Overlay controls for the selected layer — same one-set-per-panel
   *  shape as `layerMask`, acting on whatever the panel's dropdown selected. */
  layerOverlay?: LayerOverlayControls;
  /** Embedded mode: render the inner content as a plain flex column (no fixed
   *  positioning / panel chrome / slide animation) so it can fill the compact
   *  master bar's content area instead of floating as its own panel. */
  embedded?: boolean;
  /** Show the hover-reveal close in the top-left corner. Wide desktop layout
   *  only — AppShell passes false whenever the dock, the narrow drawers or the
   *  compact top bar are in play, where the chrome owns open/close instead. */
  closable?: boolean;
  /** Total photos in the gallery — drives the Compress panel's count. (It used
   *  to pluralize the Download footer's label too; Export moved to the bar.) */
  exportFormat: ExportFormat;
  onExportFormatChange?: (f: ExportFormat) => void;
  onFlipH: () => void;
  onFlipV: () => void;
  onRotate90Cw: () => void;
  /** "Resize Layer" — see `TransformCropSettingsProps.onResizeLayer`. */
  onResizeLayer?: () => void;
  /** A paste waiting to be placed — see `LayerSettingsProps.pendingPaste`. */
  pendingPaste?: PastePlacementActions | null;

  /** Enhance › Levels: live preview and commit (useTransforms). */
  levels?: LevelsControls;
  /** Enhance › Adjustments preview session. */
  adjust?: AdjustControls;
  presets?: PresetControls;
  imageReady: boolean;
  /** The compression Apply (w, h, Rust resampling-filter code); resolves true when the stored file changed. */
  onResize: (newW: number, newH: number, filter: number) => Promise<boolean> | void;
  /** "Apply Resize" — resample only, no re-compression. See AppShell. */
  onResizeOnly: (newW: number, newH: number, filter: number) => Promise<boolean> | void;
  /** Encode what Apply would write and count the bytes (Resize & Compress). */
  measureApply?: MeasureApply;
  /** Photoshop-style Canvas Size resize (no resample) — Layer Settings tool. */
  onResizeCanvas: (w: number, h: number) => void;
  /** Deletes the artboard's Background layer outright. */
  onRemoveCanvas: () => void;
  canRemoveCanvas: boolean;
  imageWidth: number;
  imageHeight: number;
  currentByteSize: number;
  currentMime?: string;
  originalByteSize: number;
  /** Quality the stored bytes were last lossy-encoded at (PhotoEntry). */
  currentEncodeQuality?: number;
  activePhotoId: string | null;
  /** WASM undo count of the active photo (used to re-sync Effects sliders). */
  undoCount: number;
  quality: number;
  appliedQuality: number;
  onQualityChange: (q: number) => void;
  onQualityCommit: (q: number) => void;
  compressProgress: { completed: number; total: number };
  onApplyCrop?: () => void;
  /** Allows the Crop tool ratio buttons to drop a centered crop selection
   *  computed in Rust. Optional — omit to disable ratio buttons. */
  onSetCropSelection?: (
    sel: { x: number; y: number; width: number; height: number } | null,
  ) => void;
  /** Locked aspect ratio for crop drags. `null` = Free (no constraint). */
  cropRatio?: [number, number] | null;
  onCropRatioChange?: (lock: [number, number] | null) => void;
  toolSettings: ToolSettings;
  onToolSettingsChange: (s: ToolSettings) => void;
  // Paint sub-mode (paint / blur / pen / erase)
  brushMode?: "paint" | "blur" | "pen";
  onBrushModeChange?: (mode: "paint" | "blur" | "pen") => void;
  // Color Picker — Edit & Transform tool (bottom of the panel).
  colorPickerActive?: boolean;
  onSetColorPickerActive?: (active: boolean) => void;
  pickedColor?: string;
  /** Re-apply a color from the Color Picker history. */
  onPickColor?: (hex: string) => void;

  // Shapes sub-mode
  shapesMode?: ShapesMode;
  onShapesModeChange?: (mode: ShapesMode) => void;
  // Stamp sub-mode + emoji
  stampSubMode?: StampMode;
  onStampSubModeChange?: (mode: StampMode) => void;
  stampEmoji?: string;
  stampEmojiSize?: number;
  onStampEmojiChange?: (e: string) => void;
  onStampEmojiSizeChange?: (s: number) => void;
  // Bulk-logo (Images / "emoji" tool)
  photos: PhotoEntry[];
  setPhotos: React.Dispatch<React.SetStateAction<PhotoEntry[]>>;
  stampToolRef: React.MutableRefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
  /** Whether the current tier may use Replicate AI (Paid only). */
  aiEnabled?: boolean;
  /** Enhance › Adjustments / Levels / Presets footer histogram. */
  histogram?: HistogramFooterProps;
  /** Apply a finished AI image result (decoded RGBA) back to the canvas. */
  onAIResult: (r: AIResultPixels) => void;
}

export function ToolsSidebar({
  onClose,
  rulersPrefs,
  onRulersChange,
  activeTool,
  stampSettings,
  onStampSettingsChange,
  onPlace,
  selectedKind,
  selection,
  moveActive,
  onToggleMove,
  layers,
  onSelectLayer,
  layerMask,
  layerOverlay,
  embedded = false,
  closable = false,
  exportFormat,
  onExportFormatChange,
  onFlipH,
  onFlipV,
  onRotate90Cw,
  onResizeLayer,
  pendingPaste,
  levels,
  adjust,
  presets,
  imageReady,
  onResize,
  onResizeOnly,
  measureApply,
  onResizeCanvas,
  onRemoveCanvas,
  canRemoveCanvas,
  imageWidth,
  imageHeight,
  currentByteSize,
  currentMime,
  originalByteSize,
  currentEncodeQuality,
  activePhotoId,
  undoCount,
  quality,
  appliedQuality,
  onQualityChange,
  onQualityCommit,
  compressProgress,
  onApplyCrop,
  onSetCropSelection,
  cropRatio,
  onCropRatioChange,
  toolSettings,
  onToolSettingsChange,
  brushMode,
  onBrushModeChange,
  colorPickerActive,
  onSetColorPickerActive,
  pickedColor,
  onPickColor,
  shapesMode,
  onShapesModeChange,
  stampSubMode,
  onStampSubModeChange,
  stampEmoji,
  stampEmojiSize,
  onStampEmojiChange,
  onStampEmojiSizeChange,
  photos,
  setPhotos,
  stampToolRef,
  flushToCanvas,
  syncState,
  aiEnabled = false,
  histogram,
  onAIResult,
}: ToolsSidebarProps) {
  const t = useT();
  // The body scrolls, and on overlay-scrollbar systems (macOS) nothing shows
  // that it does: fade the edge with hidden content and offer a nudge down.
  const bodyRef = useRef<HTMLDivElement>(null);
  const more = useScrollMore(bodyRef);
  // The histogram footer (Adjustments, Levels, Presets) is pinned under the
  // body unless that would leave the settings under its 9rem floor; then it
  // rides at the end of the body's scroll (HistogramFooter).
  const columnRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  // `effects` is two tiles — Adjustments and Levels — told apart by this mode.
  const effectsMode = useToolStore((s) => s.effectsMode);
  const documentRevision = useGalleryStore((s) => s.documentRevision);
  // PHASE 2: the panel switch routes on SUB-TOOL, not on legacy tool id, for
  // the groups that absorbed several old tools. Edit is the case that needs it
  // most — Crop, Transform and Color Picker are all `crop`, so switching on the
  // tool id would render the whole panel three times over and the three tiles
  // would be indistinguishable.
  const activeSubTool = useActiveSubTool();
  const subToolId = activeSubTool?.subTool.id;
  const showHistogram = !!histogram && !!subToolId && HISTOGRAM_FOOTER_SUB_TOOLS.has(subToolId);
  // Owned here, not in the chart: a placement change remounts the footer.
  const [histMode, setHistMode] = useState<HistMode>("rgb");
  const histogramPinned = useHistogramPinned(columnRef, railRef, showHistogram);
  // Adaptive panel density (UI Refinement Day 6): the settings body's own
  // height — the column less the rail, a pinned histogram and the floor —
  // picks compact, regular or comfortable for every panel that opts in with
  // `ToolPanel density="adaptive"`. The body is `flex-1 min-h-0`, sized by
  // the column and never by its content, so the density a panel takes cannot
  // change the height that chose it. One observer, here, for every panel.
  // Keyed on the open tile, so each panel's taller layout is tried — and
  // stepped down if it does not fit — when it opens.
  const panelBudget = usePanelBudget(bodyRef, `${activeTool}:${subToolId ?? ""}:${effectsMode}`);

  /** Which section of TransformCropSettings the lit Edit sub-tool wants. */
  const cropSection =
    subToolId === "transform"
      ? ("transform" as const)
      : subToolId === "color-picker"
        ? ("colorPicker" as const)
        : ("crop" as const);

  /** The Rulers sub-tool shares `tool: "arrow"` with Layers and Guides, but
   *  wants its OWN panel rather than a section of LayerSettings — it edits
   *  preferences, not the document. */
  const showRulersPanel = subToolId === "rulers";

  /** Select objects shares `tool: "shapes"` and has no mode. Without its own
   *  panel it showed ShapesSettings in the LAST mode used, so after Arrows &
   *  Diagram Shapes two tiles opened the same picker (Night 10-28). */
  const showSelectObjectsPanel = subToolId === "select-objects";

  /** Same, for LayerSettings' three sections. */
  const layerSection =
    subToolId === "guides"
      ? ("guides" as const)
      : subToolId === "canvas-size"
        ? ("canvas" as const)
        : ("layer" as const);

  return (
    <motion.div
      variants={embedded ? undefined : slideFromLeft}
      initial={embedded ? undefined : "hidden"}
      animate={embedded ? undefined : "visible"}
      exit={embedded ? undefined : "exit"}
      role="region"
      aria-label={t("commands.toolbar.options")}
      // While it can be closed, a pasted image dragged into it closes it.
      data-paste-yields={closable ? "tools" : undefined}
      // Clicking in here operates ON the current selection — the pen's color
      // and Background controls live in this panel — so it must not count as
      // "clicked away" and end that selection. See PenOverlay's off-canvas
      // finish, which reads raw coordinates and cannot tell panel from page.
      data-pen-keep-selection=""
      className={
        embedded
          ? // Compact master-bar content box: flush below the chrome (top 56 =
            // top-2 + 48px chrome), filling to the status bar.
            MASTER_BAR_CONTENT_BOX
          : // No outer stroke (UI Refinement Day 1, 12-09-2026): the card is
            // told from the canvas by its surface (bg-secondary) and the
            // elevation's own 1px hairline (--shadow-panel), not by a border
            // drawn round it. The docked box (MASTER_BAR_CONTENT_BOX) keeps
            // its border: there it is one outline with the tab strip above,
            // shared with Gallery and Review.
            "group fixed left-3 top-3 bottom-[var(--panel-bottom)] z-[var(--z-panel)] w-[260px] rounded-xl bg-bg-secondary flex flex-col shadow-panel"
      }
    >
      {/* Hover the panel and a close appears in its top-left; the top bar's
          Tools toggle brings it back. Not in the docked master bar, whose
          tab strip already owns open/close. */}
      {closable && <PanelCloseButton label={t("commands.toolbar.close")} onClose={onClose} />}
      {/* The clip lives HERE, not on the fixed shell: the shell must let the
          corner close button hang half outside it, and this wrapper keeps the
          rounded corners trimming the content. It holds the card's two rows —
          the floor-padded body, then the footer flush on the bottom edge — so
          BOTH are trimmed by those corners; the footer's switch-flash tint
          would otherwise paint square corners outside the curve. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit]">
      {/* ⚠️ THE BOTTOM FLOOR LIVES HERE, not on the scrolling body. A scroll
          container's `padding-bottom` is not honoured at the end of its
          overflow content, and neither is an `::after` spacer — measured both:
          with 32px set, the last button's bottom and the card's bottom edge
          were 1px apart. This wrapper does not scroll, so its padding always
          renders, and the buttons get the same inset the header has. Since
          10-02-2026 that inset is the gap to the FOOTER rather than to the
          card edge, which is what a floor becomes once a card has a footer —
          the number is unchanged. */}
      <div ref={columnRef} className="flex min-h-0 flex-1 flex-col pb-panel">
      {/* Tool rail + the active tool's sub-tool rail. `layout` is what makes
          the body below slide rather than jump when the sub-row row-count
          changes (0 -> 1 -> 2 rows). */}
      <motion.div ref={railRef} layout className="p-panel border-b border-border">
        <ToolGrid
          disabledGroups={{
            batch:
              photos.length <= 1
                ? t("commands.toolbar.batchNeedsMore")
                : false,
          }}
        />
        <SubtoolRow disabled={!imageReady} />
      </motion.div>

      <div className="relative flex min-h-0 flex-1 flex-col">
      <motion.div
        ref={bodyRef}
        data-more-above={more.above || undefined}
        data-more-below={more.below || undefined}
        // "position", not `layout`: this body only needs to SLIDE when the
        // sub-tool rows above change count. Full `layout` also animated its
        // SIZE, by scaling the contents — with the histogram footer below it,
        // a photo switch resized the body and every slider measured 49.94 px
        // instead of 50 mid-animation (photo-switch C3, 10-08).
        layout="position"
        // `pb-1.5`, not the full panel inset: a panel's last run of buttons
        // (the Apply button) sits the same 6px off
        // the bottom edge that the master bar's own buttons sit off theirs, so
        // the two chrome edges agree instead of each picking a number
        // (Chris, 2026-09-11 — "follow the reference of top bar, button to
        // edge"). This reverses the older ask for MORE air down here; the
        // comment that described it named a `pb-8` that was no longer in the
        // class, and the 32px token it pointed at was never applied to
        // anything.
        className="scroll-more flex-1 overflow-y-auto px-panel pt-panel pb-1.5 space-y-4 scrollbar-thin"
        // A panel's commit (PanelActionBar `foot`, PanelFoot) sits on this
        // body's lower edge when the settings leave room, and inline when
        // they do not: styles.css "Commit at the foot". Off while the
        // histogram rides INSIDE the body (too short to pin it under), so the
        // chart is never pushed below a stretched panel.
        data-settings-body={showHistogram && !histogramPinned ? "inline" : "foot"}
      >
        <PanelBudgetProvider value={panelBudget}>
        {/* Per-photo panels name their photo, cue every switch and lock while
            one is in flight (PerPhotoRegion). Per-tool panels don't. */}
        <PerPhotoRegion
          enabled={!!subToolId && PER_PHOTO_SUB_TOOLS.has(subToolId)}
        >
        {activeTool === "compress" && (
          <ResizeSettings
            key={`resize-${documentRevision}`}
            disabled={!imageReady}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            currentByteSize={currentByteSize}
            currentMime={currentMime}
            originalByteSize={originalByteSize}
            currentEncodeQuality={currentEncodeQuality}
            activePhotoId={activePhotoId}
            quality={quality}
            appliedQuality={appliedQuality}
            onQualityChange={onQualityChange}
            onQualityCommit={onQualityCommit}
            onResize={onResize}
            onResizeOnly={onResizeOnly}
            measureApply={measureApply}
            exportFormat={exportFormat}
            onExportFormatChange={onExportFormatChange ?? (() => {})}
            compressProgress={compressProgress}
          />
        )}

        {activeTool === "crop" && (
          <TransformCropSettings
            disabled={!imageReady}
            onFlipH={onFlipH}
            onFlipV={onFlipV}
            onRotate90Cw={onRotate90Cw}
            onApplyCrop={onApplyCrop}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            onSetCropSelection={onSetCropSelection}
            cropRatio={cropRatio ?? null}
            onCropRatioChange={onCropRatioChange ?? (() => {})}
            colorPickerActive={colorPickerActive}
            onSetColorPickerActive={onSetColorPickerActive}
            pickedColor={pickedColor}
            onPickColor={onPickColor}
            section={cropSection}
          />
        )}

        {activeTool === "select" && (
          <SelectSettings disabled={!imageReady} selection={selection!} />
        )}

        {/* Perspective takes no controls prop — it reads usePerspectiveStore
            directly, which is what let this tool land without touching
            AppShell. See the note on that store. */}
        {activeTool === "perspective" && (
          <PerspectiveSettings disabled={!imageReady} />
        )}

        {activeTool === "stamp" && (
          <StampSettingsPanel
            settings={stampSettings}
            onChange={onStampSettingsChange}
            activeMode={stampSubMode}
            onModeChange={onStampSubModeChange}
            emoji={stampEmoji}
            emojiSize={stampEmojiSize}
            onEmojiChange={onStampEmojiChange}
            onEmojiSizeChange={onStampEmojiSizeChange}
          />
        )}

        {activeTool === "effects" && effectsMode === "levels" && (
          <LevelsSettings
            // Keyed on the DOCUMENT, not the photo id: the id moves before the
            // load, and a remount then ran begin()/histogram() against the
            // outgoing photo. documentRevision bumps once the pixels are in.
            key={`levels-${documentRevision}`}
            levels={levels}
            imageReady={imageReady}
          />
        )}

        {activeTool === "effects" && effectsMode === "presets" && (
          <PresetsSettings
            // Keyed on the document (see Levels above) so a new photo starts
            // with no preview open, on its own pixels.
            key={`presets-${documentRevision}`}
            presets={presets}
            imageReady={imageReady}
          />
        )}

        {/* Explicitly `=== "adjust"`, not `!== "levels"`: a negated test here
            silently swallowed every mode added later, so Presets would have
            rendered the Adjustments panel. */}
        {activeTool === "effects" && effectsMode === "adjust" && (
          <EffectsSettings
            adjust={adjust}
            imageReady={imageReady}
            activePhotoId={activePhotoId}
            undoCount={undoCount}
          />
        )}

        {activeTool === "arrow" && showRulersPanel && rulersPrefs && onRulersChange && (
          <RulersGridsPane value={rulersPrefs} onChange={onRulersChange} density="adaptive" />
        )}

        {activeTool === "arrow" && !showRulersPanel && (
          <LayerSettings
            disabled={!imageReady}
            moveActive={moveActive ?? false}
            onToggleMove={onToggleMove ?? (() => {})}
            onResizeLayer={onResizeLayer}
            pendingPaste={pendingPaste}
            layers={layers}
            onSelectLayer={onSelectLayer}
            mask={layerMask}
            overlay={layerOverlay}
            stampToolRef={stampToolRef}
            undoCount={undoCount}
            imgW={imageWidth}
            imgH={imageHeight}
            canvasWidth={imageWidth}
            canvasHeight={imageHeight}
            onResizeCanvas={onResizeCanvas}
            onRemoveCanvas={onRemoveCanvas}
            canRemoveCanvas={canRemoveCanvas}
            section={layerSection}
          />
        )}

        {activeTool === "shapes" && showSelectObjectsPanel && <SelectObjectsSettings />}

        {activeTool === "shapes" && !showSelectObjectsPanel && (
          <ShapesSettings
            settings={toolSettings}
            onChange={onToolSettingsChange}
            activeMode={shapesMode}
            onModeChange={onShapesModeChange}
            onPlace={onPlace}
            canPlace={selectedKind === "shape"}
          />
        )}

        {activeTool === "emoji" && (
          <BatchSettings
            photos={photos}
            activePhotoId={activePhotoId}
            setPhotos={setPhotos}
            stampToolRef={stampToolRef}
            flushToCanvas={flushToCanvas}
            syncState={syncState}
          />
        )}

        {activeTool === "brush" && (
          <PaintSettings
            settings={toolSettings}
            onChange={onToolSettingsChange}
            activeMode={brushMode}
            onModeChange={onBrushModeChange}
          />
        )}

        {activeTool === "text" && (
          <TextSettings
            settings={toolSettings}
            onChange={onToolSettingsChange}
            onPlace={onPlace}
            canPlace={selectedKind === "text"}
            aiEnabled={aiEnabled}
            activePhotoId={activePhotoId}
            stampToolRef={stampToolRef}
          />
        )}

        {activeTool === "ai" && (
          <AISettings
            aiEnabled={aiEnabled}
            activePhotoId={activePhotoId}
            stampToolRef={stampToolRef}
            onAIResult={onAIResult}
            settings={toolSettings}
            onChange={onToolSettingsChange}
          />
        )}
        </PerPhotoRegion>
        </PanelBudgetProvider>
        {showHistogram && !histogramPinned && <HistogramFooter {...histogram!} mode={histMode} onModeChange={setHistMode} pinned={false} />}
      </motion.div>
      {/* "More below" — only while something is actually hidden. Outside the
          masked body so the fade doesn't swallow it; tabIndex -1 because the
          keyboard already scrolls the body by tabbing into it. */}
      {more.below && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          title={t("commands.toolbar.scrollMore")}
          onClick={more.scrollDown}
          className="absolute bottom-1 left-1/2 z-[var(--z-canvas-overlay)] flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-bg-tertiary text-text-secondary shadow-sm transition-colors hover:bg-bg-elevated hover:text-text-primary"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      )}
      </div>
      {/* Not gated on imageReady: hiding it mid-switch grew the scroll body,
          dropped its scrollbar and widened every control (photo-switch C3). */}
      {showHistogram && histogramPinned && <HistogramFooter {...histogram!} mode={histMode} onModeChange={setHistMode} />}

      </div>

      {/* THE CARD'S FOOTER — "3 of 12 · IMG_2041.jpg", on every tool, in the
          card's bottom 20px. Outside the scrolling body, so it cannot scroll
          away: the question it answers ("whose photo am I looking at") is one
          you ask mid-panel, not after reading to the end. Outside
          PerPhotoRegion's `inert` lock too, so it stays readable through a
          switch — the one moment the line matters most. Same 20px strip, rule
          and muted text as the Layers panel's "Background · 1 shape" (Chris,
          10-02-2026: "bottom 20px - like layers"), and neither is bold now.

          NOT the "Download & Share {FORMAT}" footer that used to be here — a
          full-width `size="large"` Button under a top border, so a 252px panel
          spent an entire row plus its padding on one action. Export is the
          fifth item in the bar's New · Tools · Gallery · Review run now, in
          both the top bar and the compact master bar, which is where the other
          whole-app actions already are. This one is a 20px line, not a row. */}
      <PhotoFooter />
      </div>
    </motion.div>
  );
}
