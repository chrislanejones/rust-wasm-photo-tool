import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  Aperture,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers2,
  MousePointer2,
  Plus,
  Settings,
  Redo2,
  Undo2,
  X,
} from "lucide-react";
import { HistogramView } from "./HistogramView";
import { HistoryBranches } from "./HistoryBranches";
// Cross-feature import with precedent (CanvasArea, routing do the same):
// `activateSubTool` is deliberately callable from anywhere — "the rail, the
// router and the command palette" — and now this gear.
import {
  activateSelectObjects,
  activateSubTool,
  SELECT_OBJECTS_KEY,
  useActiveSubTool,
} from "@/features/tools/activateSubTool";
import { subToolByKey } from "@/features/tools/toolGroups";
import { hoverPop, slideFromRight, springStandard } from "@/lib/animations";
import { LAYOUT_ONLY_ATTR, OWNS_ENTER_ATTR } from "@/lib/ownsKeys";
import { HOVER_RING, TILE_IDLE } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
// The ✕ lives in row-actions now — it was defined identically here and in
// reselect-bar.tsx, so a change to one never reached the other.
import { RowAction } from "@/components/ui/row-actions";
import { ReselectBar } from "@/components/ui/reselect-bar";
import { PanelCloseButton } from "@/components/ui/panel-close-button";
import { useLayerSwapFlash } from "@/hooks/useLayerSwapFlash";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { reselectMultiProps } from "./reselectMulti";
import { TIERS } from "@/lib/tiers";
import { useUIStore } from "@/stores/useUIStore";
import { useUndoHistoryStore } from "@/stores/useUndoHistoryStore";
import type { UserMode } from "@/components/StatusBar";
import type { HistoryEntry, LayerInfo } from "@/hooks/useCloneStamp";
import { zMoveFor, zTargetIndex, type ZMove } from "@/lib/shapeZOrder";
import { MASTER_BAR_CONTENT_BOX } from "@/components/master-bar/constants";
import {
  canAddSection,
  REVIEW_COPY,
  reviewTracks,
  SECTION_NAMES,
  slotsUsed,
  useReviewLayoutStore,
  type ReviewLayout,
  type SectionKey,
} from "./reviewLayout";
import { ReviewPicker } from "./ReviewPicker";
import { useCurrentStepInView } from "./useCurrentStepInView";
import { PICKER_TITLE_ID, SECTION_ICONS } from "./reviewSectionIcons";
import { CombineActions, CombineBody } from "./ReviewCombine";
import { useT } from "@/lib/i18n";
import { redoFeature, undoFeature } from "@/features/history/undoRedo.feature";
import { stepName } from "@/features/history/stepName";

/** One placed object shown in the Reselect list (text or shape annotation). */
export interface ReselectObject {
  /** Stable React key, e.g. `t12` / `s7`. */
  key: string;
  type: "text" | "shape";
  /** Annotation id within its own (text vs shape) id-space. */
  id: number;
  /** Display name, e.g. "Text #1", "Square #1", "Line #2". */
  label: string;
  /** Shape kind (0 rect, 1 circle, …) — shapes only. Decides which rows get
   *  a live duplicate pad instead of the disabled placeholder. */
  kind?: number;
}

