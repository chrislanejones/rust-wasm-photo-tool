import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReasonNote } from "@/components/ui/status-note";
import { cn } from "@/lib/utils";

/**
 * The action(s) you take at the bottom of a settings panel — Apply Crop,
 * Reset/Apply on Levels, Resize/Remove canvas, the eyedropper toggle.
 *
 * ONE VOCABULARY. Before this, that job was done four different ways across
 * six panels: a `Button size="large" w-full`, a `flex gap-2` of two `flex-1`
 * buttons, a segmented Off/On `ToolButtonGroup`, and a bare `ToolButton`. The
 * `Button` primitive was never the problem — `size="large"` is exactly right
 * and its own doc comment already names "Apply Crop" as the reference. The
 * drift was LAYOUT, so that is all this owns: how the actions sit in the row.
 * The button itself is still `Button size="large"`.
 *
 * FIVE of the six adopt this: Crop, Levels, Canvas Size, Color Picker and
 * Remove Object. The sixth — Rulers & Grid — is two on/off SETTINGS, not
 * commits, so it took the tile vocabulary instead (`ToolButtonGroup` with a
 * per-option `active`). A commit-weight button for "is the grid showing" would
 * have been the same mismatch in the other direction.
 *
 * INLINE, NOT STICKY. The bar is the last thing in the panel's content and
 * scrolls with it. A sidebar panel is short enough that a pinned footer would
 * cost more vertical room than it buys, and it would need a second scroll
 * container to sit outside of.
 *
 * AT THE FOOT WHEN THERE IS ROOM (`foot`, UI Refinement closeout, 12-10-2026;
 * ADR-056 amendment). A panel's ONE commit — Apply Crop, Levels' Reset/Apply,
 * Canvas Size, Perspective, a Batch run — may say `foot`. In the Tools
 * settings body that row then takes the body's spare height above itself
 * (margin-top: auto, styles.css "Commit at the foot"), so in a tall window it
 * sits on the card's lower edge, apart from the settings; in a short one
 * there is nothing spare and it is exactly the inline bar above, reached by
 * scrolling. Normal flow, the same element, one scroll region: no overlay,
 * no sticky, no second copy, nothing remounted when the window changes.
 * Outside the Tools body (a dialog, the playground) `foot` does nothing.
 * One per panel, and only a commit: a contextual action (Scan, the
 * eyedropper, Select's Refine inside its section) stays where it is.
 *
 * ICONS ARE OPT-IN (`icon`). Crop carried a `<Crop/>`, Color Picker a `<Pipette/>` and Remove
 * Object an `<Eraser/>`; the other three carried none. The label is doing the
 * work in every one of them ("Apply Crop" does not need a picture of a crop),
 * and one icon among six is how the drift this file exists to end got started.
 * The default is still none. The one place that opts in is the Download
 * dialog (Chris, 09-30-2026: "add icons in front of this"), where three
 * different verbs — save a file, make a link, copy to the clipboard — sit in a
 * row and the glyph is how you tell them apart at a glance. Pass `icon`; do
 * not hand-place an svg in `children`, so every glyph gets the same size and
 * the same aria-hidden.
 */

/** Two-up layouts push the pair APART (Chris, 2026-09-16): the secondary hugs
 *  the left edge, the primary hugs the right, and each is only as wide as its
 *  own label. NOT two `flex-1` halves — Canvas Size's primary label is dynamic
 *  ("Resize canvas → 1920×1080") and under `flex-1` it wrapped to three lines
 *  and dragged its sibling to the same height (measured: 54px → 70px for BOTH
 *  buttons the moment the target dimensions changed). */
type PanelActionBarLayout = "full" | "split" | "halves" | "thirds";

/** The id of the bar's reason line, while one renders. A `PanelAction` that
 *  is disabled picks it up as `aria-describedby`, so the sentence under the
 *  bar is also what a screen reader hears on the dead button. */
const ReasonIdContext = React.createContext<string | undefined>(undefined);

interface PanelActionBarProps {
  /** `full` (default) — one action, full width. `split` — two actions pushed
   *  to opposite edges, secondary first in source order. `halves` — two
   *  actions side by side, 50% each; only for SHORT fixed labels, since a
   *  label wider than its half wraps. `thirds` —
   *  three equal tracks (the Download dialog's Download / Share / Clipboard);
   *  labels there may wrap, so keep them to two words. */
  layout?: PanelActionBarLayout;
  /** Why the action(s) cannot run right now — "Drag a crop box on the
   *  canvas first." Visible text under the bar (a tooltip would not show on
   *  touch, and a disabled button gets no hover anyway). Pass it only while
   *  the action is disabled; a reason under a live button is noise. */
  reason?: React.ReactNode;
  /** The panel's commit: sits at the Tools card's foot when the body has
   *  spare height, inline when it has not. See the file header. */
  foot?: boolean;
  children: React.ReactNode;
  className?: string;
}

/** The attribute `styles.css` ("Commit at the foot") anchors. One place, so
 *  a caller never spells it. */
export const PANEL_FOOT_ATTR = "data-panel-foot";

/** Marks a commit row that is not a `PanelActionBar` (Perspective's
 *  Apply / Reset / Cancel tiles, Resize's Apply region) as the panel's foot. */
export function PanelFoot({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...{ [PANEL_FOOT_ATTR]: "" }} className={className} {...props}>
      {children}
    </div>
  );
}

