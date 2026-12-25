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
import { RichText } from "@/components/ui/rich-text";
import { t, useT } from "@/lib/i18n";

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
    get label() { return t("tools.select.wand"); },
    icon: Wand2,
    get info() { return t("tools.select.wand.info"); },
  },
  {
    id: "edge",
    get label() { return t("tools.select.edge"); },
    icon: Blend,
    get info() { return t("tools.select.edge.info"); },
  },
  {
    id: "lasso",
    get label() { return t("tools.select.lasso"); },
    icon: Magnet,
    get info() { return t("tools.select.lasso.info"); },
  },
  {
    id: "colorRange",
    get label() { return t("tools.select.colorRange"); },
    icon: BoxSelect,
    get info() { return t("tools.select.colorRange.info"); },
  },
  {
    id: "rect",
    get label() { return t("tools.select.rect"); },
    icon: SquareDashed,
    get info() { return t("tools.select.rect.info"); },
  },
  {
    id: "ellipse",
    get label() { return t("tools.select.ellipse"); },
    icon: CircleDashed,
    get info() { return t("tools.select.ellipse.info"); },
  },
];

/** SELECT_MODES with the panel-level how-to appended to every lightbulb.
 *  The panel's ONE lightbulb: the mode, the gesture, the selection
 *  shortcuts, and where Combine lives. Built as the panel draws, so it is in
 *  the language of the moment; the palette keeps consuming the pure strings
 *  above. */
const panelModes = (): readonly ToolMode<SelectionKind>[] =>
  SELECT_MODES.map((m) => ({
    ...m,
    info: (
      <>
        {m.info} {isMarqueeKind(m.id) ? t("tools.select.howDrag") : t("tools.select.howClick")}{" "}
        <RichText text={t("tools.select.keys")} tags={{ kbd: (keys) => <Kbd>{shortcutLabel(keys)}</Kbd> }} />
      </>
    ),
  }));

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
  {
    id: "islands",
    get label() { return t("tools.refine.islands"); },
    icon: Grip,
    min: 0,
    max: 200,
    get title() { return t("tools.refine.islands.title"); },
  },
  {
    id: "holes",
    get label() { return t("tools.refine.holes"); },
    icon: CircleDot,
    min: 0,
    max: 200,
    get title() { return t("tools.refine.holes.title"); },
  },
  {
    id: "smooth",
    get label() { return t("tools.refine.smooth"); },
    icon: Spline,
    min: 0,
    max: 8,
    get title() { return t("tools.refine.smooth.title"); },
  },
  {
    id: "feather",
    get label() { return t("tools.refine.feather"); },
    icon: Feather,
    min: 0,
    max: 8,
    get title() { return t("tools.refine.feather.title"); },
  },
  {
    id: "expand",
    get label() { return t("tools.refine.expand"); },
    icon: Maximize2,
    min: -10,
    max: 10,
    get title() { return t("tools.refine.expand.title"); },
  },
];

type SelectAction = "all" | "deselect" | "copy" | "cut" | "delete" | "remove";

