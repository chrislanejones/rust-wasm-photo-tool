import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import { HOVER_RING } from "@/lib/styles";
import { KeyRound } from "lucide-react";
import { usePartDensity, type PanelDensity } from "@/components/ui/panel-density";

export interface ToolButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  asChild?: boolean;
  /** Icon-on-top, text-below tile layout with a larger icon (vs the default
   *  icon-left row). Used by the Shapes picker + the Download action tiles. */
  stacked?: boolean;
  /** Key in the top-left corner — "this one is Pro". On an icon-left ROW
   *  (not `stacked`) the corner is the icon's, so the key sits at the row's
   *  END instead, vertically centered (Enhance › AI, 12-09-2026). The badge was hand-rolled
   *  in NewActions first (an absolutely-positioned span beside `ActionTile`
   *  inside a `relative` wrapper); it lives here now so `ActionTile` AND
   *  `ToolButtonGroup` both get it from one definition.
   *
   *  Ignored when `asChild` is set: Slot accepts exactly one child, and the
   *  badge would be a second. Nothing passes both today. */
  pro?: boolean;
  /** `stacked` only: the compact tile — 8px vertical padding and a 20px icon
   *  instead of 12px and 24px. Same label size, same target width. For a
   *  grid of many tiles in a compact panel (Enhance › Presets' twelve).
   *  Inside an adaptive Tools panel (UI Refinement Day 6) a stacked tile
   *  takes the panel's measured density instead: compact in a short window,
   *  regular, then comfortable (16px padding) as the body grows; a tile that
   *  is not `compact` never drops below regular. */
  compact?: boolean;
}

const base =
  // transition (not just -colors) so the shared HOVER_RING fades. Applies to
  // every variant (toggle group, stacked tiles, action tiles).
  //
  // No focus-visible ring of its own (removed 2026-07-28). It used to carry
  // `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-ring`,
  // which lost twice over: `--ring` IS the warm accent, so focus looked like the
  // active state (`border-theme-primary` below) — and a `ring-*` focus ring
  // writes the SAME box-shadow as the shared HOVER_RING, so on a hovered button
  // the two silently replaced each other. Dropping it lets the global
  // `:focus-visible` rule (styles.css) apply: neutral dashed ink on `outline`,
  // a channel nothing else here uses. Focus is now identical across the app.
  `inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-2xs font-semibold transition ${HOVER_RING} disabled:opacity-40 disabled:pointer-events-none disabled:hover:ring-0 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:shrink-0`;

// Stacked tile: icon on top, label below, larger icon, a bit more vertical pad.
const stackedCls = "flex-col gap-1.5 py-3 [&_svg]:h-6 [&_svg]:w-6";
const stackedCompactCls = "flex-col gap-1 py-2 [&_svg]:h-5 [&_svg]:w-5";
// Comfortable (a tall Tools panel): the regular icon with more air round it.
const stackedComfortableCls = "flex-col gap-1.5 py-4 [&_svg]:h-6 [&_svg]:w-6";
const STACKED: Record<PanelDensity, string> = {
  compact: stackedCompactCls,
  regular: stackedCls,
  comfortable: stackedComfortableCls,
};

const inactive =
  "border-border bg-theme-muted/20 text-theme-muted-foreground hover:text-theme-foreground hover:bg-theme-muted/30";

// The FILL stays --primary at 20%; the label and border come from
// --primary-strong, which is a darker amber in light theme and identical to
// --primary in dark. Light went from 2.24:1 text / 2.67:1 border (both failing
// AA on every selected tile) to 5.02:1 and 6.00:1; dark is byte-identical to
// before. The reasoning and the rejected alternative live on the token in
// styles.css.
const activeCls =
  "border-theme-primary-strong bg-theme-primary/20 text-theme-primary-strong";

export const ToolButton = React.forwardRef<HTMLButtonElement, ToolButtonProps>(
  (
    {
      className,
      active = false,
      asChild = false,
      stacked = false,
      compact = false,
      pro = false,
      type,
      children,
      ...props
    },
    ref,
  ) => {
    const t = useT();
    const Comp = asChild ? Slot : "button";
    const showBadge = pro && !asChild;
    const tile = usePartDensity(compact);
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : (type ?? "button")}
        data-tile-density={stacked ? tile : undefined}
        className={cn(
          base,
          stacked && STACKED[tile],
          showBadge && "relative",
          showBadge && !stacked && "pr-8",
          active ? activeCls : inactive,
          className,
        )}
        {...props}
      >
        {showBadge && (
          <>
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute text-theme-primary",
                stacked ? "left-1.5 top-1.5" : "right-3 top-1/2 -translate-y-1/2",
              )}
            >
              {/* Size is INLINE, not a class, and that is load-bearing. `base`
                  carries `[&_svg]:h-3.5` and `stackedCls` raises it to
                  `[&_svg]:h-6` — both descendant selectors, so they outrank a
                  plain `h-3` on this icon and would blow the key up to tile-icon
                  size. An inline style outranks every class and needs no guess
                  about utility sort order. This is also why the original badge
                  sat OUTSIDE the button. */}
              <KeyRound style={{ height: 12, width: 12 }} />
            </span>
            <span className="sr-only">{t("commands.ui.pro")}</span>
          </>
        )}
        {children}
      </Comp>
    );
  },
);
ToolButton.displayName = "ToolButton";
