// One control in a tool panel: label on the left, live value on the right, the
// control underneath, and — when the control is off — the reason under that.
//
// FOUR FIXED SLOTS, marked with `data-slot` so a test can find them without
// knowing the markup: `label`, `value`, `control`, `reason`. Before Night 3
// this row existed twice, half each time: `SizeSlider` had label + value +
// control and no way to say why it was disabled; `StabilizerRow` had a label
// and a control and no value. Crop's "Ratio" and Pen's "Background" were a
// third and fourth spelling. They now share this one.
//
// ONE RHYTHM: `space-y-2` (8px) from the header to the control and from the
// control to the reason. The slider used 6px and the tile groups 8px; 8px is
// the spacing scale's most-used step (UI_CONSISTENCY §2) and what
// `ToolButtonGroup`'s own label already used, so the slider moved, not the
// fifteen tile-group importers.
//
// NAMING THE CONTROL. The label is a plain span with an id, handed to the
// control through the render-prop form of `children`, so a radio group can
// point `aria-labelledby` at the words already on screen. The info lightbulb
// sits beside the label, not inside it, so its "info" button name never leaks
// into the control's accessible name.
//
// THE REASON. A disabled control with no explanation is a dead end — the
// reader sees an off switch and no way to turn it on. `reason` renders as
// visible text (not a tooltip: touch has no hover) and its id is handed to the
// control for `aria-describedby`, so a screen reader hears it too.
//
// EDITED. A per-photo value this photo has moved off its default gets a dot
// after the label and a reset button beside the value (Plan A §4.3), so after
// a photo switch you can tell at a glance which numbers this photo changed.
// Defaults show nothing. Pass `edited` only for per-photo values.
//
// THE RIGHT SIDE, in this order (11-18, Chris): the reset arrow (only while
// edited), then the row's one-click `action` icon (e.g. Resize › Quality's
// Auto), then the value. The value stays the header's last child.
//
// TWO LAYOUTS (UI Refinement Day 1, 12-09-2026). `stacked` (default) is the
// row above: label and value on one line, the control under them. `inline`
// is the compact density — label | control | value on ONE line, the shape a
// precision inspector uses for a column of sliders. Same slots, same ids,
// same reason line (spanning the row underneath). Two differences, both for
// a 226px column: the reset arrow's slot is RESERVED on a row that can be
// edited, so the track never jumps when the dot appears; and the columns are
// the parent `ControlCluster`'s (CSS subgrid), so every track in a cluster
// starts and ends at the same x whatever its label. In a container too narrow
// for three columns the row falls back to label | value over a full-width
// control (styles.css, "Compact control rows").
import * as React from "react";
import { RotateCcw, type LucideIcon } from "lucide-react";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { ReasonNote } from "@/components/ui/status-note";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ControlRowIds {
  /** id of the visible label text — for `aria-labelledby`. */
  labelId: string;
  /** id of the reason line, present only while a reason renders — for
   *  `aria-describedby`. */
  reasonId: string | undefined;
}

export interface ControlRowProps {
  /** The control's name, left-aligned. Plain words: it is also the name a
   *  screen reader reads for a control that points at it. */
  label: string;
  /** Lightbulb hint, placed right after the label (the right side is the
   *  value's). */
  info?: React.ReactNode;
  /** The live value, right-aligned, tabular figures. Omit for a control whose
   *  state is already visible in the control itself (a lit tile). */
  value?: React.ReactNode;
  /** Why the control is unavailable. Render it only while it is. */
  reason?: React.ReactNode;
  /** A per-photo value moved off its default: shows the edited dot and a
   *  reset button that calls `onReset`. Omit, or pass `isEdited: false`, for
   *  a default. */
  edited?: {
    isEdited: boolean;
    onReset: () => void;
    disabled?: boolean;
    /** False: the reset arrow alone, no "changed on this photo" dot — for a
     *  value that isn't per-photo but still wants one-click back to default
     *  (Shapes › Corner Radius, Chris 11-25-2026). */
    dot?: boolean;
  };
  /** A one-click icon button between the reset arrow and the value, e.g. an
   *  Auto that fills the control in. `label` is its name and its hover title. */
  action?: { label: string; icon: LucideIcon; onClick: () => void; disabled?: boolean };
  /** The control. Use the function form to wire the label / reason ids. */
  children: React.ReactNode | ((ids: ControlRowIds) => React.ReactNode);
  className?: string;
  /** `row` (default): a tool panel's small muted label. `section`: a
   *  dialog's section heading, the same face as the Export dialog's File Name
   *  label (text-xs, semibold), for a pane whose rows are its sections
   *  (Image Format · File Name · Camera Info, Chris 11-23-2026). */
  variant?: "row" | "section";
  /** `stacked` (default): label and value over the control. `inline`: label |
   *  control | value on one line — compact density; put inline rows in a
   *  `ControlCluster` (components/ui/tool-panel) so their columns align. */
  layout?: "stacked" | "inline";
}