export function SelectSettings({
  disabled,
  selection,
}: {
  disabled: boolean;
  selection: SelectionControls;
}) {
  const t = useT();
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
  const noSel = disabled ? t("tools.noImage") : !selection.active ? t("tools.select.nothing") : undefined;
  usePublishPanelActions(litKey.startsWith("select/") ? litKey : null, [
    { id: "all", label: t("tools.select.all.menu"), disabledReason: disabled ? t("tools.noImage") : undefined, run: selection.onSelectAll },
    { id: "deselect", label: t("tools.select.deselect.menu"), disabledReason: noSel, run: selection.onDeselect },
    { id: "delete", label: t("tools.select.delete.menu"), disabledReason: noSel, run: selection.onDelete },
    { id: "copy", label: t("tools.select.copy.menu"), disabledReason: noSel, run: selection.onNewLayerCopy },
    { id: "cut", label: t("tools.select.cut.menu"), disabledReason: noSel, run: selection.onNewLayerCut },
    ...(patchmatch
      ? [{ id: "remove", label: t("tools.select.remove.menu"), disabledReason: noSel, run: selection.onRemoveObject }]
      : []),
  ]);

  // Refine's line while it is shut, so a pending preview or a running
  // refinement is never hidden behind the chevron.
  const refineSummary = refining
    ? t("tools.refine.busy")
    : previewing
      ? t("tools.refine.pending")
      : !selection.active
        ? t("tools.refine.needs")
        : undefined;

  return (
    <ToolPanel density="adaptive" data-panel="select">
      <ToolModeToggle
        modes={panelModes()}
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
            {coverage ? describeCoverage(coverage) : t("tools.select.nothing")}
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
            <ControlCluster label={t("tools.select.settings", { mode: SELECT_MODES.find((m) => m.id === kind)?.label ?? "" })}>
              {/* Live: moving it re-runs the last click from the same seed
                  (useSelectionActions → selection_retune), so you watch the
                  sky come in before the building does. */}
              <SizeSlider
                layout="inline"
                label={t("tools.select.tolerance")}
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
                  label={t("tools.select.threshold")}
                  labelInfo={t("tools.select.threshold.info")}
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
      <div role="group" aria-label={t("tools.select.actions")} aria-describedby={coverageId}>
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
            { id: "all", label: t("tools.select.all"), icon: SquareDashed, title: shortcutLabel(t("tools.select.all.title")) },
            {
              id: "deselect",
              label: t("tools.select.deselect"),
              icon: SquareDashedX,
              disabled: !selection.active,
              title: shortcutLabel(t("tools.select.deselect.title")),
            },
            {
              id: "copy",
              label: t("tools.select.copy"),
              icon: CopyPlus,
              disabled: !selection.active,
              title: shortcutLabel(t("tools.select.copy.title")),
            },
            {
              id: "cut",
              label: t("tools.select.cut"),
              icon: Scissors,
              disabled: !selection.active,
              destructive: true,
              title: shortcutLabel(t("tools.select.cut.title")),
            },
            {
              id: "delete",
              label: t("tools.select.delete"),
              icon: Trash2,
              disabled: !selection.active,
              destructive: true,
              title: t("tools.select.delete.title"),
            },
            // Only while the PatchMatch switch is on (lib/patchmatch.ts).
            ...(patchmatch
              ? [
                  {
                    id: "remove" as const,
                    label: t("tools.select.remove"),
                    icon: Eraser,
                    disabled: !selection.active,
                    destructive: true,
                    title:
                      t("tools.select.remove.title"),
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
        label={t("tools.refine.title")}
        density="compact"
        summary={refineSummary}
        autoOpen="regular"
        holdOpen={previewing || refining}
        info={t("tools.refine.info")}
      >
        {/* An ACTION, apart from the operation CHOICE below: a screen reader
            hears a button here and a radio group there. */}
        <ToolButton
          className="min-h-11 w-full"
          disabled={!canRefine || refining}
          onClick={() => requestRefine("cleanUp")}
          title={t("tools.refine.cleanUp.title")}
        >
          <Sparkles />
          {t("tools.refine.cleanUp")}
        </ToolButton>
        {/* The five operations: the segmented radio group (Combine's
            variant — one Tab stop, arrows). Icon-only, so each segment's
            name is its aria-label and its tooltip; the row under it shows
            the picked one's name. */}
        <ToolButtonGroup<RefineParam>
          segmented
          aria-label={t("tools.refine.operation")}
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
            {t("tools.refine.feather.body")}
          </p>
        )}
        {/* Apply belongs to Refine alone, and says so: a bare "Apply" read as
            the whole panel's button, so after Remove (which runs at once and
            clears the selection) it sat there gray with no reason given. With
            nothing selected it is not shown at all, and the line says what
            does run without it. */}
        {selection.active ? (
          <PanelActionBar
            reason={isNoopRefine(refine) ? t("tools.refine.noop") : undefined}
          >
            <PanelAction
              disabled={!canRefine || refining || isNoopRefine(refine)}
              onClick={() => requestRefine("apply")}
            >
              {t("tools.refine.apply")}
            </PanelAction>
          </PanelActionBar>
        ) : (
          <p className="text-2xs leading-relaxed text-theme-muted-foreground">
            {t("tools.refine.empty")}
          </p>
        )}
      </CollapsibleSection>
      {/* Outside the disclosure so it is seen and heard even when shut. */}
      {refining && (
        <p role="status" className="flex items-center gap-1 text-2xs text-theme-muted-foreground">
          <StatusMark kind="working" />
          {t("tools.refine.working")}
        </p>
      )}
    </ToolPanel>
  );
}