interface Props {
  history: HistoryEntry[];
  /** Identity of the live history state (`stamp.state.historyNode`). At the
   *  step limit a new edit drops the oldest step, so the list's length and
   *  the current step's position stay the same: this is what changes. */
  historyNode?: number;
  onJump: (index: number) => void;
  onDelete: (index: number) => void;
  onClose: () => void;
  /** Undo / redo buttons in the History section header. */
  onUndo: () => void;
  canUndo: boolean;
  onRedo: () => void;
  canRedo: boolean;
  /** Live placed objects (text + shapes) for the Reselect list. */
  objects: ReselectObject[];
  /** Click an object → load it into the canvas edit overlay to move/resize. */
  onSelectObject: (o: ReselectObject) => void;
  /** Hover-X → delete that object. */
  onDeleteObject: (o: ReselectObject) => void;
  /** ▲/▼ on a SHAPE row → restack it (text has no draw order). Optional so
   *  callers without shape z-order (tests, older composition) still render. */
  onMoveShape?: (id: number, dir: ZMove) => void | boolean | Promise<boolean>;
  /** Current effective tier — drives the Layers section's allowance. */
  userMode: UserMode;
  // ── Layers ──
  /** Layer stack, bottom → top (rendered reversed so the top layer is first). */
  layers: LayerInfo[];
  onAddLayer: () => void;
  onDuplicateLayer: (id: number) => void;
  onDeleteLayer: (id: number) => void;
  onSelectLayer: (id: number) => void;
  onToggleLayerVisible: (id: number, visible: boolean) => void;
  onSetLayerOpacity: (id: number, opacity: number) => void;
  onRenameLayer: (id: number, name: string) => void;
  /** Move a layer to a new stack index (0 = bottom). */
  onMoveLayer: (id: number, newIndex: number) => void;
  onMergeDown: (id: number) => void;
  onFlattenAll: () => void;
  // ── Histogram ──
  /** Pulls the per-channel histogram from Rust (no canvas sampling). */
  getHistogram: () => Promise<Uint32Array | null>;
  /** Changes when the active image content changes → triggers a resample. */
  histogramSignature: string;
  /** Active photo id — when it changes the histogram bars fall down, then rise
   *  back up once the newly-selected photo has composited. */
  histogramPhotoKey: string;
  /** Embedded mode: render as a plain flex column (no fixed `.review-panel`
   *  chrome / slide animation) so it can fill the compact master bar. */
  embedded?: boolean;
  /** Show the hover-reveal close in the top-left corner. Wide desktop layout
   *  only — AppShell passes false whenever the dock, the narrow drawers or the
   *  compact top bar are in play, where the chrome owns open/close instead. */
  closable?: boolean;
}

/** Select objects keeps its own registry glyph (`create/select-objects`,
 *  the off-toolbar command V reaches) — the Reselect HEADING is the Select
 *  group's marquee, the ACTION inside it is this. */
const SelectObjectsIcon =
  (subToolByKey(SELECT_OBJECTS_KEY)?.subTool.icon as typeof MousePointer2 | undefined) ??
  MousePointer2;

/** ＋ Add section is a Tools tile in the shape of a full-width action: the same
 *  surface, halo, press and icon pop. Two departures, both for its size and
 *  its words: the label takes the readable ink (muted is 3:1 in light), and a
 *  236px bar presses by 2%, since the tiles' 6% would pull each end in 7px. */
const ADD_IDLE = cn(TILE_IDLE, HOVER_RING, "text-text-secondary active:scale-[0.98]");
/** At the cap it still takes focus and reads its reason, so it dims by color:
 *  TILE_DISABLED's opacity would fade its focus ring too. */
const ADD_OFF = "cursor-not-allowed border-2 border-transparent bg-bg-tertiary/40 text-text-muted";

/** Where focus goes after the layout changes — set by the handler that
 *  changed it, applied once the new DOM exists. */
type FocusTarget =
  | { kind: "choice" }
  | { kind: "heading"; key: SectionKey }
  | { kind: "add" };


/** After closing `key`: the section that took its place, else the one above
 *  it, else the picker if one is pending, else the add button. */
function focusAfterClose(layout: ReviewLayout, key: SectionKey): FocusTarget {
  const i = layout.sections.indexOf(key);
  const rest = layout.sections.filter((k) => k !== key);
  const neighbour = rest[i] ?? rest[i - 1];
  if (neighbour) return { kind: "heading", key: neighbour };
  return layout.picking ? { kind: "choice" } : { kind: "add" };
}