const ROW_ICON_BUTTON =
  "flex size-4 items-center justify-center rounded-sm text-theme-muted-foreground hover:text-theme-foreground disabled:opacity-40";

export function ControlRow({ label, info, value, reason, edited, action, children, className, variant = "row", layout = "stacked" }: ControlRowProps) {
  const t = useT();
  const baseId = React.useId();
  const labelId = `${baseId}-label`;
  const reasonId = reason ? `${baseId}-reason` : undefined;
  const dot = edited?.isEdited && edited.dot !== false && (
    <span
      data-slot="edited"
      role="img"
      aria-label={t("commands.ui.changed.name", { label })}
      title={t("commands.ui.changed")}
      className="size-1.5 shrink-0 rounded-full bg-theme-primary"
    />
  );
  const reset = edited?.isEdited && (
    <button
      type="button"
      data-slot="reset"
      onClick={edited.onReset}
      disabled={edited.disabled}
      aria-label={t("commands.ui.reset", { label })}
      title={t("commands.ui.reset", { label })}
      className={ROW_ICON_BUTTON}
    >
      <RotateCcw aria-hidden className="size-3" />
    </button>
  );
  const actionButton = action && (
    <button
      type="button"
      data-slot="action"
      onClick={action.onClick}
      disabled={action.disabled}
      aria-label={action.label}
      title={action.label}
      className={ROW_ICON_BUTTON}
    >
      <action.icon aria-hidden className="size-3" />
    </button>
  );
  const control = typeof children === "function" ? children({ labelId, reasonId }) : children;

  if (layout === "inline") {
    return (
      <div data-slot="control-row" data-layout="inline" className={className}>
        <span data-slot="row-label" className="flex min-w-0 items-center gap-1 text-2xs text-theme-muted-foreground">
          <span id={labelId} data-slot="label">
            {label}
          </span>
          {info && <InfoTooltip info={info} label={label} />}
          {/* Reserved while the row can be edited, so a dot appearing never
              widens the shared label column and moves every track. */}
          {dot || (edited && edited.dot !== false && <span aria-hidden className="size-1.5 shrink-0" />)}
        </span>
        <div data-slot="control" className="flex min-w-0 items-center">
          {control}
        </div>
        <span data-slot="row-end" className="flex items-center justify-end gap-1 text-2xs">
          {/* Reserved while not edited, so the track keeps its width. */}
          {edited && (reset || <span aria-hidden className="size-4" />)}
          {actionButton}
          {value != null && (
            <span data-slot="value" className="tabular-nums text-theme-foreground">
              {value}
            </span>
          )}
        </span>
        {reason && <ReasonNote id={reasonId}>{reason}</ReasonNote>}
      </div>
    );
  }

  return (
    <div data-slot="control-row" className={cn("space-y-2", className)}>
      <div className={cn("flex items-center gap-1", variant === "section" ? "text-xs" : "text-2xs")}>
        <span
          className={cn(
            "mr-auto flex items-center gap-1",
            variant === "section" ? "font-semibold text-text-muted" : "text-theme-muted-foreground",
          )}
        >
          <span id={labelId} data-slot="label">
            {label}
          </span>
          {info && <InfoTooltip info={info} label={label} />}
          {dot}
        </span>
        {reset}
        {actionButton}
        {value != null && (
          <span data-slot="value" className="ml-1 tabular-nums text-theme-foreground">
            {value}
          </span>
        )}
      </div>
      <div data-slot="control">{control}</div>
      {reason && (
        <ReasonNote id={reasonId}>{reason}</ReasonNote>
      )}
    </div>
  );
}
