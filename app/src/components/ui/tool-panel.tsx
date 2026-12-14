// The vertical rhythm of one tool panel's body: header, controls, a collapsed section,
// action bar, 16px apart. Nothing else — no padding (the sidebar owns the
// inset), no border, no scroll.
//
// WHY A COMPONENT FOR ONE CLASS. Night 3 measured three panels with three
// frames: Paint (via ToolModeToggle) stacked at 16px, Eraser at 16px, and
// Crop at 12px with a `-mt-2` that pulled its header 8px above the other two
// — a leftover from the icon row that moved to the sidebar header, which
// ToolModeToggle had already dropped and Crop never did. The number lived in
// each panel, so each panel picked its own. It lives here now.
//
// COMPACT DENSITY (UI Refinement Day 1, 12-09-2026). `density="compact"` is
// opt-in and leaves the default alone: 12px between the panel's distinct
// parts instead of 16, for a panel whose sliders sit in a `ControlCluster` of
// inline rows (8px apart). Pilot: the five Enhance panels. docs/06.1 §12 says
// when each density is right.
//
// ADAPTIVE (UI Refinement Day 6, 12-09-2026). `density="adaptive"` is the one
// opt-in that lets a Tools panel follow the height its settings body really
// has (components/ui/panel-density.tsx): compact in a short window, regular
// (16px; a laptop, sliders still on one line with label and value) and
// comfortable (24px; a tall window, sliders on their own line under label
// and value) as the body grows. The frame publishes its resolved density, so the
// compact parts inside it follow without each being told. Outside the Tools
// sidebar there is no budget and adaptive is exactly compact.
import * as React from "react";
import { cn } from "@/lib/utils";
import {
  PanelFrameProvider,
  useAdaptiveDensity,
  usePanelFrame,
  type PanelDensity,
} from "@/components/ui/panel-density";

/** The gap between a panel's parts, per density. All on the spacing scale
 *  (R1): 12 / 16 / 24px. */
const PART_GAP: Record<PanelDensity, string> = {
  compact: "space-y-3",
  regular: "space-y-4",
  comfortable: "space-y-6",
};

export function ToolPanel({
  className,
  density = "regular",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  /** `regular` (default): 16px between parts. `compact`: 12px — for panels
   *  built from inline rows in a `ControlCluster`. `adaptive`: compact,
   *  regular or comfortable from the measured settings height (Tools only). */
  density?: "regular" | "compact" | "adaptive";
}) {
  const frame = usePanelFrame();
  const measured = useAdaptiveDensity();
  // An adaptive frame resolves from the budget; a compact panel nested in
  // one follows it; anything else is what it says.
  const resolved: PanelDensity =
    density === "adaptive" ? measured : density === "compact" ? (frame ?? "compact") : "regular";
  const adaptive = density === "adaptive" || (density === "compact" && frame != null);
  const body = (
    <div
      data-slot="tool-panel"
      data-density={density === "regular" ? undefined : resolved}
      // The CSS hook for the stacked rows (styles.css, "Adaptive density"):
      // only on a frame that adapts, so a fixed compact panel elsewhere never
      // matches it.
      data-panel-density={adaptive ? resolved : undefined}
      className={cn(PART_GAP[resolved], className)}
      {...props}
    />
  );
  return density === "adaptive" ? <PanelFrameProvider density={resolved}>{body}</PanelFrameProvider> : body;
}

/**
 * A column of inline control rows (`ControlRow` / `SizeSlider` with
 * `layout="inline"`) that share ONE set of columns: label | track | value.
 * The rows are CSS subgrids of this grid (styles.css, "Compact control
 * rows"), so the label column is as wide as the longest label in the cluster,
 * the value column as wide as the widest value, and every track starts and
 * ends at the same x. 8px between rows. Below ~200px of width the rows fall
 * back to label | value over a full-width track (a container query on this
 * element), so a narrow dock never crushes a track to nothing.
 *
 * `label` names the cluster as a group for a screen reader ("Tone",
 * "Detail") without drawing a heading: on screen the grouping is whitespace.
 *
 * Inside an adaptive frame at comfortable density the same rows stack —
 * label and value over a full-width track, 16px apart — by CSS
 * alone (styles.css, "Adaptive density"): one set of inputs, never remounted,
 * so focus, a typed draft and a drag survive a window resize.
 */
export function ControlCluster({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-slot="control-cluster"
      role={label ? "group" : undefined}
      aria-label={label}
      className={className}
    >
      <div data-slot="cluster-grid">{children}</div>
    </div>
  );
}
