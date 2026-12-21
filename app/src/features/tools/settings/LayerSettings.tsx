import { usePublishPanelActions } from "@/features/tools/panelActions";
import { useEffect, useState } from "react";
import {
  Move,
  Scaling,
  Trash2,
  Minus,
  Lock,
  LockOpen,
  Aperture,
  Contrast,
  Check,
  X,
  Eye,
  EyeOff,
  Scissors,
  SquareDashed,
  SquareDashedMousePointer,
} from "lucide-react";
import { ToolButton } from "@/components/ui/tool-button";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { ActionTile } from "@/components/ui/action-tile";
import { SizeSlider } from "@/components/ui/size-slider";
import { useToolStore } from "@/stores/useToolStore";
import { ReselectBar } from "@/components/ui/reselect-bar";
import { SectionHeader } from "@/components/ui/section-header";
import { CanvasResize } from "@/components/CanvasResize";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { useLayerIsEmpty } from "@/hooks/useLayerIsEmpty";
import { useGalleryStore } from "@/stores/useGalleryStore";
import type { ImageHorseTool } from "stamp_tool";
import {
  GUIDE_COLORS,
  OVERLAY_COLORS,
  DEFAULT_OVERLAY_OPACITY,
} from "@/lib/colors";
import { useGuidesStore } from "@/stores/useGuidesStore";
import { cn } from "@/lib/utils";
import type { LayerInfo } from "@/hooks/useEngineCore";
import { SelectField } from "@/components/ui/select-field";
import { PANEL_DIVIDER, PANEL_SECTION } from "@/lib/styles";
import { MASK_SOURCE, type MaskSource } from "@/lib/selectionRefine";
import { ControlRow } from "@/components/ui/control-row";
import { ControlCluster, ToolPanel } from "@/components/ui/tool-panel";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { Kbd } from "@/components/ui/kbd";
import type { PastePlacementActions } from "@/features/canvas/pastePlacementActions";
import { PastePlacementPanel } from "./PastePlacementPanel";
import { shortcutLabel } from "@/lib/platform";

/** A Minus stood on end — the vertical guide's glyph. A named component
 *  because `ToolButtonOption.icon` takes a component TYPE, not an element, so
 *  the old inline `<Minus className="rotate-90" />` cannot be handed over as
 *  it stands. */
function MinusVertical({ className }: { className?: string }) {
  return <Minus className={cn("rotate-90", className)} />;
}


/** The mask brush's value choice — black hides, white reveals, exactly
 *  Photoshop's colors, and X swaps them (useKeyboardShortcuts). Lives HERE
 *  now: mask painting no longer switches the app to the Paint brush (Chris,
 *  09-24-2026: "don't go to brush, add a brush tool in it"), so this panel
 *  stays mounted while the strokes are made and can hold the live controls.
 *  Module-level so the group isn't handed a fresh array each render. */
const MASK_BRUSH_OPTIONS = [
  { id: "hide", label: "Hide", icon: EyeOff },
  { id: "reveal", label: "Reveal", icon: Eye },
] as const;

/** Mask handlers — the SAME shape ReviewPanel takes, because these are the
 *  same handlers: v8.38 moved the mask controls here (once, acting on the
 *  selected layer) instead of repeating them on every layer row. */
export interface LayerMaskControls {
  /** Whether brush strokes currently paint the active layer's mask. */
  editing: boolean;
  /** Gray laid down while painting the mask: 0 = hide, 255 = reveal. */
  value: number;
  /** Add a mask (from `source`, reveal-all by default) and start painting it. */
  onAdd: (id: number, source?: MaskSource) => void;
  onRemove: (id: number) => void;
  onApply: (id: number) => void;
  onInvert: (id: number) => void;
  onToggleEdit: (id: number) => void;
  onSetValue: (v: number) => void;
}

/** Color Overlay handlers for the SELECTED layer — Photoshop's Color Overlay
 *  layer style. Same one-set-per-panel shape as {@link LayerMaskControls}: the
 *  layer dropdown above chooses what these act on, so there is nothing
 *  per-row. */
export interface LayerOverlayControls {
  /** Set OR adjust the overlay — one entry point for both, because the swatch
   *  grid and the opacity slider are the same engine call. The engine snaps
   *  history only on the first set, so a slider drag is one undo step. */
  onSet: (id: number, color: string, opacity: number) => void;
  /** Discard the style; the layer's true colors come back untouched. */
  onRemove: (id: number) => void;
  /** Bake the tint into the layer's pixels permanently. */
  onApply: (id: number) => void;
}

