import * as React from "react";
import { ToolButton } from "@/components/ui/tool-button";
import { useRadioGroup } from "@/components/ui/use-radio-group";
import { cn } from "@/lib/utils";

export interface ToolButtonOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  /** Disable THIS tile only, on top of the group-wide `disabled`. An action
   *  group is rarely uniformly available — Selection's "All" works with
   *  nothing selected while Deselect/Delete/Copy/Cut do not. Without this a
   *  caller has to hand-roll the grid and loses the shared styling. */
  disabled?: boolean;
  /** Key badge in this tile's top-left corner — see ToolButton's `pro`. */
  pro?: boolean;
  /** Native tooltip for this tile. Action groups carry their keyboard
   *  shortcut here ("Select all (Alt+A)"), which is the only place that
   *  shortcut is discoverable from the panel. */
  title?: string;
  /** Light THIS tile from its OWN state instead of from the group's `value`.
   *  For an independent toggle sitting in a group of plain actions — Guides is
   *  H / V / Clear / Lock, where three are actions and Lock is on or off, and
   *  Rulers & Grid is two independent on/off features side by side. A
   *  single-select `value` cannot express either: as an action group (no
   *  `value`) the toggle loses its lit state, and as a select group the
   *  actions gain one they should not have.
   *
   *  Setting it also makes the tile a real toggle button to assistive tech —
   *  `aria-pressed` is emitted for tiles that carry this and for no others, so
   *  a plain action is never announced as "not pressed". Ignored for the
   *  announcement in a SELECT group, where the tile is a radio instead. */
  active?: boolean;
  /** This tile starts a new GROUP in one row of tiles (Export's Format row:
   *  JPEG PNG WebP AVIF · SVG · ORA PSD). Drawn as a gap and a thin rule
   *  before it, and marked `data-group-start`. Still ONE radio group: one Tab
   *  stop, arrows run straight through the groups. */
  groupStart?: boolean;
  /** An action that removes or moves pixels (Selection's Delete, Cut,
   *  Remove). Its icon takes the destructive ink (`--destructive-strong`,
   *  the token "Remove canvas" uses) so it reads apart from the actions
   *  beside it that keep the pixels (Deselect, Copy). The label keeps the
   *  tile's own color and the tile its own shape: a mark, not an alarm. It
   *  adds no confirmation and removes none: the handler decides that. */
  destructive?: boolean;
  /** The tile's accessible name when its visible label is a short form of it
   *  (Selection's "Copy" is "Copy to new layer"). It must CONTAIN the visible
   *  label, so a voice-control user who says what they see still reaches it
   *  (WCAG 2.5.3). Omitted, the visible label is the name, as before. Ignored
   *  by `segmented`, whose `label` already becomes the name. */
  ariaLabel?: string;
}

interface Props<T extends string> {
  options: readonly ToolButtonOption<T>[];
  /** The selected id. OMIT IT for an ACTION group — buttons that do something
   *  rather than pick something, so no tile is ever lit (the gallery's
   *  Auto Compress scope). `undefined === opt.id` is false for every option,
   *  which is exactly the wanted behavior.
   *
   *  PASSING THE PROP AT ALL is what makes this a SELECT group — a radio group
   *  to assistive tech, one Tab stop, arrow keys. Presence, not value: a
   *  select whose state has not loaded yet (`value={undefined}`) is still a
   *  select, with nothing checked. docs/06.1-UI-Consistency.md §7. */
  value?: T;
  onChange: (id: T) => void;
  /** Column count for the grid. Defaults to 2. `"row"`: every tile in one
   *  row, as many columns as tiles (a row whose length changes with what
   *  applies, like Export's Format row). */
  columns?: 1 | 2 | 3 | 4 | 5 | "row";
  /** One icon-only row in a recessed trough, the active segment raised — the
   *  Combine control (design: "Select Panel", 09-27-2026; the control moved to
   *  the REVIEW panel in ADR-075, the variant did not change).
   *
   *  A VARIANT, not a second control. It is the same `useRadioGroup` as the
   *  grid, so Night 2's contract comes with it unchanged: one Tab stop, arrow
   *  keys between segments, `aria-checked` on each. A separate segmented
   *  component would have been a second exclusive-choice implementation, which
   *  is the thing the constitution exists to prevent.
   *
   *  Icon-only, so each segment's `label` becomes its `aria-label`: the name
   *  must survive losing the visible text. The caller shows the active label
   *  elsewhere (SectionHeader's `value`) so the choice is still legible. */
  segmented?: boolean;
  /* NO `label` PROP since UI Night 8 (10-06-2026). It drew the same 2xs
     muted words, 8px above the grid, that `ControlRow`'s label slot draws —
     two primitives owning one job. Its 14 callers moved to
       <ControlRow label="…">{({ labelId }) => <ToolButtonGroup aria-labelledby={labelId} … />}</ControlRow>
     measured identical (glyph and grid rects) before the prop was deleted.
     A lightbulb goes in ControlRow's `info`. */
  /** Icon-on-top, text-below tiles (vs the default icon-left row). */
  stacked?: boolean;
  /** `stacked` only: ToolButton's compact tile (20px icon, 8px padding) for
   *  a grid in a compact panel. Same label size and target width. */
  compact?: boolean;
  /** Icon-left rows only: `start` lines the icon and label up on the left
   *  edge instead of centering them — a column of full-width action rows
   *  (Enhance › AI) reads down one edge. */
  align?: "center" | "start";
  /** Disable every tile (e.g. no image loaded). Default false. */
  disabled?: boolean;
  className?: string;
  /** The radio group's accessible name when no visible heading can be
   *  pointed at. Repeat the visible heading's words. */
  "aria-label"?: string;
  /** Point at the words on screen — ControlRow's `labelId`, a SectionHeader.
   *  Wins over `aria-label`. */
  "aria-labelledby"?: string;
  /** A sentence that explains the group, e.g. why some options are off. */
  "aria-describedby"?: string;
}

