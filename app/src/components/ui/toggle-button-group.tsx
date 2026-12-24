import { Fragment } from "react";
import { useRadioGroup } from "@/components/ui/use-radio-group";
import { motion } from "framer-motion";
import { hoverPop } from "@/lib/animations";
import type { LucideIcon } from "lucide-react";
import { HintTooltip, type ButtonHint } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { BETA_CORNER, BetaBadge, betaName } from "@/components/ui/beta-badge";
import { HOVER_RING, BUTTON_PILL } from "@/lib/styles";

/** Down/up handlers for a button that also does something while held (the
 *  top bar's Voice: hold to talk). */
export type PressHandlers = Pick<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onPointerDown" | "onPointerUp" | "onPointerCancel" | "onLostPointerCapture" | "onKeyDown" | "onKeyUp"
>;

/** One independently-toggleable button in a {@link ToggleButtonGroup}. */
export interface ToggleGroupItem {
  /** Stable React key. */
  key: string;
  icon: LucideIcon;
  label: string;
  /** A count shown as a small badge after the label — Batch's "Main 4 /
   *  Exceptions 0". A badge rather than " · 4" in the label: the spaced dot
   *  cost three characters of a tight row and floated between the word and
   *  its number. The accessible name still reads "Main · 4" (a visually
   *  hidden " · "), so the name a screen reader or a spec sees is unchanged. */
  count?: number;
  /** A beta feature (Voice): the shared Beta pill after the label, or on the
   *  corner when the group is icon-only, and the name "<label> (Beta)". */
  beta?: boolean;
  /** Whether this button is currently on. In the default TOGGLE mode any
   *  number may be on and each announces `aria-pressed`; in `mode="select"`
   *  this is the one checked radio. */
  active: boolean;
  /** The click. Gets the event, so a button with `press` handlers can tell a
   *  pointer click (already handled on down/up) from Enter (`detail` 0). */
  onToggle: (e?: { detail: number }) => void;
  /** Optional down/up handlers, spread on the button. */
  press?: PressHandlers;
  /** Grays the button out and drops it from the tab order. Added for the top
   *  bar's Export, which was an ACTION sitting in a group of toggles and
   *  needed a way to say "not yet" when there was no image to export. Export
   *  left for the right cluster's icon pair on 2026-09-11, so no caller passes
   *  this today — it stays because "this toggle is unavailable right now" is a
   *  state any of these groups can land in, and re-deriving it costs more than
   *  the six lines. */
  disabled?: boolean;
  /** Can't be used here, but still explains why: muted and `aria-disabled`,
   *  yet focusable, hoverable and clickable, so its tooltip and its click can
   *  say why. `disabled` would swallow both. The top bar's Voice in a browser
   *  without speech recognition. */
  unavailable?: boolean;
  /** Optional rich hover tooltip (e.g. label + keyboard shortcut). When
   *  omitted the label is used as a plain `title`. */
  tooltip?: ButtonHint;
  /** Exempt from compare mode's "click elsewhere" exit (features/canvas/
   *  comparePick). The top bar's Gallery toggle, like the compact bar's
   *  Gallery tab: opening or closing the gallery isn't leaving compare. */
  compareKeep?: boolean;
}

interface ToggleButtonGroupProps {
  items: ToggleGroupItem[];
  /** Icon-only buttons (labels hidden) for tight layouts. */
  compact?: boolean;
  /** No container pill: `display: contents`, so the buttons become direct
   *  children of the parent row. See the compact top bar. */
  bare?: boolean;
  /** Label-only buttons (icons hidden) so longer labels have room. */
  noIcons?: boolean;
  /** Stretch buttons to share the row width evenly. */
  fill?: boolean;
  /** Give every button the SAME width — the width of the widest label —
   *  instead of letting each shrink to its own text. Use when the labels are
   *  uneven enough that the short ones read as mistakes ("Tools" beside
   *  "Gallery"). Distinct from `fill`, which is about consuming leftover row
   *  space: `fill` in a shrink-to-fit row leaves the widest button at its own
   *  content width and only pads the rest, so it does NOT equalize. */
  equalWidth?: boolean;
  /** Extra classes on the group container. */
  className?: string;
  /** TOGGLE (default): independent on/off buttons, each with `aria-pressed`
   *  — the top bar's Tools / Gallery / Review, the Review panel's sections.
   *  SELECT: exactly one of these is on — every labeled pair in Settings. A
   *  named radio group with one Tab stop and arrow keys; it looks identical.
   *
   *  Declared rather than inferred, unlike `tool-button-group`'s mode: every
   *  item here carries `active` either way, and "one is on right now" does
   *  not prove "only one can be". docs/06.1-UI-Consistency.md §7.
   *
   *  ⚠️ REQUIRED, and it used to default to `"toggle"`. Counted before
   *  changing it: of 16 call sites, **14 pass `"select"`** and 2 rely on the
   *  default — so the default was the wrong answer seven times out of eight,
   *  and getting it wrong is silent, because the two modes render identically.
   *  Defaulting to `"select"` instead would only move the trap, and move it
   *  somewhere worse: a SELECT group has ONE tab stop, so a mis-defaulted
   *  cluster of independent toggles loses every button but one to the
   *  keyboard. There is no safe default for a question only the caller can
   *  answer, so the caller answers it and tsc asks. */
  mode: "toggle" | "select";
  /** The group's accessible name. Required in practice for `mode="select"`
   *  (a radio group must have one); prefer `aria-labelledby` pointing at the
   *  heading that is already on screen. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** A sentence that explains the group, e.g. why some options are off. */
  "aria-describedby"?: string;
}

