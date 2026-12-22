// Review → Combine: how the next region meets the selection, and the placed
// objects as regions. Split out of ReviewPanel.tsx unchanged — the strip, the
// readout and the object rows read and write the tool store directly, so the
// panel only places them in its section slot.
import {
  Square,
  SquaresIntersect,
  SquaresSubtract,
  SquaresUnite,
} from "lucide-react";
import { ReselectBar } from "@/components/ui/reselect-bar";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { Kbd } from "@/components/ui/kbd";
import { shortcutLabel } from "@/lib/platform";
import type { SelectionCombineMode } from "@/lib/selectionBool";
import { describeCoverage } from "@/lib/selectionCoverage";
import { useToolStore } from "@/stores/useToolStore";
import type { ReselectObject } from "./ReviewPanel";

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

/** The section head's extras: the chosen mode's name and the explainer. */
export function CombineActions() {
  const combine = useToolStore((s) => s.selectionCombine);
  return (
    <>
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
    </>
  );
}

/** The mode strip, its coverage readout and the object rows. */
export function CombineBody({ objects }: { objects: readonly ReselectObject[] }) {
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

  return (
    <>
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
    </>
  );
}
