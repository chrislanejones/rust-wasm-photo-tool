import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Aperture,
  ChartColumn,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  History,
  Layers,
  Layers2,
  MousePointer2,
  MousePointerSquareDashed,
  Plus,
  Settings,
  Redo2,
  Square,
  SquaresIntersect,
  SquaresSubtract,
  SquaresUnite,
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
import { slideFromRight } from "@/lib/animations";
import { Button } from "@/components/ui/button";
// The ✕ lives in row-actions now — it was defined identically here and in
// reselect-bar.tsx, so a change to one never reached the other.
import { RowAction } from "@/components/ui/row-actions";
import { ReselectBar } from "@/components/ui/reselect-bar";
import { PanelCloseButton } from "@/components/ui/panel-close-button";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { useLayerSwapFlash } from "@/hooks/useLayerSwapFlash";
import { useToolStore } from "@/stores/useToolStore";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { reselectMultiProps } from "./reselectMulti";
import type { SelectionCombineMode } from "@/lib/selectionBool";
import { describeCoverage } from "@/lib/selectionCoverage";
import { TIERS } from "@/lib/tiers";
import { useUIStore } from "@/stores/useUIStore";
import type { UserMode } from "@/components/StatusBar";
import type { HistoryEntry, LayerInfo } from "@/hooks/useCloneStamp";
import { zMoveFor, zTargetIndex, type ZMove } from "@/lib/shapeZOrder";
import { MASTER_BAR_CONTENT_BOX } from "@/components/master-bar/constants";
import { Kbd } from "@/components/ui/kbd";
import { shortcutLabel } from "@/lib/platform";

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

/** The toggleable body sections of the Review panel. */
type SectionKey = "history" | "reselect" | "layers" | "histogram" | "combine";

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

const TOGGLES: {
  key: SectionKey;
  icon: typeof History;
  label: string;
  tooltip: { label: string };
}[] = [
  { key: "history", icon: History, label: "History", tooltip: { label: "History" } },
  { key: "layers", icon: Layers, label: "Layers", tooltip: { label: "Layers" } },
  {
    key: "reselect",
    icon: MousePointerSquareDashed,
    label: "Reselect",
    tooltip: { label: "Reselect" },
  },
  // Bars, not an area: a histogram is a bar chart, and the area glyph read as
  // "a graph of something". Same glyph in the section head below.
  { key: "histogram", icon: ChartColumn, label: "Histogram", tooltip: { label: "Histogram" } },
  // Last, after Histogram, and closed on first open like it — see `open` below.
  { key: "combine", icon: SquaresUnite, label: "Combine", tooltip: { label: "Combine" } },
];

/** The sections in the order the body stacks them (not the toggle order:
 *  Reselect sits above Layers in the body, beside it in the toggles). */
const BODY_ORDER: readonly SectionKey[] = ["history", "reselect", "layers", "histogram", "combine"];

/** One grid row per open section (Adaptive Review, 12-19-2026). A section with
 *  something to show gets `minmax(floor, auto)`: its floor (styles.css, the
 *  `--review-floor-*` tokens: its head and about two readable rows, or the
 *  histogram's 9rem chart) and then an EQUAL share of what is left, but never
 *  more than its own content. So a long History cannot starve Layers, and a
 *  short list stops at its last row and hands the rest on. An empty or locked
 *  section is `min-content`: its head and its one-line message, and it is not
 *  stretched. If the floors add up to more than the panel, the body scrolls
 *  (styles.css); nothing is hidden and nothing is closed. Pure CSS from here:
 *  no row is measured, and a resize reflows the same elements. */
function reviewTracks(
  open: Record<SectionKey, boolean>,
  filled: Record<SectionKey, boolean>,
): string {
  return BODY_ORDER.filter((k) => open[k])
    .map((k) => (filled[k] ? `minmax(var(--review-floor-${k}), auto)` : "min-content"))
    .join(" ");
}