/* NO `variant` PROP, and there was one for an afternoon on 2026-08-20 — a
   `bar` variant that gave the top bar's copy 36px buttons and a tighter
   container radius. It is gone because it ended up describing a difference
   that no longer exists: this component IS the reference now. The top bar's
   and master bar's Undo/Redo, Zoom and cog/user groups were all resized and
   re-radiused to match THESE buttons (`IconButton` is 30px with an 18px glyph
   for that reason) and to match this container (`p-1 rounded-lg
   bg-bg-tertiary`, copied literally). One box, one radius, fifteen call sites.

   So: if a bar ever needs to look different from a panel again, prove the
   difference is real before adding the prop back. Last time it was the bar
   that was wrong, not the panel. */

/**
 * A pill-style group of labeled buttons, in one of two modes (see `mode`).
 * TOGGLE: the Tools / Gallery / Review cluster in the top bar and the History
 * / Reselect / Layers cluster in the Review panel, where each button toggles
 * on/off independently. SELECT: the labeled pairs across Settings — Sync on /
 * Sync off, the three theme choices — where exactly one is on.
 */
export function ToggleButtonGroup({
  items,
  compact = false,
  noIcons = false,
  fill = false,
  equalWidth = false,
  bare = false,
  className,
  mode,
  ...aria
}: ToggleButtonGroupProps) {
  const isSelect = mode === "select";
  const radio = useRadioGroup({
    ids: items.map((it) => it.key),
    selected: items.find((it) => it.active)?.key,
    isDisabled: (i) => !!items[i].disabled,
    onSelect: (key) => items.find((it) => it.key === key)?.onToggle(),
  });
  // `bare` is `display: contents`, which is no box to hang a role on reliably,
  // so a bare group names nothing. Only the compact top bar is bare, and it is
  // a TOGGLE group whose buttons carry their own names.
  const named = !bare && (aria["aria-label"] || aria["aria-labelledby"]);
  const groupSemantics = isSelect
    ? { ...radio.groupProps, ...aria }
    : named
      ? { role: "group" as const, ...aria }
      : {};
  return (
    // `equalWidth` swaps flex for a single-row grid whose columns are all
    // `1fr`. In a shrink-to-fit container every fr column resolves to the
    // largest item's max-content, so the buttons come out identical and the
    // group is still only as wide as it needs to be — no magic min-width to
    // re-tune when a label changes.
    <div
      className={cn(
        // `bare` drops the pill entirely: `contents` makes each button a
        // direct child of whatever flex row the group sits in, so a
        // `justify-between` parent spaces the buttons themselves. The compact
        // top bar wants exactly that — no groups, just spread buttons.
        bare
          ? "contents"
          : [
              BUTTON_PILL,
              equalWidth ? "grid grid-flow-col auto-cols-fr" : "flex",
            ],
        className,
      )}
      {...groupSemantics}
    >
      {items.map(({ key, icon: Icon, label, count, beta, active, onToggle, press, tooltip, disabled, unavailable, compareKeep }, i) => {
        const button = (
          <motion.button
            whileHover="hover"
            onClick={onToggle}
            {...press}
            disabled={disabled}
            aria-disabled={unavailable ? "true" : undefined}
            data-compare-keep={compareKeep ? "" : undefined}
            // SELECT: a radio in a roving group. TOGGLE: a toggle button.
            {...(isSelect ? radio.itemProps(i) : { "aria-pressed": active })}
            title={tooltip ? undefined : count === undefined ? label : `${label} · ${count}`}
            // #64: an `aria-label` REPLACES the accessible name, so it goes on
            // icon-only buttons and nowhere else. This component is both:
            // `compact` hides the <span>{label}</span> below, and only then is
            // there no visible name to read. Labeled, the visible text IS the
            // name — and today every caller happens to pass a tooltip equal to
            // its label, so the old unconditional form was correct by luck. The
            // first descriptive tooltip anyone writes would have silently
            // renamed the button out from under its own visible text.
            // The LABEL, not the tooltip's text, as IconButton does: a tooltip
            // may describe the current state (Voice: "Listening… click to
            // stop"), and a name that changed with it would not be a name.
            // A beta item is named "<label> (Beta)" in both forms: its pill
            // is decoration, so the name says it once (beta-badge.tsx).
            aria-label={beta ? betaName(label) : compact ? label : undefined}
            className={cn(
              "flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold font-mono",
              beta && compact && "relative",
              "transition-all duration-200 ease-out",
              // `px-3 py-1.5` around an 18px glyph is a 30px box, and that box
              // is now the reference the bars are built from — IconButton was
              // matched to it, not the reverse. Changing this padding resizes
              // Undo, Redo, both Zooms, the cog and the user icon with it.
              // Same warm-accent hover ring as the tool rail and the top bar's
              // icon buttons — one hover vocabulary across every button group.
              HOVER_RING,
              fill && "flex-1",
              // A counted pair fills the panel: the padding gives way before the
              // count runs out of the pill ("Excepciones 0").
              fill && count !== undefined && "gap-1.5 px-1",
              // Active = raised elevated pill. In dark, --accent-ui and
              // --bg-elevated are both #2b2b2b (unchanged); in light, bg-elevated
              // is #fff so the active toggle separates from the #e9e3d8 container
              // (bg-accent/--accent-ui #ece6db was too close to read as active).
              active
                ? "bg-bg-elevated text-text-primary shadow-md"
                : "text-text-muted hover:text-text-primary hover:bg-bg-elevated",
              // No pill behind a bare button, so it carries the idle fill
              // itself — same rule as IconButton's `standalone`.
              bare && !active && "bg-bg-tertiary",
              // Bare (the compact top bar) is icon-only, so it is the same
              // 30px square as every other control in that row, not 42 x 30.
              // The 12 px a side it gives back is what lets the voice mic fit
              // at 1001 px with both panels open (topbar-sides.spec.ts).
              bare && "px-1.5",
              // Disabled wins over the hover styles above — without this the
              // ring and color shift still fire on a button that does nothing.
              disabled && "pointer-events-none opacity-40",
              // Muted without dropping pointer events (see `unavailable`).
              unavailable && "!text-text-muted cursor-not-allowed",
            )}
          >
            {/* ONE glyph size, labeled or not: 18px, matching the top bar's
                IconButton. The top bar's Tools/Gallery/Review and the
                Review panel's History/Layers/Reselect/Histogram are the same
                component, and they now read at the same weight whether or not
                the label is showing. (14px here made the labeled ones look
                like a different, smaller control than their icon-only twins.) */}
            {!noIcons && (
              <motion.span
                variants={hoverPop}
                className="flex h-[18px] w-[18px] items-center justify-center"
              >
                <Icon className="h-full w-full" />
              </motion.span>
            )}
            {!compact && <span>{label}</span>}
            {beta && <BetaBadge decorative className={compact ? BETA_CORNER : "-mr-1"} />}
            {!compact && count !== undefined && (
              <>
                <span className="sr-only"> · </span>
                <span
                  className={cn(
                    "-mr-1 min-w-[1.25rem] shrink-0 rounded-full px-1.5 text-center text-2xs leading-4 tabular-nums",
                    active ? "bg-bg-tertiary text-text-primary" : "bg-bg-elevated/60 text-text-muted",
                  )}
                >
                  {count}
                </span>
              </>
            )}
          </motion.button>
        );

        // Fragment (no DOM node) keeps the button a direct flex child so
        // `fill` / flex-1 still divides the row evenly.
        if (!tooltip) return <Fragment key={key}>{button}</Fragment>;
        return (
          <HintTooltip key={key} label={tooltip.label ?? (beta ? betaName(label) : label)} shortcut={tooltip.shortcut}>
            {button}
          </HintTooltip>
        );
      })}
    </div>
  );
}
