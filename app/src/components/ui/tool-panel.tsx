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
import * as React from "react";
import { cn } from "@/lib/utils";

export function ToolPanel({
  className,
  density = "regular",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  /** `regular` (default): 16px between parts. `compact`: 12px — for panels
   *  built from inline rows in a `ControlCluster`. */
  density?: "regular" | "compact";
}) {
  return (
    <div
      data-slot="tool-panel"
      data-density={density === "compact" ? "compact" : undefined}
      className={cn(density === "compact" ? "space-y-3" : "space-y-4", className)}
      {...props}
    />
  );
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