interface LayerSettingsProps {
  /** #71 — the engine, so the Color Overlay section can ask whether the
   *  selected layer has any pixels to tint. Already threaded to TextSettings
   *  and two others from ToolsSidebar, so this adds no new plumbing and
   *  nothing in AppShell changes. */
  stampToolRef: React.MutableRefObject<ImageHorseTool | null>;
  /** #71 — the PIXEL-change counter. `layerRevision` alone is not enough: it
   *  moves only for the four non-snapping layer ops, so paint and undo are
   *  invisible to it. ToolsSidebar already receives this. */
  undoCount: number;
  disabled: boolean;
  /** Move-layer toggle — while on, canvas drags reposition the active layer. */
  moveActive: boolean;
  onToggleMove: () => void;
  /** "Resize Layer" — opens a movable/resizable bounding box (same overlay as
   *  paste placement) around the active layer's own content; drag the handles
   *  then Enter/click-away to bake the scale, Escape to cancel. */
  onResizeLayer?: () => void;
  /** Layer stack, bottom → top (same array ReviewPanel gets). Optional so the
   *  guides/canvas sections can render without layer wiring. */
  layers?: LayerInfo[];
  /** Selects the layer every control in this panel then acts on — drives the
   *  engine's `active_layer_id`, nothing else (verified pure, 2026-08-14). */
  onSelectLayer?: (id: number) => void;
  /** Mask controls for the SELECTED layer — one set, not per-row. */
  mask?: LayerMaskControls;
  /** Color Overlay controls for the SELECTED layer — same one-set rule. */
  overlay?: LayerOverlayControls;
  /** Live canvas (image) dimensions — used to evenly distribute new guides. */
  imgW: number;
  imgH: number;
  /** Canvas (image) dimensions + W×H resize apply — the backdrop is the canvas,
   *  so its one-off Canvas Size resizer lives here. */
  canvasWidth: number;
  canvasHeight: number;
  onResizeCanvas: (w: number, h: number) => void;
  /** Deletes the artboard's Background layer outright. */
  onRemoveCanvas: () => void;
  canRemoveCanvas: boolean;
  /** Which section to render. Edit gives Resize Layer, Guides and Canvas Size
   *  each their own sub-tool tile, so each shows ONLY its own section rather
   *  than the whole panel three times over. Omitted renders all three with
   *  separators — the pre-restructure behavior. Mirrors the same prop on
   *  TransformCropSettings. */
  section?: "layer" | "guides" | "canvas";
  /** A paste waiting to be placed: its actions head the Layers section, the
   *  same ones as the bar under its box. Null when nothing is pending. */
  pendingPaste?: PastePlacementActions | null;
}

/**
 * Layer Settings tool (the renamed Move/arrow slot). Two mutually-exclusive
 * canvas modes as toggle buttons: Move (drag the active layer, also Ctrl+M) and
 * the Selection Marker (magic-wand flood-select). Only one is active at a time —
 * the parent enforces that. Plus draggable image **Guides** (non-destructive
 * overlay lines; the W×H Canvas Size control now lives in Settings → Layers and
 * Canvas).
 */