/* ── Combine ───────────────────────────────────────────────────────────────
   MOVED HERE FROM THE SELECT PANEL (SelectSettings.tsx, where it was the
   "Combine" section). It was never really a Select-tool setting: it decides
   how the NEXT region meets the one you have, and the Select tool was only
   the first thing that produced a region. Sitting in that panel it was also
   unreachable while you were holding any other tool, which is how "Add" ended
   up being something people only knew as Shift.

   Review is where it belongs: one panel away from History (the steps it
   creates), Layers (what a selection becomes) and Reselect (the placed shapes
   and text it now also applies to — an object is another producer, see
   `lib/objectSelection.ts` and the `combineRequest` effect in
   `useSelectionActions.ts`).

   The strip itself is unchanged — same `ToolButtonGroup segmented`, same store
   field, same four modes in the same order — so the modifier overrides, the
   engine's `set_selection_combine` and every gesture path carry on reading
   exactly what they read before. */
type CombineId = "new" | "add" | "subtract" | "intersect";
const COMBINE_IDS: readonly CombineId[] = ["new", "add", "subtract", "intersect"];
const COMBINE_OPTIONS = [
  // "New selection", not "New": the top bar already has a "New" (a new
  // image), and two buttons with one name that do unrelated things is what a
  // screen reader user would hear side by side.
  { id: "new", label: "New selection", icon: Square, title: "Each selection replaces the last" },
  { id: "add", label: "Add", icon: SquaresUnite, title: "Add to the selection (or hold Shift)" },
  {
    id: "subtract",
    label: "Subtract",
    icon: SquaresSubtract,
    title: "Take away from the selection (or hold Alt)",
  },
  {
    id: "intersect",
    label: "Intersect",
    icon: SquaresIntersect,
    title: "Keep only where the two overlap",
  },
] as const;

/** What clicking an object row will do, spelled out for that row's tooltip.
 *  The mode names the CONTROL ("Subtract"); a row has to name the OUTCOME for
 *  this object, because the row is the thing being clicked and the strip is
 *  four icons away. */