export function ReviewPanel({
  onClose,
  history,
  historyNode,
  onJump,
  onDelete,
  onUndo,
  canUndo,
  onRedo,
  canRedo,
  objects,
  onSelectObject,
  onDeleteObject,
  onMoveShape,
  userMode,
  layers,
  onAddLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onSelectLayer,
  onToggleLayerVisible,
  onSetLayerOpacity,
  onRenameLayer,
  onMoveLayer,
  onMergeDown,
  onFlattenAll,
  getHistogram,
  histogramSignature,
  histogramPhotoKey,
  embedded = false,
  closable = false,
}: Props) {
  const t = useT();
  const stepsElsewhere = useUndoHistoryStore((s) => s.stepsElsewhere.has(histogramPhotoKey));
  // ── Section layout ───────────────────────────────────────────────────────
  // One ordered list of open sections plus an optional pending picker
  // (reviewLayout.ts). The slots share the body evenly (`reviewTracks`),
  // and nothing is ever closed to make room: at three
  // slots ＋ is disabled and says why. The store outlives this component, so
  // hiding and reopening Review brings the same sections back.
  const layout = useReviewLayoutStore((s) => s.layout);
  const dispatch = useReviewLayoutStore((s) => s.dispatch);
  const canAdd = canAddSection(layout);
  const slots = slotsUsed(layout);
  const limitId = useId();

  // A picker left pending when Review hides is cancelled, not kept: it was a
  // question, and the panel that asked it is gone. Chosen sections stay.
  useEffect(() => () => useReviewLayoutStore.getState().dispatch({ type: "cancel" }), []);

  // Entrance fades are for slots that ARRIVE while the panel is up. Sections
  // already open when Review mounts come in with the panel's own slide.
  const [settled, setSettled] = useState(false);
  useEffect(() => setSettled(true), []);

  // Focus, moved after the layout change it follows has rendered. The body is
  // the scope, so this never reaches outside the panel.
  const bodyRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<FocusTarget | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const body = bodyRef.current;
    if (target.kind === "add") addRef.current?.focus();
    else if (target.kind === "choice")
      body?.querySelector<HTMLButtonElement>(".review-choice:not(:disabled)")?.focus();
    else body?.querySelector<HTMLElement>(`[data-section-heading="${target.key}"]`)?.focus();
  });

  const addSection = () => {
    if (!canAdd) return;
    pendingFocus.current = { kind: "choice" };
    dispatch({ type: "add" });
  };
  const chooseSection = (key: SectionKey) => {
    if (!layout.picking || layout.sections.includes(key)) return;
    pendingFocus.current = { kind: "heading", key };
    dispatch({ type: "choose", key });
  };
  const cancelPicker = () => {
    pendingFocus.current = { kind: "add" };
    dispatch({ type: "cancel" });
  };
  const closeSection = (key: SectionKey) => {
    // Move focus only if it is about to be lost — it was inside the section
    // going away (its ✕, a row). Focus anywhere else, say a half-typed layer
    // name in a section that stays, is left exactly where it is.
    const leaving = bodyRef.current?.querySelector(`[data-section="${key}"]`);
    if (leaving?.contains(document.activeElement)) {
      pendingFocus.current = focusAfterClose(layout, key);
    }
    dispatch({ type: "close", key });
  };

  // History's current step stays in view (useCurrentStepInView).
  const historyListRef = useCurrentStepInView(
    history,
    historyNode,
    layout.sections.includes("history"),
  );

  // Inline-rename state for the Layers list (null = not renaming).
  // #57 — undo/redo restores the active layer from the SNAPSHOT, so a
  // selection made after an op is silently discarded. Flash the row that
  // moved; see hooks/useLayerSwapFlash.ts for why the swap itself is deferred.
  const { flashingId, markUserSelection } = useLayerSwapFlash(
    layers.find((l) => l.active)?.id,
  );

  const [renamingId, setRenamingId] = useState<number | null>(null);
  // Each layer row, so a keyboard rename can hand focus back to its row.
  const layerRowRefs = useRef(new Map<number, HTMLDivElement>());
  const [renameDraft, setRenameDraft] = useState("");

  // Per-tier layer allowance. 0 → feature locked (must log in / upgrade).
  const layerLimit = TIERS[userMode].layersPerImage;
  const tierPending = useUIStore((s) => s.tierPending); // limit holds, unannounced (useUserMode)
  const layersUnlocked = layerLimit > 0;
  const canAddLayer = layersUnlocked && layers.length < layerLimit;
  // Render top → bottom (the array is bottom → top), the way every editor shows it.
  const layersTopDown = [...layers].reverse();
  // The selected layer, for the summary bar under the list. `active` is the
  // engine's own flag in the `get_layers()` JSON — the same field the rows
  // highlight on — so this cannot drift from what the list shows as selected.
  const activeLayer = layers.find((l) => l.active);

  // Shape ids in draw order (bottom → top) — `objects` carries shapes in the
  // order `get_shape_annotations()` returns them, which IS the z-order.
  const shapeIds = objects.filter((o) => o.type === "shape").map((o) => o.id);
  const picked = useAnnotationStore((s) => s.picked);
  // The lit sub-tool, not the raw stored key: the key can be stale after a
  // reload or a panel's own mode toggle (see useActiveSubTool).
  const selectObjectsOn = useActiveSubTool()?.key === SELECT_OBJECTS_KEY;

  const commitRename = (id: number) => {
    const name = renameDraft.trim();
    if (name) onRenameLayer(id, name);
    setRenamingId(null);
  };

  // Each section's head extras and body. Only the sections in `layout` are
  // rendered, in its order; the head (icon, name, ✕) is shared below.
  const SECTIONS: Record<SectionKey, { count: ReactNode; actions: ReactNode; body: ReactNode }> = {
    history: {
      count: (
        <>
          {/* The count sits beside the title (11-23), not boxed among the
              buttons — a bordered box there read as one more button. */}
          <span className="review-section-count">{history.length}</span>
        </>
      ),
      actions: (
        <>
          <Button size="tiny" onClick={onUndo} disabled={!canUndo} aria-label={undoFeature.label} title={undoFeature.label}>
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button size="tiny" onClick={onRedo} disabled={!canRedo} aria-label={redoFeature.label} title={redoFeature.label}>
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
        </>
      ),
      body: (
        <>
          <div className="history-list" ref={historyListRef}>
            {history.length === 0 && (
              <div className="history-empty">
                <span className="large-badge">{t("canvas.history.empty")}</span>
              </div>
            )}
            {history.map((entry, listIdx) => (
              // FIX: compound key so identical entry.index values across
              // re-renders never collide (seen when redo stack rebuilds).
              // `split`: the ✕ sits beside the row's button, not inside it
              // (axe `nested-interactive`).
              <ReselectBar
                split
                key={`${entry.type}-${entry.index}-${listIdx}`}
                type={entry.type}
                selected={entry.type === "current"}
                current={entry.type === "current"}
                index={entry.index}
                label={
                  entry.type === "current" ? (
                    // Marked by a check as well as by color and weight, so the
                    // current step reads without color vision. The row's
                    // `aria-current="step"` already announces it.
                    <span className="history-current-label">
                      <span className="history-current-text">{stepName(entry.label)}</span>
                      <Check className="history-current-check" aria-hidden />
                    </span>
                  ) : (
                    stepName(entry.label)
                  )
                }
                onSelect={() => onJump(entry.index)}
                onDelete={
                  entry.type === "undo"
                    ? () => onDelete(entry.index)
                    : undefined
                }
                deleteLabel={t("canvas.history.delete")}
                title={
                  entry.type === "current"
                    ? t("canvas.history.current")
                    : t("canvas.history.jump", { step: stepName(entry.label) })
                }
              />
            ))}
            {/* Opened from the online backup, which has no steps (ADR-128). */}
            {stepsElsewhere && history.length > 0 && history.every((e) => e.type === "current") && (
              <div className="history-empty">
                <span className="large-badge">{t("canvas.history.elsewhere")}</span>
              </div>
            )}
          </div>
          {/* Beta history forks (ADR-086) — renders nothing when off. */}
          <HistoryBranches />
        </>
      ),
    },
    /* ── Layers: Photoshop-style stack (top → bottom). ───────────────── */
    layers: {
      count: (
        <>
          {/* Actual layer count (consistent with History/Reselect counts);
              the per-tier allowance lives in the tooltip. */}
          <span
            className="review-section-count"
            title={[
              t("canvas.layers.count", { count: layers.length }),
              ...(tierPending ? [] : [t("canvas.layers.limit", { limit: TIERS[userMode].layersLabel })]),
            ].join(" · ")}
          >
            {layers.length}
          </span>
        </>
      ),
      actions: (
        <>
          {/* v8.38 — the signpost to where the mask buttons went: the
              Layers tool (Edit → Layers). Same store-driven activation
              the rail and command palette use; hand-built route strings
              bounce. */}
          <Button size="tiny"
            onClick={() => {
              // Keys are namespaced `group/id` — the bare id is a
              // silent undefined (caught in the browser, 2026-08-14).
              const layersTool = subToolByKey("edit/resize-layer");
              if (layersTool) activateSubTool(layersTool);
            }}
            aria-label={t("canvas.layers.openTool")}
            title={t("canvas.layers.openTool.title")}
          >
            <Settings className="h-3.5 w-3.5" />
          </Button>
          <Button size="tiny"
            onClick={onAddLayer}
            disabled={!canAddLayer}
            // The NAME says what it does; the title below says why it is
            // disabled. Before this, the only name was that title, so a
            // screen reader heard "Layer limit reached (8)" and never
            // learned the button adds a layer.
            aria-label={t("canvas.layers.add")}
            title={
              !layersUnlocked
                ? t("canvas.layers.add.locked")
                : canAddLayer
                  ? t("canvas.layers.add")
                  : tierPending ? t("canvas.layers.add.checking") : t("canvas.layers.add.limit", { limit: TIERS[userMode].layersLabel })
            }
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button size="tiny"
            onClick={onFlattenAll}
            disabled={!layersUnlocked || layers.length < 2}
            aria-label={t("canvas.layers.flatten")}
            title={t("canvas.layers.flatten")}
          >
            <Layers2 className="h-3.5 w-3.5" />
          </Button>
        </>
      ),
      body: (
        <>
          {!layersUnlocked ? (
            <div className="review-coming-soon">
              <span className="large-badge">
                {t("canvas.layers.locked")}
              </span>
            </div>
          ) : (
            // role="group", not the implicit `list`: every row below carries
            // a button role, so a `list` here would claim listitem children
            // it does not have. A real listbox/option pair would be the
            // richer answer, but it demands roving tabindex + arrow keys AND
            // options with no interactive descendants — these rows carry six
            // buttons each. Filed, not faked.
            //
            // (Prose deliberately avoids the literal attribute spelling:
            //  scripts/guardrails.sh greps that attribute on lines lacking
            //  an aria-label, and it cannot tell a comment from code — this
            //  comment failed the ratchet on its first push.)
            <ul className="history-list layers-list" role="group" aria-label={t("canvas.layers.list")}>
              {layersTopDown.map((layer) => {
                // Stack index in the bottom→top array (for reorder math).
                const idx = layers.findIndex((l) => l.id === layer.id);
                const isTop = idx === layers.length - 1;
                const isBottom = idx === 0;
                return (
                  <ReselectBar
                    key={layer.id}
                    ref={(el) => {
                      if (el) layerRowRefs.current.set(layer.id, el);
                      else layerRowRefs.current.delete(layer.id);
                    }}
                    onRename={() => {
                      setRenameDraft(layer.name);
                      setRenamingId(layer.id);
                    }}
                    size="lg"
                    // `split`: the eye, arrows, merge, duplicate, ✕ and the
                    // opacity slider sit beside the row's button, not inside
                    // it (axe nested-interactive); `editing` while renaming,
                    // so the text box is in no button either. An inactive
                    // layer is "undo", full strength: the "redo" fade put
                    // its name at 2.07:1 (12-22-2026). The active one keeps
                    // its accent outline and slider.
                    split
                    editing={renamingId === layer.id}
                    type={layer.active ? "current" : "undo"}
                    selected={layer.active}
                    className={`layer-row ${layer.active ? "layer-active" : ""} ${
                      layer.id === flashingId ? "layer-swapped" : ""
                    }`}
                    // The layer's NAME takes the slot a History row gives to
                    // its step number, so both lists read the same way down
                    // their leading edge.
                    index={
                      renamingId === layer.id ? (
                        <input
                          className="layer-rename-input"
                          aria-label={t("canvas.layers.rename", { layer: layer.name })}
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          onBlur={() => commitRename(layer.id)}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            // An Enter/Escape that confirms an IME conversion
                            // is the IME's (Chromium: isComposing; Safari:
                            // keyCode 229 after compositionend).
                            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                            if (e.key === "Enter") commitRename(layer.id);
                            else if (e.key === "Escape") setRenamingId(null);
                            else return;
                            // The input unmounts on either key; without this
                            // focus falls to <body> and a keyboard user loses
                            // their place in the list.
                            const id = layer.id;
                            requestAnimationFrame(() => layerRowRefs.current.get(id)?.focus());
                          }}
                        />
                      ) : (
                        <span
                          className="layer-name"
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setRenameDraft(layer.name);
                            setRenamingId(layer.id);
                          }}
                          title={t("canvas.layers.rename.hint")}
                        >
                          {layer.name}
                        </span>
                      )
                    }
                    // The label slot is where the mask badge sits — a masked
                    // layer announces itself without offering a control
                    // (v8.38 moved the control to the Layers tool panel).
                    label={
                      layer.hasMask ? (
                        <span
                          className="text-theme-muted-foreground"
                          title={t("canvas.layers.masked")}
                        >
                          <Aperture className="h-3.5 w-3.5" />
                        </span>
                      ) : null
                    }
                    title={t("canvas.layers.select", { layer: layer.name })}
                    onSelect={() => {
                      // #57: mark the pick BEFORE delegating, so the swap
                      // this causes is recognized as the user's own and
                      // stays quiet. Only a selection nobody asked for
                      // flashes.
                      markUserSelection(layer.id);
                      onSelectLayer(layer.id);
                    }}
                    onDelete={
                      layers.length > 1 ? () => onDeleteLayer(layer.id) : undefined
                    }
                    deleteLabel={t("canvas.layers.delete", { layer: layer.name })}
                    onDuplicate={() => onDuplicateLayer(layer.id)}
                    duplicateLabel={t("canvas.layers.duplicate", { layer: layer.name })}
                    // Order, left to right: eye, up, down, merge down, then
                    // the shared duplicate and delete.
                    actions={
                      <>
                        <RowAction
                          label={t(layer.visible ? "canvas.layers.hide" : "canvas.layers.show", { layer: layer.name })}
                          onClick={() => onToggleLayerVisible(layer.id, !layer.visible)}
                        >
                          {/* Icon swap stays out of the button component so
                              it isn't baked in as a one-off variant. */}
                          {layer.visible ? <Eye /> : <EyeOff className="opacity-40" />}
                        </RowAction>
                        <RowAction
                          icon={ChevronUp}
                          label={t("canvas.layers.moveUp", { layer: layer.name })}
                          disabled={isTop}
                          onClick={() => onMoveLayer(layer.id, idx + 1)}
                        />
                        <RowAction
                          icon={ChevronDown}
                          label={t("canvas.layers.moveDown", { layer: layer.name })}
                          disabled={isBottom}
                          onClick={() => onMoveLayer(layer.id, idx - 1)}
                        />
                        <RowAction
                          icon={Layers2}
                          label={t("canvas.layers.mergeDown", { layer: layer.name })}
                          disabled={isBottom}
                          onClick={() => onMergeDown(layer.id)}
                        />
                      </>
                    }
                  >
                    {/* Opacity shows only for the selected layer, and sits
                        INSIDE the row so it inherits its hover/selected
                        state instead of floating under it. */}
                    {layer.active && (
                      <div className="layer-opacity" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          aria-label={t("canvas.layers.opacity", { layer: layer.name })}
                          value={Math.round(layer.opacity * 100)}
                          onChange={(e) =>
                            onSetLayerOpacity(layer.id, Number(e.target.value) / 100)
                          }
                        />
                        <span className="layer-opacity-val">
                          {Math.round(layer.opacity * 100)}%
                        </span>
                      </div>
                    )}
                  </ReselectBar>
                );
              })}
            </ul>
          )}

          {/* #63, moved — the counts were per-row chips and the row could not
              take them: it already carries a name, an eye, five buttons, a
              mask badge and an opacity slider. Two more numbers on every row
              is six things competing at 260px wide.
              
              So they live here instead: ONE line, about the SELECTED layer
              only. Same data, same `get_layers()` JSON the rows already read
              — no new subscription, no extra engine call — but it answers
              "what is on the layer I am working in" rather than decorating
              nine rows with the answer to a question nobody asked about
              eight of them.
              
              Reads as prose ("2 shapes · 1 text") rather than icon+number
              chips, because at this size a labeled word is faster than an
              icon you have to decode. Empty layers say so explicitly — the
              blank a zero-count row used to leave was indistinguishable from
              a row that had not loaded. */}
          {activeLayer && (
            <div className="layers-summary" title={t("canvas.layers.summary", { layer: activeLayer.name })}>
              <span className="layers-summary-name">{activeLayer.name}</span>
              <span className="layers-summary-sep" aria-hidden="true">
                ·
              </span>
              <span className="layers-summary-items">
                {activeLayer.shapeCount === 0 && activeLayer.textCount === 0
                  ? t("canvas.layers.summary.empty")
                  : [
                      activeLayer.shapeCount > 0
                        ? t("canvas.layers.summary.shapes", { count: activeLayer.shapeCount })
                        : null,
                      activeLayer.textCount > 0
                        ? t("canvas.layers.summary.texts", { count: activeLayer.textCount })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
              </span>
            </div>
          )}
        </>
      ),
    },
    /* ── Reselect: live placed objects (text + shapes) ───────────────
    Click a row to load it back into the canvas edit overlay (move /
    resize / re-angle); hover the X to delete it. */
    reselect: {
      count: (
        <>
          <span className="review-section-count">{objects.length}</span>
        </>
      ),
      actions: (
        <>
          {/* Select objects lives here now, not as a Create tile
              (11-23): this is the list of the very objects it picks.
              Also on the canvas right-click menu and bare V. */}
          <Button
            size="tiny"
            onClick={activateSelectObjects}
            aria-pressed={selectObjectsOn}
            aria-label={t("canvas.reselect.pick")}
            title={t("canvas.reselect.pick.title")}
          >
            <SelectObjectsIcon className="h-3.5 w-3.5" />
          </Button>
        </>
      ),
      body: (
        <>
          <div className="history-list reselect-list">
            {objects.length === 0 && (
              <div className="history-empty">
                <span className="large-badge">
                  {t("canvas.reselect.empty")}
                </span>
              </div>
            )}
            {objects.map((o, oIdx) => {
              // Shape rows get ▲/▼. `objects` lists shapes in the engine's
              // draw order (bottom → top), so the id list IS the z-order and
              // the same helper the hook uses decides which arrow is live.
              const restack = onMoveShape && o.type === "shape";
              return (
                <ReselectBar
                  key={o.key}
                  // An ordinal, where the dot used to be. History rows are
                  // numbered and these now read the same way down the list.
                  index={oIdx + 1}
                  label={o.label}
                  {...reselectMultiProps(picked, o, () => onSelectObject(o))}
                  onDelete={() => onDeleteObject(o)}
                  // No Duplicate or d-pad here any more: select the shape
                  // and the action bar under it duplicates and connects
                  // (ShapeActionsOverlay).
                  title={t("canvas.reselect.row", { object: o.label })}
                  deleteLabel={t("canvas.reselect.delete", { object: o.label })}
                  onMoveUp={
                    restack
                      ? (shift) => void onMoveShape(o.id, zMoveFor(true, shift))
                      : undefined
                  }
                  onMoveDown={
                    restack
                      ? (shift) => void onMoveShape(o.id, zMoveFor(false, shift))
                      : undefined
                  }
                  canMoveUp={zTargetIndex(shapeIds, o.id, "forward") !== null}
                  canMoveDown={zTargetIndex(shapeIds, o.id, "backward") !== null}
                  moveUpLabel={t("canvas.reselect.forward", { object: o.label })}
                  moveDownLabel={t("canvas.reselect.backward", { object: o.label })}
                />
              );
            })}
          </div>
        </>
      ),
    },
    /* ── Histogram: live RGB / luminance distribution of the canvas.
    The chart itself is the standalone, self-styled HistogramView; this
    section just gives it a height-constrained flex slot. ──────────── */
    histogram: {
      count: null,
      actions: (
        <>

        </>
      ),
      body: (
        <>
          <HistogramView
            getHistogram={getHistogram}
            signature={histogramSignature}
            photoKey={histogramPhotoKey}
            active
          />
        </>
      ),
    },
    /* ── Combine: how the next region meets the selection, and the placed
    objects as regions. Moved here from the Select panel; its controls read
    and write the tool store themselves (ReviewCombine.tsx). */
    combine: {
      count: null,
      actions: <CombineActions />,
      body: <CombineBody objects={objects} />,
    },
  };

  return (
    <motion.aside
      variants={embedded ? undefined : slideFromRight}
      initial={embedded ? undefined : "hidden"}
      animate={embedded ? undefined : "visible"}
      exit={embedded ? undefined : "exit"}
      aria-label={t("canvas.review.title")}
      {...{ [OWNS_ENTER_ATTR]: "" }}
      // While it can be closed, a pasted image dragged into it closes it.
      data-paste-yields={closable ? "review" : undefined}
      className={
        embedded
          ? // Compact master-bar content box: flush below the 48px chrome.
            MASTER_BAR_CONTENT_BOX
          : "review-panel group"
      }
    >
      {/* No title: ＋ Add section is the header. The close is the hover-reveal
          X in the corner — a different control from each section's own ✕,
          which closes only that section; the top bar's Review toggle brings
          the panel back. */}
      {closable && <PanelCloseButton label={t("canvas.review.closePanel")} onClose={onClose} />}
      {/* The clip lives HERE, not on the fixed shell: the shell must let the
          corner close button hang half outside it, and this wrapper keeps the
          rounded corners trimming the scrolling content exactly as before. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit]">

      {/* ── ＋ Add section ─────────────────────────────────────────────────
          Stays in place at every count. At the cap, or while a picker is
          pending, it is aria-disabled rather than disabled: it keeps its
          place in the tab order and its description says WHY it does
          nothing, instead of vanishing from a keyboard user's path. */}
      <div className="review-head" {...{ [LAYOUT_ONLY_ATTR]: "" }}>
        <motion.button
          ref={addRef}
          type="button"
          whileHover={canAdd ? "hover" : undefined}
          className={cn("review-add transition-all duration-200 ease-out", canAdd ? ADD_IDLE : ADD_OFF)}
          onClick={addSection}
          aria-disabled={!canAdd || undefined}
          aria-describedby={canAdd ? undefined : limitId}
          title={
            canAdd
              ? REVIEW_COPY.add
              : layout.picking
                ? REVIEW_COPY.limitPicking
                : REVIEW_COPY.limitFull
          }
        >
          <motion.span variants={hoverPop} className="flex shrink-0">
            <Plus className="review-add-glyph" aria-hidden />
          </motion.span>
          <span>{REVIEW_COPY.add}</span>
        </motion.button>
        {!canAdd && (
          <span id={limitId} className="sr-only">
            {layout.picking ? REVIEW_COPY.limitPicking : REVIEW_COPY.limitFull}
          </span>
        )}
      </div>

      {/* ── Body: one grid row per slot, sharing the height evenly (`reviewTracks`);
          each section scrolls on its own. Keys are the section ids (and one fixed key for the
          picker), so closing a section never remounts the survivors: their
          scroll, a half-typed layer name and a focused field all stay. ── */}
      <div
        ref={bodyRef}
        className="review-body"
        data-review-body=""
        data-slots={slots}
        style={
          slots > 0
            ? {
                gridTemplateRows: reviewTracks(layout, {
                  history: history.length > 0,
                  reselect: objects.length > 0,
                  layers: layersUnlocked,
                  histogram: true,
                  combine: objects.length > 0,
                }),
              }
            : undefined
        }
      >
        {slots === 0 && (
          <div className="review-empty">
            <p className="review-empty-hint">{REVIEW_COPY.emptyHint}</p>
          </div>
        )}

        {layout.sections.map((key) => {
          const { count, actions, body } = SECTIONS[key];
          const Icon = SECTION_ICONS[key];
          const name = SECTION_NAMES[key];
          const headingId = `${limitId}-${key}`;
          return (
            <motion.section
              key={`section-${key}`}
              // Position only: a size tween would scale the lists inside.
              layout="position"
              initial={settled ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={springStandard}
              className="review-section"
              data-section={key}
              aria-labelledby={headingId}
            >
              <div className="review-section-head">
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <h3
                  id={headingId}
                  className="review-section-name"
                  data-section-heading={key}
                  title={name}
                  tabIndex={-1}
                >
                  {name}
                </h3>
                {count}
                <div className="review-section-actions">
                  {actions}
                  <Button
                    size="tiny"
                    className="review-close"
                    {...{ [LAYOUT_ONLY_ATTR]: "" }}
                    onClick={() => closeSection(key)}
                    aria-label={REVIEW_COPY.close(name)}
                    title={REVIEW_COPY.close(name)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {body}
            </motion.section>
          );
        })}

        {layout.picking && (
          <motion.section
            key="picker"
            layout="position"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={springStandard}
            className="review-section review-picker-slot"
            aria-labelledby={PICKER_TITLE_ID}
          >
            <ReviewPicker
              open={layout.sections}
              onChoose={chooseSection}
              onCancel={cancelPicker}
            />
          </motion.section>
        )}
      </div>
      </div>
    </motion.aside>
  );
}