const COL_CLASS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
};

/**
 * A grid of ToolButtons. Three modes, all the same grid:
 *  - SELECT — pass `value`; one tile is lit (Shapes, Crop ratios, Effects).
 *    A named radio group: `role="radio"` + `aria-checked`, one Tab stop,
 *    arrows move and select (use-radio-group.ts).
 *  - ACTION — omit `value`; nothing ever lights (Wand → Selection).
 *  - TOGGLE — give an option its own `active`; that tile lights from its own
 *    state and gets `aria-pressed` (Guides → Lock, Rulers & Grid).
 *
 * Shares the border/active styling across all three so every "row of tiles"
 * control in the app looks the same.
 */
export function ToolButtonGroup<T extends string>(props: Props<T>) {
  const {
    options,
    value,
    onChange,
    columns = 2,
    segmented = false,
    stacked = false,
    compact = false,
    align = "center",
    disabled = false,
    className,
  } = props;
  // The mode comes from props the caller already passes, so no call site
  // had to change to become correct: `value` present = SELECT.
  const isSelect = "value" in props;
  const radio = useRadioGroup({
    ids: options.map((o) => o.id),
    selected: value,
    isDisabled: (i) => disabled || !!options[i].disabled,
    onSelect: onChange,
  });
  // Pointing at visible words beats a copy of them.
  const name = props["aria-labelledby"]
    ? { "aria-labelledby": props["aria-labelledby"] }
    : props["aria-label"]
      ? { "aria-label": props["aria-label"] }
      : {};
  return (
    <div className={cn("space-y-2", className)}>
      {/* grid-auto-rows:1fr equalizes every row to the tallest, so a longer
          label (e.g. "Hand-drawn") makes all buttons that size — not just its
          own row. Buttons stretch to fill via the default align-self. */}
      <div
        className={cn(
          segmented
            ? "flex gap-1 rounded-lg bg-bg-tertiary p-1"
            : "grid gap-2 [grid-auto-rows:1fr]",
          !segmented && columns !== "row" && COL_CLASS[columns],
        )}
        style={!segmented && columns === "row" ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
        {...(isSelect
          ? { ...radio.groupProps, ...name, "aria-describedby": props["aria-describedby"] }
          : {})}
      >
        {options.map((opt, i) => {
          const Icon = opt.icon;
          const lit = opt.active ?? value === opt.id;
          // One class for the tile, so the flags below compose instead of the
          // last spread winning.
          const tileClass = segmented
            ? cn(
                "flex-1 border-0 px-0 py-1.5",
                lit
                  ? "bg-bg-elevated text-theme-foreground shadow-md"
                  : "bg-transparent text-theme-muted-foreground hover:bg-theme-muted/30",
              )
            : cn(
                // The rule sits in the gap before the tile: the tile keeps
                // its own box, so its border and lit state are untouched.
                opt.groupStart
                  ? "relative ml-2 before:pointer-events-none before:absolute before:-left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-border"
                  : !stacked && align === "start" && "justify-start",
                opt.destructive && "[&_svg]:text-destructive-strong",
              ) || undefined;
          return (
            <ToolButton
              key={opt.id}
              active={lit}
              // SELECT: a radio. Otherwise TOGGLE tiles (own `active`) get
              // aria-pressed and ACTION tiles get nothing at all.
              {...(isSelect ? radio.itemProps(i) : { "aria-pressed": opt.active })}
              stacked={stacked}
              compact={stacked && compact}
              disabled={disabled || opt.disabled}
              pro={opt.pro}
              title={opt.title}
              onClick={() => onChange(opt.id)}
              className={tileClass}
              {...(opt.groupStart && !segmented ? { "data-group-start": "" } : {})}
              {...(opt.destructive && !segmented ? { "data-destructive": "" } : {})}
              // The visible text is gone, so the label becomes the name.
              {...(segmented
                ? { "aria-label": opt.label }
                : opt.ariaLabel
                  ? { "aria-label": opt.ariaLabel }
                  : {})}
            >
              {Icon && <Icon />}
              {!segmented && opt.label}
            </ToolButton>
          );
        })}
      </div>
    </div>
  );
}