export function LayerSettings({
  disabled,
  stampToolRef,
  undoCount,
  moveActive,
  onToggleMove,
  onResizeLayer,
  layers,
  onSelectLayer,
  mask,
  overlay,
  imgW,
  imgH,
  canvasWidth,
  canvasHeight,
  onResizeCanvas,
  onRemoveCanvas,
  canRemoveCanvas,
  section,
  pendingPaste,
}: LayerSettingsProps) {
  const activePhotoId = useGalleryStore((s) => s.activePhotoId);
  // Mask brush size + feather — read straight from the store (PaintSettings'
  // precedent for tool state) rather than threaded through AppShell: the
  // Layer Mask section below is their only consumer.
  const hasSelection = useToolStore((s) => s.selectionMask !== null);
  const setActiveTool = useToolStore((s) => s.setActiveTool);
  const setEraserMode = useToolStore((s) => s.setEraserMode);
  // The Add mask tile opens its choices inline, under the row — non-modal, no
  // popover primitive (the app has none, and a new dependency for one menu is
  // not worth it). Closed again by any choice.
  const [addMaskOpen, setAddMaskOpen] = useState(false);
  const toolSettings = useToolStore((s) => s.toolSettings);
  const setToolSettings = useToolStore((s) => s.setToolSettings);
  const activeLayer = layers?.find((l) => l.active);
  // #71 — one question about ONE layer, re-asked when the document moves.
  // `undefined` while unknown, and an unknown answer disables nothing.
  //
  // BOTH counters, because they cover different halves of "the document moved"
  // and neither is sufficient alone:
  //   • `undoCount`     — pixels. Paint, erase, filters, UNDO, redo.
  //   • `layerRevision` — the four layer ops that deliberately do NOT snap
  //                       (select / visible / opacity / rename), so they raise
  //                       no undo step and are invisible to `undoCount`.
  // The first version watched only `layerRevision`, which meant the answer
  // never refreshed when the PIXELS changed — an undo that emptied the active
  // layer left the swatches enabled on a layer the engine already called
  // empty. Verified in the browser, not reasoned about. Summing is safe:
  // both are monotonic, so the sum only ever increases.
  const layerRevision = useGalleryStore((st) => st.layerRevision);
  const activeLayerIsEmpty = useLayerIsEmpty(
    stampToolRef,
    layers,
    undoCount + layerRevision,
  );
  // Guide state lives in the dedicated Zustand slice (shared with the canvas
  // overlay), so we read it directly rather than prop-drilling.
  const guides = useGuidesStore((s) => s.guides);
  const guidesLocked = useGuidesStore((s) => s.guidesLocked);
  const selectedGuideId = useGuidesStore((s) => s.selectedGuideId);
  const addGuide = useGuidesStore((s) => s.addGuide);
  const removeGuide = useGuidesStore((s) => s.removeGuide);
  const clearGuides = useGuidesStore((s) => s.clearGuides);
  const selectGuide = useGuidesStore((s) => s.selectGuide);
  const toggleGuidesLock = useGuidesStore((s) => s.toggleGuidesLock);
  const guideColor = useGuidesStore((s) => s.guideColor);
  const setGuideColor = useGuidesStore((s) => s.setGuideColor);

  // Delete / Backspace removes the selected guide — but only when a guide is
  // selected AND the user isn't typing in a field (don't hijack the key).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const t = e.target;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        (t instanceof HTMLElement && t.isContentEditable)
      ) {
        return;
      }
      const id = useGuidesStore.getState().selectedGuideId;
      if (!id) return;
      e.preventDefault();
      removeGuide(id);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [removeGuide]);

  const show = (v: NonNullable<LayerSettingsProps["section"]>) =>
    section === undefined || section === v;
  /** The separator rule only earns its keep when sections are stacked. */
  const sep = section === undefined ? PANEL_DIVIDER : "";

  // The right-click menu runs these sections' own buttons (panelActions.ts),
  // each under its tile's key while that section is the one on screen.
  const noImage = disabled ? "No image" : undefined;
  usePublishPanelActions(section === "layer" ? "edit/resize-layer" : null, [
    { id: "move", label: moveActive ? "Move: on" : "Move", disabledReason: noImage, run: onToggleMove },
    {
      id: "resize",
      label: "Resize layer",
      disabledReason: noImage ?? (onResizeLayer ? undefined : "Not available"),
      run: () => onResizeLayer?.(),
    },
    // A masked layer's mask buttons, exactly as the panel shows them
    // (CodeRabbit, #554). Add mask stays in the panel: it opens a choice.
    ...(mask && activeLayer && activeLayer.hasMask
      ? [
          {
            id: "mask-paint",
            label: mask.editing ? "Stop painting mask" : "Paint mask",
            disabledReason: noImage,
            run: () => mask.onToggleEdit(activeLayer.id),
          },
          { id: "mask-invert", label: "Invert mask", disabledReason: noImage, run: () => mask.onInvert(activeLayer.id) },
          { id: "mask-apply", label: "Apply mask", disabledReason: noImage, run: () => mask.onApply(activeLayer.id) },
          { id: "mask-remove", label: "Remove mask", disabledReason: noImage, run: () => mask.onRemove(activeLayer.id) },
        ]
      : []),
  ]);
  usePublishPanelActions(section === "guides" ? "edit/guides" : null, [
    { id: "h", label: "Add horizontal guide", disabledReason: noImage, run: () => addGuide("h", imgW, imgH) },
    { id: "v", label: "Add vertical guide", disabledReason: noImage, run: () => addGuide("v", imgW, imgH) },
    {
      id: "clear",
      label: "Clear guides",
      disabledReason: noImage ?? (guides.length === 0 ? "No guides" : undefined),
      run: clearGuides,
    },
    { id: "lock", label: guidesLocked ? "Unlock guides" : "Lock guides", disabledReason: noImage, run: toggleGuidesLock },
  ]);
  // Canvas Size's menu holds Remove only. It used to lead with "Fit canvas
  // to image", which could never run: the sidebar hands this panel the same
  // size as canvas and as image, so it was always "Already fits" (Day 4).
  // The new size itself is typed in the panel; the menu has no field for it.
  usePublishPanelActions(section === "canvas" ? "edit/canvas-size" : null, [
    ...(onRemoveCanvas
      ? [
          {
            id: "remove",
            label: "Remove canvas",
            disabledReason: noImage ?? (canRemoveCanvas ? undefined : "No canvas to remove"),
            run: onRemoveCanvas,
          },
        ]
      : []),
  ]);

  return (
    // Compact (docs/06.1 §12.8): 12px between the panel's parts, the tiles
    // on the compact tile, the numeric rows inline. Nothing hides that is
    // on: the mask's controls stay open while it is painted, and the Color
    // Overlay disclosure says its color and strength while shut.
    <ToolPanel density="adaptive">
      {show("layer") && pendingPaste && <PastePlacementPanel {...pendingPaste} />}
      {/* ── Move or Resize the active layer ──────────────────────────────── */}
      {show("layer") && (
      <div className="space-y-3" data-panel="layers">
        <SectionHeader
          title="Layers"
          info={
            <>
              Pick a layer, then every control below acts on it.{" "}
              <strong className="font-semibold text-theme-foreground">
                Move
              </strong>{" "}
              drags its content on the canvas.{" "}
              <strong className="font-semibold text-theme-foreground">
                Resize
              </strong>{" "}
              opens a draggable bounding box to scale/reposition it, then
              Enter or click away to bake it in (Escape cancels). Both are
              non-destructive until committed. <Kbd>{shortcutLabel("Ctrl+M")}</Kbd> toggles Move.
            </>
          }
        />
        {/* Layer dropdown — ONE selection, every control below reads it
            (v8.38). Drives the engine's active_layer_id through the same
            setActiveLayer the Review panel rows use; there is no per-control
            layer picker anywhere. Options listed top→bottom to match the
            visual stack. One inline row: label | select. The option text
            carries the states (hidden, masked, tinted, counts); a long entry
            cut at the box's edge is whole in the open list and is the
            select's value to a screen reader. */}
        {layers && layers.length > 0 && onSelectLayer && (
          <ControlRow label="Layer" layout="inline">
            {({ labelId }) => (
              // The inline row's control slot is a flex row: the select
              // takes its whole width, never its longest option's.
              <div className="w-full min-w-0">
              <SelectField
                aria-labelledby={labelId}
                value={activeLayer?.id ?? ""}
                disabled={disabled}
                onChange={(e) => onSelectLayer(Number(e.target.value))}
                title="Layer these controls act on"
              >
                {[...layers].reverse().map((l) => (
                  <option key={l.id} value={l.id}>
                    {layerOptionLabel(l)}
                  </option>
                ))}
              </SelectField>
              </div>
            )}
          </ControlRow>
        )}
        {/* Move / Resize / mask in ONE row. Add mask used to sit alone in
            the Layer Mask section below, which meant three things you do TO
            the selected layer were split across two sections with a heading
            between them (Chris, 2026-09-10). The third slot MORPHS rather
            than moves (Chris, 09-24-2026: "change the preexisting button to
            painting mask — don't make that new button below"): with no mask
            it is the one-shot Add mask; once the mask exists, the SAME slot
            is the Paint mask toggle, and the section below holds only the
            live brush controls and the Invert/Apply/Remove actions. */}
        <div
          className={cn(
            "grid gap-2 [grid-auto-rows:1fr]",
            mask && activeLayer ? "grid-cols-3" : "grid-cols-2",
          )}
        >
          <ToolButton
            stacked
            compact
            active={moveActive}
            aria-pressed={moveActive}
            disabled={disabled}
            onClick={onToggleMove}
          >
            <Move /> <span>{moveActive ? "Move: on" : "Move"}</span>
          </ToolButton>
          <ActionTile
            icon={Scaling}
            label="Resize"
            compact
            disabled={disabled || !onResizeLayer}
            onClick={onResizeLayer}
          />
          {mask && activeLayer && !activeLayer.hasMask && (
            /* `onAdd` creates the mask AND starts the mask brush right here —
               no tool switch, this same slot becomes the toggle. */
            <ActionTile
              icon={Aperture}
              label="Add mask"
              compact
              disabled={disabled}
              aria-expanded={addMaskOpen}
              aria-controls="add-mask-choices"
              onClick={() => setAddMaskOpen((o) => !o)}
              title="Add a mask — choose what it starts from"
            />
          )}
          {mask && activeLayer && activeLayer.hasMask && (
            <ToolButton
              stacked
              compact
              active={mask.editing}
              aria-pressed={mask.editing}
              disabled={disabled}
              onClick={() => mask.onToggleEdit(activeLayer.id)}
              title="Brush strokes paint this layer's mask instead of pixels"
            >
              <Aperture />{" "}
              <span>{mask.editing ? "Painting mask" : "Paint mask"}</span>
            </ToolButton>
          )}
        </div>

        {/* ── Add mask: what the new mask starts from ─────────────────────
            The two "entire" choices are the old one-click Add mask and its
            inverse. The two selection choices copy the selection plane into
            the mask (byte for byte, same size, softened by Refine's Feather);
            they are disabled — with the reason — until something is selected.
            Every choice opens the mask brush exactly as Add mask always has.
            "Select subject" is a way in, not a path: it opens Background
            Removal, which is server-side and Pro. Opening this list sends
            nothing anywhere. */}
        {mask && activeLayer && !activeLayer.hasMask && addMaskOpen && (
          <div id="add-mask-choices" className={PANEL_SECTION}>
            <SectionHeader
              title="Add mask"
              info="Start the mask white (everything shows) or black (everything hidden), or from the selection: Reveal shows only what is selected, Hide hides it. Refine's Feather softens the selection's edge. Either way the mask brush opens so you can keep painting."
            />
            <ToolButtonGroup<"revealAll" | "hideAll" | "revealSelection" | "hideSelection">
              columns={2}
              stacked
              compact
              disabled={disabled}
              onChange={(id) => {
                setAddMaskOpen(false);
                mask.onAdd(activeLayer.id, MASK_SOURCE[id]);
              }}
              options={[
                { id: "revealAll", label: "Show entire layer", icon: Eye, title: "A white mask — paint black to hide" },
                { id: "hideAll", label: "Hide entire layer", icon: EyeOff, title: "A black mask — paint white to reveal" },
                {
                  id: "revealSelection",
                  label: "Reveal selection",
                  icon: SquareDashedMousePointer,
                  disabled: !hasSelection,
                  title: "Show only what is selected",
                },
                {
                  id: "hideSelection",
                  label: "Hide selection",
                  icon: SquareDashed,
                  disabled: !hasSelection,
                  title: "Hide what is selected",
                },
              ]}
            />
            {!hasSelection && (
              <p className="text-2xs text-theme-muted-foreground" data-testid="add-mask-reason">
                The selection choices need a selection (Select tool).
              </p>
            )}
            <ToolButton
              className="w-full"
              disabled={disabled}
              onClick={() => {
                setAddMaskOpen(false);
                setEraserMode("rembg");
                setActiveTool("ai");
              }}
              title="Opens Background Removal — runs on a server, needs sign-in and Pro"
            >
              <Scissors /> <span>Select subject…</span>
            </ToolButton>
          </div>
        )}

        {/* ── Layer mask — ONE set of controls, for the selected layer.
            Moved here from the per-row buttons in Review → Layers (v8.38,
            "none of those mask buttons will be on each layer"): same
            handlers, new home, wired to the dropdown's selection. Never a
            closed disclosure: while the mask is painted, its brush is on
            screen. The header says which state it is in. */}
        {mask && activeLayer && activeLayer.hasMask && (
          <div className={PANEL_SECTION} data-testid="layer-mask-section">
            <SectionHeader
              title="Layer Mask"
              value={mask.editing ? "Painting" : "Not painting"}
              info={
                <>
                  Non-destructive hide/reveal for the selected layer. Switch on{" "}
                  <strong className="font-semibold text-theme-foreground">
                    Paint mask
                  </strong>{" "}
                  and brush on the image — black hides, white reveals, and{" "}
                  <strong className="font-semibold text-theme-foreground">X</strong>{" "}
                  swaps between them, like Photoshop;{" "}
                  <Kbd>{shortcutLabel("Ctrl+[")}</Kbd> / <Kbd>]</Kbd> resize the
                  brush. Invert flips what shows. Apply bakes the mask into the
                  pixels permanently; Remove discards it and the layer shows
                  whole again.
                </>
              }
            />
            {/* Primitive choice follows the button-variant SSOT, not what
                each control happens to look like: TOGGLES are `ToolButton
                stacked` / `ToolButtonGroup` and carry `active`; one-shot
                ACTIONS are `ActionTile`, which never does. */}
            {mask.editing && (
              <>
                {/* Black/white the Photoshop way. `value` is the SSOT in the
                    store (mask.value / mask.onSetValue), which is what lets
                    the X shortcut swap it from the keyboard hook without this
                    panel in the loop. Icon-left tiles: one 34px row, where
                    the stacked pair took 71. */}
                <ControlRow label="Brush paints">
                  {({ labelId }) => (
                    <ToolButtonGroup
                      aria-labelledby={labelId}
                      columns={2}
                      value={mask.value < 128 ? "hide" : "reveal"}
                      onChange={(v) => mask.onSetValue(v === "hide" ? 0 : 255)}
                      options={MASK_BRUSH_OPTIONS}
                    />
                  )}
                </ControlRow>
                <p className="text-2xs text-theme-muted-foreground" data-testid="mask-brush-keys">
                  <Kbd>X</Kbd> swaps ·{" "}
                  <Kbd>{shortcutLabel("Ctrl+[")}</Kbd> / <Kbd>]</Kbd> size
                </p>
                <ControlCluster label="Mask brush">
                  <SizeSlider
                    layout="inline"
                    label="Size"
                    value={toolSettings.maskBrushSize}
                    min={4}
                    max={200}
                    unit="px"
                    onChange={(v) =>
                      setToolSettings((p) => ({ ...p, maskBrushSize: v }))
                    }
                  />
                  <SizeSlider
                    layout="inline"
                    label="Feather"
                    labelInfo="How soft the stroke's edge is: 0% is a hard rim, 100% fades all the way to the center."
                    value={toolSettings.maskFeather}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) =>
                      setToolSettings((p) => ({ ...p, maskFeather: v }))
                    }
                  />
                </ControlCluster>
              </>
            )}
            <div className="grid grid-cols-3 gap-2 [grid-auto-rows:1fr]">
                <ActionTile
                  icon={Contrast}
                  label="Invert"
                  compact
                  disabled={disabled}
                  onClick={() => mask.onInvert(activeLayer.id)}
                  title="Invert mask"
                />
                {/* Apply bakes the mask in: what it hides is deleted from
                    the layer's pixels. That is the destructive mark's own
                    rule (an action that removes pixels, as Select's Delete
                    and Cut), so Apply carries the ink. Remove discards the
                    mask and leaves every pixel as it was, so it does not.
                    Undo reverses either. */}
                <ActionTile
                  icon={Check}
                  label="Apply"
                  compact
                  data-destructive=""
                  className="[&_svg]:text-destructive-strong"
                  disabled={disabled}
                  onClick={() => mask.onApply(activeLayer.id)}
                  title="Apply mask (bake in, permanent)"
                />
                <ActionTile
                  icon={X}
                  label="Remove"
                  compact
                  disabled={disabled}
                  onClick={() => mask.onRemove(activeLayer.id)}
                  title="Remove mask"
                />
            </div>
          </div>
        )}

        {/* ── Color Overlay — Photoshop's Color Overlay layer style ────────
            Sits directly under Layer Mask because it is the same KIND of
            thing: a non-destructive style on the selected layer, reversible
            until Applied. The engine tints at composite time, clipped to the
            layer's own alpha and applied UNDER the mask — so masking a
            tinted layer hides the tint with it, as Photoshop does.

            A named disclosure (Day 4): shut, its summary says the overlay's
            color and strength, or "Off", so a tint is never hidden. It opens
            by itself on a layer that has one. Keyed on the layer, so each
            layer gets that default afresh. */}
        {overlay && activeLayer && (
          <CollapsibleSection
            key={`overlay-${activeLayer.id}`}
            label="Color Overlay"
            density="compact"
            defaultOpen={activeLayer.overlay != null}
            summary={
              activeLayer.overlay ? (
                <span className="inline-flex items-center gap-1.5" data-testid="overlay-summary">
                  <span
                    aria-hidden
                    className="inline-block size-2.5 rounded-sm border border-theme-muted"
                    style={{ backgroundColor: activeLayer.overlay.color }}
                  />
                  {Math.round(activeLayer.overlay.opacity * 100)}%
                </span>
              ) : (
                <span data-testid="overlay-summary">Off</span>
              )
            }
            info={
              <>
                Tints the selected layer with a solid colour — clipped to
                what the layer actually contains, so transparent areas stay
                transparent. Pick a colour to switch it on, drag{" "}
                <strong className="font-semibold text-theme-foreground">
                  Strength
                </strong>{" "}
                to blend it back toward the true colours.{" "}
                <strong className="font-semibold text-theme-foreground">
                  Apply
                </strong>{" "}
                bakes it into the pixels permanently;{" "}
                <strong className="font-semibold text-theme-foreground">
                  Remove
                </strong>{" "}
                discards it. Undo reverses the whole overlay in one step.
              </>
            }
          >
            {/* The swatch grid IS the on-switch — no separate "Add" tile.
                Picking a color with no overlay yet creates one at full
                strength (Photoshop's default); picking another recolors the
                existing one. `value` is "" when unset so no circle reads as
                selected, which is what makes "pick one to start" legible. */}
            <ColorSwatchGrid
              // One row per layer: its remembered last color must not carry
              // over to a layer with a different (or no) overlay.
              key={activeLayer.id}
              label="Overlay Color"
              colors={OVERLAY_COLORS}
              // A tint, not a fill: "no overlay" is the Remove button below.
              transparent={false}
              value={overlayColorOf(activeLayer)}
              // The overlay's own strength (0–1), shown as a percent — once the
              // layer HAS an overlay. Before that there is nothing to make
              // see-through: pick a color first (no step lit, no red surprise).
              opacity={
                activeLayer.overlay
                  ? {
                      value: Math.round(activeLayer.overlay.opacity * 100),
                      onChange: (pct) =>
                        overlay.onSet(activeLayer.id, activeLayer.overlay?.color ?? OVERLAY_COLORS[0], pct / 100),
                    }
                  : false
              }
              disabled={disabled || activeLayerIsEmpty === true}
              onChange={(color) =>
                overlay.onSet(
                  activeLayer.id,
                  color,
                  activeLayer.overlay?.opacity ?? DEFAULT_OVERLAY_OPACITY,
                )
              }
            />
            {/* #71 — the reason, not just the gray. An overlay is clipped to
                the layer's own alpha (ADR-041 "tints, never fills"), so on a
                layer with no pixels it is a no-op: the swatch would light up
                and nothing would happen. Only shown when the engine has
                actually answered — `undefined` means not-yet-known and
                disables nothing. */}
            {activeLayerIsEmpty === true && (
              <p
                className="text-2xs text-theme-muted-foreground"
                role="note"
              >
                This layer has no pixels yet, so there is nothing to tint.
                Paint or paste something onto it first.
              </p>
            )}

            {/* Strength + the two one-shot actions only exist once there IS
                an overlay — a slider for a style that isn't on would be a
                dead control. The shared inline row now (was a hand-rolled
                range): the same 0–100 percent, sent as the same fraction on
                every input event, one undo step for the whole overlay (the
                engine snaps on the first set only), and the range keeps its
                name, "Color overlay strength". */}
            {activeLayer.overlay && (
              <>
                <ControlCluster>
                  <SizeSlider
                    layout="inline"
                    label="Strength"
                    name="Color overlay strength"
                    value={Math.round(activeLayer.overlay.opacity * 100)}
                    min={0}
                    max={100}
                    unit="%"
                    disabled={disabled}
                    onChange={(pct) =>
                      overlay.onSet(
                        activeLayer.id,
                        activeLayer.overlay?.color ?? OVERLAY_COLORS[0],
                        pct / 100,
                      )
                    }
                  />
                </ControlCluster>
                {/* One-shot ACTIONS → ActionTile, never `active` (the
                    button-variant SSOT the mask block above spells out). */}
                <div className="grid grid-cols-2 gap-2 [grid-auto-rows:1fr]">
                  <ActionTile
                    icon={Check}
                    label="Apply"
                    compact
                    disabled={disabled}
                    onClick={() => overlay.onApply(activeLayer.id)}
                    title="Apply color overlay (bake in, permanent)"
                  />
                  <ActionTile
                    icon={X}
                    label="Remove"
                    compact
                    disabled={disabled}
                    onClick={() => overlay.onRemove(activeLayer.id)}
                    title="Remove color overlay"
                  />
                </div>
              </>
            )}
          </CollapsibleSection>
        )}
      </div>
      )}

      {/* The Selection Marker used to live here. It moved to Adjust & Select →
          Select in the tool-arc 2.6 session — it was always a selection tool,
          just parked next to Move/Resize-Layer. */}

      {/* ── Guides (non-destructive draggable overlay lines) ─────────────── */}
      {show("guides") && (
      <div className={cn("space-y-3", sep)} data-panel="guides">
        <SectionHeader
          title="Guides"
          value={guidesLocked ? "Locked" : undefined}
          info={
            <>
              Add evenly-spaced horizontal/vertical guides, then drag them on
              the canvas to reposition. Lock prevents moving;{" "}
              <Kbd>Delete</Kbd>/<Kbd>Backspace</Kbd> removes the selected
              guide.
            </>
          }
        />
        {/* The same declarative group the Wand → Selection grid uses, so the
            two 2×2 tile grids in this app finally read as one control family
            instead of one hand-rolled grid and one primitive. Lock is the
            reason `ToolButtonOption.active` exists: three of these four are
            one-shot actions and the fourth is an independent on/off, which a
            single-select `value` cannot say. */}
        <ToolButtonGroup<"h" | "v" | "clear" | "lock">
          // TWO ACROSS — 2×2, asked for directly (Chris, 10-01-2026: "two on
          // one row and two on the next … icons should be at the same place on
          // each button"). Measured in the real 226px sidebar the icons were
          // already aligned at four across; this is a layout he asked for,
          // and it buys width: 51×71 → 109×71 (109×63 on the compact tile).
          columns={2}
          stacked
          compact
          disabled={disabled}
          onChange={(id) => {
            if (id === "h") addGuide("h", imgW, imgH);
            else if (id === "v") addGuide("v", imgW, imgH);
            else if (id === "clear") clearGuides();
            else toggleGuidesLock();
          }}
          options={[
            { id: "h", label: "H", icon: Minus, title: "Add horizontal guide" },
            {
              id: "v",
              label: "V",
              icon: MinusVertical,
              title: "Add vertical guide",
            },
            {
              id: "clear",
              label: "Clear",
              icon: Trash2,
              disabled: guides.length === 0,
              title: "Remove all guides",
            },
            {
              id: "lock",
              label: "Lock",
              icon: guidesLocked ? Lock : LockOpen,
              active: guidesLocked,
              title: "Prevent guides from being moved",
            },
          ]}
        />

        <ColorSwatchGrid
          label="Guide Color"
          colors={GUIDE_COLORS}
          transparent={false}
          value={guideColor}
          opacity
          onChange={setGuideColor}
        />

        {guides.length > 0 && (
          <div className="space-y-2">
            <span className="block text-2xs font-semibold font-mono text-theme-muted-foreground">
              Guides · {guides.length}
            </span>
            <div className="history-list max-h-40">
            {guides.map((g) => (
              // `split`: the ✕ beside the row's button, not inside it (axe
              // nested-interactive). `type="undo"`: full strength — the
              // default "redo" fade put an unselected guide at 2.07:1.
              <ReselectBar
                key={g.id}
                split
                type="undo"
                label={`${g.axis === "h" ? "H" : "V"} · ${Math.round(g.pos)}px`}
                selected={g.id === selectedGuideId}
                onSelect={() => selectGuide(g.id)}
                onDelete={() => removeGuide(g.id)}
                title="Reselect guide"
                deleteLabel="Delete guide"
              />
            ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* ── Canvas size (the checkerboard backdrop is the canvas) ─────────── */}
      {show("canvas") && (
      <div className={cn("space-y-3", sep)} data-panel="canvas-size">
        <SectionHeader
          title="Canvas Size"
          info="Resizes the backing canvas, not the photo — content keeps its native resolution, centered; new area uses the backing color. Nothing is resampled. Remove deletes the artboard's background layer."
        />
        <CanvasResize
          // A typed W/H draft is this photo's; a switch between two photos
          // of the same size used to carry it over (it re-seeds on size only).
          key={activePhotoId ?? "no-photo"}
          width={canvasWidth}
          height={canvasHeight}
          disabled={disabled}
          onApply={onResizeCanvas}
          onRemove={onRemoveCanvas}
          canRemove={canRemoveCanvas}
        />
      </div>
      )}
    </ToolPanel>
  );
}

/** One layer's entry in the Layer select: its name and the states the
 *  panel acts on — hidden, masked, tinted, and what it holds. */
function layerOptionLabel(l: LayerInfo): string {
  return (
    l.name +
    (l.visible ? "" : " (hidden)") +
    (l.hasMask ? " · masked" : "") +
    (l.overlay ? " · tinted" : "") +
    (l.shapeCount > 0 ? ` · ${l.shapeCount} shape${l.shapeCount === 1 ? "" : "s"}` : "") +
    (l.textCount > 0 ? ` · ${l.textCount} text` : "")
  );
}

/** The swatch grid's `value`: the layer's overlay color, or `""` when it has
 *  none so NO circle renders as selected. Returning a default color instead
 *  would ring a swatch for a style that isn't applied — the control would look
 *  on while the layer is untinted. */
function overlayColorOf(layer: LayerInfo): string {
  return layer.overlay?.color ?? "";
}