function combineRowTitle(mode: SelectionCombineMode, label: string): string {
  switch (mode) {
    case 1:
      return `Add ${label} to the selection`;
    case 2:
      return `Subtract ${label} from the selection`;
    case 3:
      return `Keep only where the selection overlaps ${label}`;
    default:
      return `Select ${label} — replacing the current selection`;
  }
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
  // Which body sections are open. Each has its own header and scroll area;
  // the body shares its height by demand (see `reviewTracks`). History,
  // Layers and Reselect start open.
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    history: true,
    layers: true,
    reselect: true,
    histogram: false, // starts closed to keep the panel roomy
    combine: false, // likewise — and it is a standing choice, not a reading
  });
  // At most three sections open at once. Closing is always allowed. Opening a
  // fourth evicts one to make room: Reselect yields first (so clicking Histogram
  // bumps Reselect), but if you've manually closed a different section there's a
  // free slot and Histogram just fills it — nothing gets bumped. Combine is the
  // fifth toggle and plays by the same rule; at 260px wide the cap is what keeps
  // three sections readable, not how many sections exist.
  const toggle = (k: SectionKey) =>
    setOpen((prev) => {
      if (prev[k]) return { ...prev, [k]: false };
      const openKeys = TOGGLES.map((t) => t.key).filter((key) => prev[key]);
      if (openKeys.length < 3) return { ...prev, [k]: true };
      const victim: SectionKey =
        k !== "reselect" && prev.reselect
          ? "reselect"
          : (openKeys.find((key) => key !== k) as SectionKey);
      return { ...prev, [victim]: false, [k]: true };
    });
  const openCount = TOGGLES.filter((t) => open[t.key]).length;

  // History's current step stays in view: an undo, a redo or a new step moves
  // it, and a resize that shortens the section can leave it below the rows you
  // can see. Only the list's own scroll moves (never the page or the body),
  // and only when the step is not already whole in view. A new step at the
  // step limit moves neither the position nor the length (the oldest step
  // goes), so the live state's identity is a dependency too; a re-render
  // that changed none of them leaves a list the user scrolled where it is.
  const historyListRef = useRef<HTMLDivElement>(null);
  const currentStep = history.findIndex((e) => e.type === "current");
  useEffect(() => {
    const list = historyListRef.current;
    if (!list) return;
    const reveal = () => {
      const row = list.querySelector<HTMLElement>('[aria-current="step"]');
      if (!row) return;
      const l = list.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      if (r.top < l.top) list.scrollTop -= l.top - r.top + 6;
      else if (r.bottom > l.bottom) list.scrollTop += r.bottom - l.bottom + 6;
    };
    reveal();
    const ro = new ResizeObserver(reveal);
    ro.observe(list);
    return () => ro.disconnect();
  }, [currentStep, history.length, historyNode, open.history]);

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

  // ── Combine ──────────────────────────────────────────────────────────────
  // Read straight from the store rather than threaded as props: the field is
  // the same one every gesture path already reads (`selectionCombine`), and
  // routing it through AppShell would add two props and a second copy of the
  // mode to keep in step. Same call the Select panel made from its own panel.
  const combine = useToolStore((s) => s.selectionCombine);
  const setCombine = useToolStore((s) => s.setSelectionCombine);
  const coverage = useToolStore((s) => s.selectionCoverage);
  // The row click, on the same panel→hook channel the Refine section uses:
  // this panel has no engine handle, and `useSelectionActions` answers with
  // the producer call. AppShell is not involved and gains no props.
  const requestCombine = useToolStore((s) => s.requestCombine);

  const commitRename = (id: number) => {
    const name = renameDraft.trim();
    if (name) onRenameLayer(id, name);
    setRenamingId(null);
  };

  return (
    <motion.aside
      variants={embedded ? undefined : slideFromRight}
      initial={embedded ? undefined : "hidden"}
      animate={embedded ? undefined : "visible"}
      exit={embedded ? undefined : "exit"}
      aria-label="Review"
      // While it can be closed, a pasted image dragged into it closes it.
      data-paste-yields={closable ? "review" : undefined}
      className={
        embedded
          ? // Compact master-bar content box: flush below the 48px chrome.
            MASTER_BAR_CONTENT_BOX
          : "review-panel group"
      }
    >
      {/* No title — the four section toggles below are the header. The close
          is the hover-reveal X in the corner, same glyph as each section's own
          close; the top bar's Review toggle brings the panel back. */}
      {closable && <PanelCloseButton label="Close Review" onClose={onClose} />}
      {/* The clip lives HERE, not on the fixed shell: the shell must let the
          corner close button hang half outside it, and this wrapper keeps the
          rounded corners trimming the scrolling content exactly as before. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit]">

      {/* ── Section toggles — same multi-select button group the top bar
          uses for Upload / Tools / Gallery. ───────────────────────────── */}
      <div className="review-toggles">
        <ToggleButtonGroup
          mode="toggle"
          fill
          compact
          items={TOGGLES.map(({ key, icon, label, tooltip }) => ({
            key,
            icon,
            label,
            tooltip,
            active: open[key],
            onToggle: () => toggle(key),
          }))}
        />
      </div>

      {/* ── Body: open sections share the height by demand; each scrolls ── */}
      <div
        className="review-body"
        data-review-body=""
        style={
          openCount > 0
            ? {
                gridTemplateRows: reviewTracks(open, {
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
        {openCount === 0 && (
          <div className="review-empty">
            <span className="large-badge">Toggle a section above</span>
          </div>
        )}

        {open.history && (
          <section className="review-section" data-section="history">
            <div className="review-section-head">
              <History className="h-3.5 w-3.5" />
              <span className="review-section-name">History</span>
              {/* The count sits beside the title (11-23), not boxed among the
                  buttons — a bordered box there read as one more button. */}
              <span className="review-section-count">{history.length}</span>
              <div className="ml-auto flex items-center gap-1.5">
                <Button size="tiny" onClick={onUndo} disabled={!canUndo} aria-label="Undo" title="Undo">
                  <Undo2 className="h-3.5 w-3.5" />
                </Button>
                <Button size="tiny" onClick={onRedo} disabled={!canRedo} aria-label="Redo" title="Redo">
                  <Redo2 className="h-3.5 w-3.5" />
                </Button>
                {/* History was the one section you could not close from its own
                    head — Reselect, Layers, Histogram and Combine all could
                    (Chris, 09-30-2026). Same control, same place: last in the
                    row. */}
                <Button
                  size="tiny"
                  onClick={() => toggle("history")}
                  aria-label="Close section"
                  title="Close section"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="history-list" ref={historyListRef}>
              {history.length === 0 && (
                <div className="history-empty">
                  <span className="large-badge">No history yet</span>
                </div>
              )}
              {history.map((entry, listIdx) => (
                // FIX: compound key so identical entry.index values across
                // re-renders never collide (seen when redo stack rebuilds).
                // `split`: the ✕ sits beside the row's button, not inside it
                // (axe `nested-interactive`).
                <ReselectBar
                  key={`${entry.type}-${entry.index}-${listIdx}`}
                  split
                  type={entry.type}
                  selected={entry.type === "current"}
                  current={entry.type === "current"}
                  index={entry.index}
                  label={entry.label}
                  onSelect={() => onJump(entry.index)}
                  onDelete={
                    entry.type === "undo"
                      ? () => onDelete(entry.index)
                      : undefined
                  }
                  deleteLabel="Delete entry"
                  title={
                    entry.type === "current"
                      ? "Current state"
                      : `Jump to: ${entry.label}`
                  }
                />
              ))}
            </div>
            {/* Beta history forks (ADR-086) — renders nothing when off. */}
            <HistoryBranches />
          </section>
        )}

        {/* ── Reselect: live placed objects (text + shapes) ───────────────
            Click a row to load it back into the canvas edit overlay (move /
            resize / re-angle); hover the X to delete it. */}
        {open.reselect && (
          <section className="review-section" data-section="reselect">
            <div className="review-section-head">
              <MousePointerSquareDashed className="h-3.5 w-3.5" />
              <span className="review-section-name">Reselect</span>
              <span className="review-section-count">{objects.length}</span>
              <div className="ml-auto flex items-center gap-1.5">
                {/* Select objects lives here now, not as a Create tile
                    (11-23): this is the list of the very objects it picks.
                    Also on the canvas right-click menu and bare V. */}
                <Button
                  size="tiny"
                  onClick={activateSelectObjects}
                  aria-pressed={selectObjectsOn}
                  aria-label="Select objects"
                  title="Select objects (V) — click, Shift-click or drag a box on the canvas"
                  className={selectObjectsOn ? "border-border-active text-theme-foreground" : undefined}
                >
                  <MousePointer2 className="h-3.5 w-3.5" />
                </Button>
                <Button size="tiny"
                  onClick={() => toggle("reselect")}
                  aria-label="Close section"
                  title="Close section"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="history-list reselect-list">
              {objects.length === 0 && (
                <div className="history-empty">
                  <span className="large-badge">
                    Add text or a shape to reselect or delete it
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
                    title={`Reselect ${o.label}`}
                    deleteLabel={`Delete ${o.label}`}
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
                    moveUpLabel={`Bring ${o.label} forward`}
                    moveDownLabel={`Send ${o.label} backward`}
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* ── Layers: Photoshop-style stack (top → bottom). ───────────────── */}
        {open.layers && (
          <section className="review-section" data-section="layers">
            <div className="review-section-head">
              <Layers className="h-3.5 w-3.5" />
              <span className="review-section-name">Layers</span>
              {/* Actual layer count (consistent with History/Reselect counts);
                  the per-tier allowance lives in the tooltip. */}
              <span
                className="review-section-count"
                title={`${layers.length} layer${layers.length === 1 ? "" : "s"}${tierPending ? "" : ` · limit ${TIERS[userMode].layersLabel}`}`}
              >
                {layers.length}
              </span>
              <div className="ml-auto flex items-center gap-1.5">
                {/* v8.38 — the signpost to where the mask buttons went: the
                    Layers tool (Edit → Layers). Same store-driven activation
                    the rail and command palette use; hand-built route strings
                    bounce. */}
                <Button size="tiny"
                  onClick={() => {
                    // Keys are namespaced `group/id` — the bare id is a
                    // silent undefined (caught in the browser, 2026-08-14).
                    const t = subToolByKey("edit/resize-layer");
                    if (t) activateSubTool(t);
                  }}
                  aria-label="Open the Layers tool"
                  title="Open the Layers tool (move, resize, mask)"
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
                  aria-label="Add layer"
                  title={
                    !layersUnlocked
                      ? "Layers require a logged-in or paid account"
                      : canAddLayer
                        ? "Add layer"
                        : tierPending ? "Checking your plan…" : `Layer limit reached (${TIERS[userMode].layersLabel})`
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
                <Button size="tiny"
                  onClick={onFlattenAll}
                  disabled={!layersUnlocked || layers.length < 2}
                  title="Flatten all layers"
                >
                  <Layers2 className="h-3.5 w-3.5" />
                </Button>
                <Button size="tiny"
                  onClick={() => toggle("layers")}
                  aria-label="Close section"
                  title="Close section"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {!layersUnlocked ? (
              <div className="review-coming-soon">
                <span className="large-badge">
                  Log in to unlock layers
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
              <ul className="history-list layers-list" role="group" aria-label="Layers">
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
                            aria-label={`Rename ${layer.name}`}
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onBlur={() => commitRename(layer.id)}
                            onKeyDown={(e) => {
                              e.stopPropagation();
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
                            title="Double-click or press F2 to rename"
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
                            title="Has a layer mask — edit it in the Layers tool (gear above)"
                          >
                            <Aperture className="h-3.5 w-3.5" />
                          </span>
                        ) : null
                      }
                      title={`Select ${layer.name}`}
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
                      deleteLabel={`Delete ${layer.name}`}
                      onDuplicate={() => onDuplicateLayer(layer.id)}
                      duplicateLabel={`Duplicate ${layer.name}`}
                      // Order, left to right: eye, up, down, merge down, then
                      // the shared duplicate and delete.
                      actions={
                        <>
                          <RowAction
                            label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                            onClick={() => onToggleLayerVisible(layer.id, !layer.visible)}
                          >
                            {/* Icon swap stays out of the button component so
                                it isn't baked in as a one-off variant. */}
                            {layer.visible ? <Eye /> : <EyeOff className="opacity-40" />}
                          </RowAction>
                          <RowAction
                            icon={ChevronUp}
                            label={`Move ${layer.name} up`}
                            disabled={isTop}
                            onClick={() => onMoveLayer(layer.id, idx + 1)}
                          />
                          <RowAction
                            icon={ChevronDown}
                            label={`Move ${layer.name} down`}
                            disabled={isBottom}
                            onClick={() => onMoveLayer(layer.id, idx - 1)}
                          />
                          <RowAction
                            icon={Layers2}
                            label={`Merge ${layer.name} down`}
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
                            aria-label={`${layer.name} opacity`}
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
              <div className="layers-summary" title={`What is on ${activeLayer.name}`}>
                <span className="layers-summary-name">{activeLayer.name}</span>
                <span className="layers-summary-sep" aria-hidden="true">
                  ·
                </span>
                <span className="layers-summary-items">
                  {activeLayer.shapeCount === 0 && activeLayer.textCount === 0
                    ? "no shapes or text"
                    : [
                        activeLayer.shapeCount > 0
                          ? `${activeLayer.shapeCount} shape${activeLayer.shapeCount === 1 ? "" : "s"}`
                          : null,
                        activeLayer.textCount > 0
                          ? `${activeLayer.textCount} text`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                </span>
              </div>
            )}
          </section>
        )}

        {/* ── Histogram: live RGB / luminance distribution of the canvas.
            The chart itself is the standalone, self-styled HistogramView; this
            section just gives it a height-constrained flex slot. ──────────── */}
        {open.histogram && (
          <section className="review-section" data-section="histogram">
            <div className="review-section-head">
              <ChartColumn className="h-3.5 w-3.5" />
              <span className="review-section-name">Histogram</span>
              <div className="ml-auto flex items-center gap-1.5">
                <Button size="tiny"
                  onClick={() => toggle("histogram")}
                  aria-label="Close section"
                  title="Close section"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <HistogramView
              getHistogram={getHistogram}
              signature={histogramSignature}
              photoKey={histogramPhotoKey}
              active={open.histogram}
            />
          </section>
        )}

        {/* ── Combine: how the next region meets the selection, and the placed
            objects as regions. Moved here from the Select panel — see the
            COMBINE_OPTIONS block above for why. ──────────────────────────── */}
        {open.combine && (
          <section className="review-section" data-section="combine">
            <div className="review-section-head">
              <SquaresUnite className="h-3.5 w-3.5" />
              <span className="review-section-name">Combine</span>
              <div className="ml-auto flex items-center gap-1.5">
                {/* The strip is icon-only, so the chosen mode's NAME lives here
                    — the same job SectionHeader's `value` did for it in the
                    Select panel. Without it the only way to read the current
                    mode is to decode four near-identical square glyphs. */}
                <span className="combine-active">{COMBINE_OPTIONS[combine]?.label}</span>
                <InfoTooltip
                  label="Combine"
                  info={
                    <>
                      How the next region meets the selection you have. It
                      applies to every selection gesture — wand, lasso, marquee
                      — and to the objects listed below: click one to combine
                      the area it covers. Holding <Kbd>{shortcutLabel("Shift")}</Kbd> adds and{" "}
                      <Kbd>{shortcutLabel("Alt")}</Kbd> subtracts for one gesture, whatever is
                      chosen here. An object contributes its box, or its
                      ellipse for a circle, not its outline. The marching ants show
                      the result on the canvas whatever tool you hold, and what
                      you build here is what Select → Delete / Copy / Cut and
                      Layer Settings → Add mask all act on.
                    </>
                  }
                />
                <Button size="tiny"
                  onClick={() => toggle("combine")}
                  aria-label="Close section"
                  title="Close section"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="combine-mode">
              <ToolButtonGroup<CombineId>
                segmented
                aria-label="Combine mode"
                value={COMBINE_IDS[combine]}
                onChange={(id) => setCombine(COMBINE_IDS.indexOf(id) as SelectionCombineMode)}
                options={COMBINE_OPTIONS}
              />
              {/* Always present — "Nothing selected" rather than an absent line,
                  so a combine that took nothing reads as a miss and not as
                  nothing happening. Same words and same formatter as the Select
                  panel's readout and the status-bar chip, so the three cannot
                  disagree.

                  KNOWN, ACCEPTED: this is a SECOND live region for the same
                  number — the Select panel's readout is the other one, and with
                  the Select tool held AND this section open a change announces
                  twice. Kept anyway, because this is the copy that is more often
                  the only one there: combining an object is a Review action you
                  take while holding any tool, and the Select panel's readout
                  does not exist unless that tool is the active one. Announcing
                  twice in the overlapping case beats announcing nothing in the
                  common one. (The status-bar chip is not a live region, so it is
                  not a third.) */}
              <p
                className="combine-coverage"
                aria-live="polite"
                data-testid="combine-coverage"
              >
                {coverage ? describeCoverage(coverage) : "Nothing selected"}
              </p>
            </div>
            {/* The same rows as Reselect, with one job instead of five: a click
                combines, and there is no ✕, no duplicate and no restacking —
                this list is about regions, and deleting a shape from the panel
                that is combining it would be a different verb wearing the same
                row. */}
            {/* Named, unlike the other sections' lists, and it has to be: a row
                here and a row in Reselect have the same accessible name (their
                label) and do completely different things. The group name is
                what tells a screen-reader user which list they are in. */}
            <div
              className="history-list reselect-list"
              role="group"
              aria-label="Combine an object into the selection"
            >
              {objects.length === 0 && (
                <div className="history-empty">
                  <span className="large-badge">
                    Add text or a shape to combine the area it covers
                  </span>
                </div>
              )}
              {objects.map((o, oIdx) => (
                <ReselectBar
                  key={o.key}
                  index={oIdx + 1}
                  label={o.label}
                  onSelect={() => requestCombine({ type: o.type, id: o.id })}
                  title={combineRowTitle(combine, o.label)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
      </div>
    </motion.aside>
  );
}
