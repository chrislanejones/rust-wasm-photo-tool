// The Select TOOL's panel. Was the Select sub-mode of "Adjust & Select"
// (tool-arc 2.6) until the split: two tools were wearing one id, and the
// "Click-to-select" arming toggle was the visible seam. Now picking the tool
// IS the arming, and picking a MODE decides the gesture.
//
// Six modes, ONE exclusive set (v7.47, ADR-022 superseding ADR-021). It used
// to be two axes — a 4-way kind for clicks and a 2-way shape for drags, both
// live at once — which is strictly more capable and read as two unrelated
// groups nobody could tell apart. Exclusivity costs a mode switch before a
// marquee and buys a panel you can understand at a glance.
//
// Everything that decides WHAT is selected lives here. The magic wand moved in
// from Layer Settings — it was always a selection tool, it just happened to be
// parked next to Move/Resize-Layer. All six modes end in the same place: an
// engine call returning a canvas-sized overlay, stored as the one selection
// mask. Downstream (Delete, Deselect, New Layer, the overlay blit) never
// learns which mode produced it.
//
//   Wand           — 4-connected flood fill within tolerance. Leaks through
//                    soft gradients, which is exactly what the next one fixes.
//   Edge-aware     — the same fill, walled in by the Sobel edge map
//                    (src/edges.rs). The shared core: the magnetic lasso and
//                    Smart Brush walk these same edges, so "what is an edge"
//                    stays one definition.
//   Magnetic Lasso — src/livewire.rs: click anchors, the wire path-finds along
//                    the edges between them, double-click closes. Shipped by
//                    default since the selection-tool overhaul — the
//                    `ih_smart_edge` switch now gates ONLY the Paint Smart
//                    Brush (see lib/smartEdge.ts).
//   Color Range    — every pixel within tolerance of the clicked color,
//                    anywhere in the image (Photoshop's Select → Color Range).
//                    One click takes all the sky, not just the connected patch.
//   Rectangle      — drag-swept marquee rect. Ignores clicks.
//   Ellipse        — the ellipse inscribed in that drag rect. Ignores clicks.
//
// The mode selector is SubtoolRow in the sidebar header (one tile per mode);
// this panel renders the shared ToolModeToggle's title + lightbulb and the
// active mode's settings under it — do not fork the layout.
//
// COMPACT (UI Refinement Day 2, 12-09-2026; docs/06.1-UI-Consistency.md
// §12.4). The Day 1 density, applied to Select. Top to bottom:
//
//   title + lightbulb       ┐ fixed: a mode switch does not move them
//   coverage (live)         ┘ (ToolModeToggle `status`)
//   the mode's own controls   Tolerance / + Edge threshold inline rows, or a
//                             one-line gesture hint (selectReasons.ts)
//   six actions               compact tiles, 3 across: the ones that keep the
//                             pixels on top, the destructive ones under them
//   Refine ▸                  one disclosure, closed by default, naming its
//                             state while closed (Preview not applied, …)
//
// Before this the panel needed 690–751px at every window height and scrolled
// even at 1440×900; a mode drew both sliders whether it used them or not.
//
// COMBINE IS NO LONGER HERE. The New / Add / Subtract / Intersect strip moved
// to the Review panel (Review → Combine, Alt+R). It decides how the next
// REGION meets the selection you have, which was never specific to this tool:
// a marquee, a lasso loop and — since the move — a placed shape or text box
// all go through it, and parking it here made it unreachable while you were
// holding any other tool. The store field (`selectionCombine`) and the engine
// call (`set_selection_combine`) are untouched; only the control moved, so
// every gesture path in this panel still combines exactly as it did. Each
// mode's lightbulb says where it went.
import { usePublishPanelActions } from "@/features/tools/panelActions";
import {
  BoxSelect,
  SquareDashed,
  SquareDashedX,
  CircleDashed,
  Trash2,
  Wand2,
  Blend,
  Magnet,
  CopyPlus,
  Scissors,
  Sparkles,
  Grip,
  CircleDot,
  Spline,
  Feather,
  Maximize2,
  Eraser,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import {
  PanelAction,
  PanelActionBar,
} from "@/components/ui/panel-action-bar";
import { ToolButton } from "@/components/ui/tool-button";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { ToolModeToggle } from "@/components/ui/tool-mode-toggle";
import type { ToolMode } from "@/components/ui/tool-mode-toggle";
import { ControlCluster, ToolPanel } from "@/components/ui/tool-panel";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { SizeSlider } from "@/components/ui/size-slider";
import { isPatchmatchEnabled } from "@/lib/patchmatch";
import type { SelectionKind } from "@/stores/useToolStore";
import { isMarqueeKind, useToolStore } from "@/stores/useToolStore";
import { describeCoverage } from "@/lib/selectionCoverage";
import { selectApplicability } from "./selectReasons";
import { isNoopRefine, type RefineSettings } from "@/lib/selectionRefine";
import { Kbd } from "@/components/ui/kbd";
import { StatusMark } from "@/components/ui/status-mark";
import { shortcutLabel } from "@/lib/platform";

/** Controls for the selection tools. Shared with the parent tool panel. */
export interface SelectionControls {
  tolerance: number;
  onToleranceChange: (v: number) => void;
  onSelectAll: () => void;
  onDeselect: () => void;
  onDelete: () => void;
  /** Place the selection on a new layer above the active one, leaving the
   *  source pixels in place (Ctrl+J). */
  onNewLayerCopy: () => void;
  /** Same, but clears the selected pixels off the source layer (Ctrl+Shift+J). */
  onNewLayerCut: () => void;
  /** PatchMatch object removal — behind the `ih_patchmatch` verification
   *  switch (see lib/patchmatch.ts); the panel only renders a button for
   *  this at all when that switch is on. */
  onRemoveObject: () => void;
  /** Whether something is currently selected (enables Deselect / Delete). */
  active: boolean;
  /** Which engine call a canvas click makes. */
  kind: SelectionKind;
  onKindChange: (k: SelectionKind) => void;
  /** Edge-wall strength for the edge-aware wand (0..=255). */
  edgeThreshold: number;
  onEdgeThresholdChange: (v: number) => void;
}

/** All six selection modes, in ToolModeToggle shape. Exported because the
 *  command palette offers each one as a jump-to entry — one list, so the panel
 *  and the palette can't end up describing them differently. `info` stays a
 *  plain string (narrowed below) because the palette indexes it as a search
 *  keyword. The labels are the registry's tile names: the panel's title is
 *  the tile you pressed. */
export const SELECT_MODES: readonly (ToolMode<SelectionKind> & {
  info: string;
})[] = [
  {
    id: "wand",
    label: "Magic Wand",
    icon: Wand2,
    info: "Flood-selects the connected region of similar color around your click.",
  },
  {
    id: "edge",
    label: "Edge-aware",
    icon: Blend,
    info: "The wand, but it stops at object outlines instead of leaking through soft gradients.",
  },
  {
    id: "lasso",
    label: "Magnetic Lasso",
    icon: Magnet,
    info: "Click anchors around an object; the wire snaps to the edge between them. Double-click to close, Esc to cancel.",
  },
  {
    id: "colorRange",
    label: "Color Range",
    icon: BoxSelect,
    info: "Takes every pixel of that color anywhere in the image — not just the patch you clicked.",
  },
  {
    id: "rect",
    label: "Rectangle",
    icon: SquareDashed,
    info: "Drag a rectangle. This one ignores clicks — press, drag, release.",
  },
  {
    id: "ellipse",
    label: "Ellipse",
    icon: CircleDashed,
    info: "Drag the ellipse inscribed in the box you sweep. Ignores clicks — press, drag, release.",
  },
];

/** SELECT_MODES with the panel-level how-to appended to every lightbulb.
 *  The panel's ONE lightbulb: the mode, the gesture, the selection
 *  shortcuts, and where Combine lives. Built once at module scope; the
 *  palette keeps consuming the pure strings above. */
const PANEL_MODES: readonly ToolMode<SelectionKind>[] = SELECT_MODES.map(
  (m) => ({
    ...m,
    info: (
      <>
        {m.info}{" "}
        {isMarqueeKind(m.id)
          ? "Press, drag and release on the canvas."
          : "Click the canvas to select."}{" "}
        <Kbd>{shortcutLabel("Alt+A")}</Kbd> selects all, <Kbd>{shortcutLabel("Alt+D")}</Kbd> deselects,{" "}
        <Kbd>{shortcutLabel("Ctrl+J")}</Kbd> copies and <Kbd>{shortcutLabel("Ctrl+Shift+J")}</Kbd> cuts the
        selection to a new layer. Whether this replaces the selection or adds to it is Combine — New, Add,
        Subtract or Intersect — in the Review panel (<Kbd>{shortcutLabel("Alt+R")}</Kbd>) and the right-click
        menu; <Kbd>{shortcutLabel("Shift")}</Kbd> adds and <Kbd>{shortcutLabel("Alt")}</Kbd> subtracts for one
        gesture whatever it says.
      </>
    ),
  }),
);

/** The five refine operations, in the order the segments show them. One is
 *  "open" at a time and the single row under them edits that one. Ranges are
 *  the engine's, unchanged. */
type RefineParam = keyof RefineSettings;
const REFINE_PARAMS: readonly {
  id: RefineParam;
  label: string;
  icon: LucideIcon;
  min: number;
  max: number;
  title: string;
}[] = [
  { id: "islands", label: "Islands", icon: Grip, min: 0, max: 200, title: "Islands — drop specks smaller than this" },
  { id: "holes", label: "Holes", icon: CircleDot, min: 0, max: 200, title: "Holes — fill pinholes smaller than this" },
  { id: "smooth", label: "Smooth", icon: Spline, min: 0, max: 8, title: "Smooth — round off jagged edges" },
  { id: "feather", label: "Feather", icon: Feather, min: 0, max: 8, title: "Feather — soften the edge of a mask made from the selection" },
  { id: "expand", label: "Expand", icon: Maximize2, min: -10, max: 10, title: "Expand — grow or shrink the edge" },
];

type SelectAction = "all" | "deselect" | "copy" | "cut" | "delete" | "remove";

export function SelectSettings({
  disabled,
  selection,
}: {
  disabled: boolean;
  selection: SelectionControls;
}) {
  const patchmatch = isPatchmatchEnabled();
  // The six Select tiles share this panel; the right-click menu reads the
  // LIT one's key, so the actions go out under it.
  const litKey = useToolStore((s) => s.activeSubTool);
  const coverage = useToolStore((s) => s.selectionCoverage);
  const refine = useToolStore((s) => s.selectionRefine);
  const setRefine = useToolStore((s) => s.setSelectionRefine);
  const requestRefine = useToolStore((s) => s.requestRefine);
  const previewing = useToolStore((s) => s.refinePreviewing);
  const refining = useToolStore((s) => s.refineBusy);
  const setOne = (key: keyof RefineSettings) => (v: number) =>
    setRefine((r) => ({ ...r, [key]: v }));
  const canRefine = !disabled && selection.active;
  // Holes first: it's the one people reach for after a wand click leaves
  // pinholes. Panel-local on purpose — it is only which row is showing, not a
  // setting, and it has no business in a persisted store.
  const [param, setParam] = useState<RefineParam>("holes");
  const open = REFINE_PARAMS.find((r) => r.id === param) ?? REFINE_PARAMS[0];
  const coverageId = useId();

  // The Selection row's buttons, in the right-click menu (panelActions.ts):
  // the same handlers, so their undo steps and toasts are this panel's.
  const noSel = disabled ? "No image" : !selection.active ? "Nothing selected" : undefined;
  usePublishPanelActions(litKey.startsWith("select/") ? litKey : null, [
    { id: "all", label: "Select all", disabledReason: disabled ? "No image" : undefined, run: selection.onSelectAll },
    { id: "deselect", label: "Deselect", disabledReason: noSel, run: selection.onDeselect },
    { id: "delete", label: "Delete selection", disabledReason: noSel, run: selection.onDelete },
    { id: "copy", label: "Copy to new layer", disabledReason: noSel, run: selection.onNewLayerCopy },
    { id: "cut", label: "Cut to new layer", disabledReason: noSel, run: selection.onNewLayerCut },
    ...(patchmatch
      ? [{ id: "remove", label: "Remove object", disabledReason: noSel, run: selection.onRemoveObject }]
      : []),
  ]);

  // Refine's line while it is shut, so a pending preview or a running
  // refinement is never hidden behind the chevron.
  const refineSummary = refining
    ? "Refining…"
    : previewing
      ? "Preview not applied"
      : !selection.active
        ? "Needs a selection"
        : undefined;

  return (
    <ToolPanel density="adaptive" data-panel="select">
      <ToolModeToggle
        modes={PANEL_MODES}
        activeMode={selection.kind}
        onModeChange={selection.onKindChange}
        disabled={disabled}
        density="compact"
        // ── How much is selected ──────────────────────────────────────────
        // Under the title, outside the animated body: a mode switch neither
        // moves it nor re-mounts the live region. Always present — "Nothing
        // selected" rather than an absent line — so a click that misses
        // reads as a miss. The status bar shows the same number while it is
        // non-zero; both read the engine's count (selectionCoverage), never
        // the overlay's geometry.
        status={
          <p
            id={coverageId}
            className="text-xs tabular-nums text-theme-muted-foreground"
            aria-live="polite"
            data-testid="selection-coverage"
          >
            {coverage ? describeCoverage(coverage) : "Nothing selected"}
          </p>
        }
      >
        {(kind) => {
          // Only what this mode uses (selectReasons.ts). The lasso and the
          // marquees use no setting, so they get how-to-do-it instead of two
          // disabled sliders explaining that they do not apply.
          const uses = selectApplicability(kind);
          if (uses.hint) {
            return (
              <p className="text-2xs leading-relaxed text-theme-muted-foreground" data-testid="select-gesture-hint">
                {uses.hint}
              </p>
            );
          }
          return (
            <ControlCluster label={`${SELECT_MODES.find((m) => m.id === kind)?.label} settings`}>
              {/* Live: moving it re-runs the last click from the same seed
                  (useSelectionActions → selection_retune), so you watch the
                  sky come in before the building does. */}
              <SizeSlider
                layout="inline"
                label="Tolerance"
                value={selection.tolerance}
                min={0}
                max={120}
                onChange={selection.onToleranceChange}
                disabled={disabled}
              />
              {uses.edge && (
                // The engine walls the fill at pixels whose Sobel strength
                // EXCEEDS this value (src/selection.rs), so a lower number
                // stops at fainter edges. It was labeled "Edge sensitivity",
                // which reads the other way round; the value, its range and
                // its direction are unchanged, only the name says what it is.
                <SizeSlider
                  layout="inline"
                  label="Edge threshold"
                  labelInfo="How strong an outline must be to stop the fill. Lower stops at fainter edges and selects less; higher stops only at strong outlines."
                  value={selection.edgeThreshold}
                  min={10}
                  max={255}
                  onChange={selection.onEdgeThresholdChange}
                  disabled={disabled}
                />
              )}
            </ControlCluster>
          );
        }}
      </ToolModeToggle>

      {/* ── Act on the selection ─────────────────────────────────────────
          One ACTION ToolButtonGroup (no `value`, so no tile ever lights), 3
          across in compact tiles: All · Deselect · Copy keep the pixels, Cut
          · Delete · Remove change them and carry the destructive ink on their
          icon. Each tile's full name and shortcut is its tooltip. All works
          with an image and nothing selected; the rest need a selection, and
          the readout above (their description) says why they are off. */}
      <div role="group" aria-label="Selection actions" aria-describedby={coverageId}>
        <ToolButtonGroup<SelectAction>
          columns={3}
          stacked
          compact
          disabled={disabled}
          onChange={(id) => {
            if (id === "all") selection.onSelectAll();
            else if (id === "deselect") selection.onDeselect();
            else if (id === "delete") selection.onDelete();
            else if (id === "copy") selection.onNewLayerCopy();
            else if (id === "cut") selection.onNewLayerCut();
            else if (id === "remove") selection.onRemoveObject();
          }}
          options={[
            // Two different glyphs: lucide made BoxSelect an alias of
            // SquareDashed, so All and Deselect had drawn the same square.
            { id: "all", label: "All", icon: SquareDashed, title: shortcutLabel("Select all (Alt+A)") },
            {
              id: "deselect",
              label: "Deselect",
              icon: SquareDashedX,
              disabled: !selection.active,
              title: shortcutLabel("Deselect (Alt+D)"),
            },
            {
              id: "copy",
              label: "Copy",
              icon: CopyPlus,
              disabled: !selection.active,
              title: shortcutLabel("Copy selection to a new layer (Ctrl+J)"),
            },
            {
              id: "cut",
              label: "Cut",
              icon: Scissors,
              disabled: !selection.active,
              destructive: true,
              title: shortcutLabel("Cut selection to a new layer — removes it from this one (Ctrl+Shift+J)"),
            },
            {
              id: "delete",
              label: "Delete",
              icon: Trash2,
              disabled: !selection.active,
              destructive: true,
              title: "Delete selection — clears the selected pixels",
            },
            // Only while the PatchMatch switch is on (lib/patchmatch.ts).
            ...(patchmatch
              ? [
                  {
                    id: "remove" as const,
                    label: "Remove",
                    icon: Eraser,
                    disabled: !selection.active,
                    destructive: true,
                    title:
                      "Remove: erase the selection and fill it from the rest of the photo. A whole background turns white; use Delete to make it see-through.",
                  },
                ]
              : []),
          ]}
        />
      </div>

      {/* ── Refine ───────────────────────────────────────────────────────
          Non-modal, on this panel, behind one disclosure named for what it
          holds. Height-aware (UI Refinement Day 6): open by default once the
          settings body is tall enough for the regular layout, shut in a short
          window, where most selections never need it; a click is remembered
          for the tool session, and a live preview or a running refine holds
          it open whatever the height. Closed it still says what matters (a preview not yet applied, a
          refinement running, that it needs a selection). Collapsing only
          hides it: the controls stay mounted, so a preview is never
          cancelled by the chevron; leaving the tool or switching photos ends
          it, as before (useSelectionActions). The engine work is
          src/selection_refine.rs. */}
      <CollapsibleSection
        label="Refine"
        density="compact"
        summary={refineSummary}
        autoOpen="regular"
        holdOpen={previewing || refining}
        info={
          <>
            Clean Up removes specks under 4 px, fills pinholes under 6 px,
            smooths the edge and pulls it in 1 px, in one step. The five
            operations do the same one at a time: pick one, move its value to
            preview it on the ants and the readout, then Apply. Feather only
            softens a mask made from the selection (Layers → Add mask), so it
            changes nothing to apply here. Apply is one undo step, and like any
            selection change it keeps a full copy of the image, so on a very
            large photo it spends one of your few undo steps — the Undo
            readout in the status bar shows when.
          </>
        }
      >
        {/* An ACTION, apart from the operation CHOICE below: a screen reader
            hears a button here and a radio group there. */}
        <ToolButton
          className="min-h-11 w-full"
          disabled={!canRefine || refining}
          onClick={() => requestRefine("cleanUp")}
          title="Remove specks, fill pinholes, smooth the edge — one undo step"
        >
          <Sparkles />
          Clean Up
        </ToolButton>
        {/* The five operations: the segmented radio group (Combine's
            variant — one Tab stop, arrows). Icon-only, so each segment's
            name is its aria-label and its tooltip; the row under it shows
            the picked one's name. */}
        <ToolButtonGroup<RefineParam>
          segmented
          aria-label="Refine operation"
          value={param}
          onChange={setParam}
          disabled={!canRefine}
          options={REFINE_PARAMS.map((r) => ({ id: r.id, label: r.label, icon: r.icon, title: r.title }))}
        />
        <ControlCluster>
          <SizeSlider
            layout="inline"
            label={open.label}
            unit=" px"
            value={refine[open.id]}
            min={open.min}
            max={open.max}
            onChange={setOne(open.id)}
            disabled={!canRefine}
          />
        </ControlCluster>
        {param === "feather" && (
          <p className="text-2xs leading-relaxed text-theme-muted-foreground">
            Feather softens a mask made from this selection (Layers → Add mask). The selection itself stays as it is.
          </p>
        )}
        {/* Apply belongs to Refine alone, and says so: a bare "Apply" read as
            the whole panel's button, so after Remove (which runs at once and
            clears the selection) it sat there gray with no reason given. With
            nothing selected it is not shown at all, and the line says what
            does run without it. */}
        {selection.active ? (
          <PanelActionBar
            reason={isNoopRefine(refine) ? "Set Islands, Holes, Smooth or Expand above 0 to refine." : undefined}
          >
            <PanelAction
              disabled={!canRefine || refining || isNoopRefine(refine)}
              onClick={() => requestRefine("apply")}
            >
              Apply refine
            </PanelAction>
          </PanelActionBar>
        ) : (
          <p className="text-2xs leading-relaxed text-theme-muted-foreground">
            Select something to refine it. Delete, Cut and Remove above happen right away, no Apply.
          </p>
        )}
      </CollapsibleSection>
      {/* Outside the disclosure so it is seen and heard even when shut. */}
      {refining && (
        <p role="status" className="flex items-center gap-1 text-2xs text-theme-muted-foreground">
          <StatusMark kind="working" />
          Refining selection…
        </p>
      )}
    </ToolPanel>
  );
}