export function PanelActionBar({
  layout = "full",
  reason,
  foot = false,
  children,
  className,
}: PanelActionBarProps) {
  const baseId = React.useId();
  const reasonId = reason ? `${baseId}-reason` : undefined;
  const footAttr = foot ? { [PANEL_FOOT_ATTR]: "" } : undefined;
  const bar = (
    <div
      {...(reason ? undefined : footAttr)}
      className={cn(
        layout === "full"
          ? // A one-column grid, not a flex row: a grid item stretches to the
            // track by default, so the single action is full-width without the
            // action itself having to carry `w-full` (which would then have to
            // be un-set for the split layout). A label wider than the panel
            // wraps: French and Spanish run longer than the English.
            "grid [&>*]:min-w-0 [&>*]:whitespace-normal"
          : layout === "halves"
            ? // Two equal tracks; each action stretches to fill its own half.
              // Canvas Size (Chris, 09-24-2026: "50% and 50% width").
              "grid grid-cols-2 gap-2 [&>*]:min-w-0 [&>*]:whitespace-normal"
            : layout === "thirds"
              ? // Three equal tracks — the Download dialog's Download / Share
                // link / Clipboard. Unlike halves, a label may wrap onto a
                // second line on a narrow phone rather than overflow.
                "grid grid-cols-3 gap-2 [&>*]:min-w-0 [&>*]:whitespace-normal"
            : [
              // `justify-between` is the two-on-one-line case. `flex-wrap` plus
              // the last child's `ml-auto` is the OVERFLOW case: a pair too wide
              // for a 226px sidebar column drops the primary onto its own row
              // and the auto margin keeps it hugging the right edge, so the
              // layout degrades to "secondary left, primary right, stacked"
              // instead of overflowing the panel. `justify-between` alone would
              // left-align the wrapped button, which reads as a bug.
              "flex flex-wrap items-center justify-between gap-2",
              "[&>*:last-child]:ml-auto",
            ],
        className,
      )}
    >
      {children}
    </div>
  );
  if (!reason) return bar;
  return (
    <ReasonIdContext.Provider value={reasonId}>
      <div {...footAttr} className="space-y-2">
        {bar}
        <ReasonNote id={reasonId}>{reason}</ReasonNote>
      </div>
    </ReasonIdContext.Provider>
  );
}

/* Destructive is a real variant now, not six classes copy-pasted at the call
   site (CanvasResize had them inline). Tint, not a solid fill: this is a
   panel control you can reach by accident, not a dialog's final "yes, delete
   it" — lib/styles.ts CONFIRM_DESTRUCTIVE stays the solid one for that. The
   label is `text-destructive-strong`, a token minted for this: plain
   `--destructive` on the tint measures under the 4.5:1 WCAG 1.4.3 asks of
   button text (the same shortfall lib/styles.ts documents for the dialog
   button it replaced). */
const DESTRUCTIVE =
  "border-destructive/40 bg-destructive/15 text-destructive-strong " +
  "hover:border-destructive hover:bg-destructive/25 hover:brightness-100";

/* Pressed — an action that STAYS ON. Two callers, same look: the eyedropper
   ("Activate Eyedropper" ↔ "Click image to pick") and any on/off action that
   wants the large-button weight. Lifted verbatim from the eyedropper's old
   inline string so the lit treatment is unchanged; what is new is the
   `aria-pressed` that goes with it, which it never had. */
const PRESSED =
  "bg-theme-primary text-theme-primary-foreground border-theme-primary " +
  "ring-2 ring-theme-primary/40 hover:brightness-100";

export interface PanelActionProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** `destructive` is the red tint — Remove canvas. */
  tone?: "default" | "destructive";
  /** Lit, and `aria-pressed`. For an action that stays on. Omit it entirely
   *  for a plain action: `aria-pressed="false"` on a button that does not
   *  toggle tells a screen reader the wrong thing. */
  pressed?: boolean;
  /** The TWO-STATE variant: the label shown while `pressed` is true, with
   *  `children` the label while it is off — the eyedropper's "Activate
   *  Eyedropper" ↔ "Click image to pick". One button whose label and lit
   *  treatment carry the state, so a caller does not hand-roll the ternary
   *  (or a second button) to say "this is on now". Ignored unless `pressed`
   *  is passed. */
  pressedLabel?: React.ReactNode;
  /** A lucide glyph in front of the label. Decorative: the label is the name. */
  icon?: LucideIcon;
}

export const PanelAction = React.forwardRef<
  HTMLButtonElement,
  PanelActionProps
>(({ className, tone = "default", pressed, pressedLabel, icon: Icon, children, ...props }, ref) => {
  const reasonId = React.useContext(ReasonIdContext);
  return (
  <Button
    ref={ref}
    size="large"
    type="button"
    aria-pressed={pressed}
    aria-describedby={props.disabled ? reasonId : undefined}
    className={cn(
      // `whitespace-nowrap` + `shrink-0` is what makes the split layout wrap
      // the BUTTON rather than the button's text: without it both actions
      // shrink to min-content and the labels break mid-phrase, which is the
      // three-line "Resize canvas → 1920×1080" this replaces.
      "whitespace-nowrap shrink-0",
      tone === "destructive" && DESTRUCTIVE,
      pressed && PRESSED,
      className,
    )}
    {...props}
  >
    {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
    {pressed && pressedLabel !== undefined ? pressedLabel : children}
  </Button>
  );
});
PanelAction.displayName = "PanelAction";
