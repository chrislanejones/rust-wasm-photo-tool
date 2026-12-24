// The "Beta" pill, shared so every beta feature says it the same way (Voice
// first, 12-07-2026).
//
// Colors: the theme's strong primary as the fill and the elevated surface as
// the ink. Measured from computed styles by beta-badge-contrast.spec.ts: the
// pill's text clears 4.5:1 (AA) in light and in dark, wherever it sits,
// because it carries its own fill.
//
// Names: inside a button the pill is decoration (`aria-hidden`), and the
// button is named with `betaName(label)`: "Voice (Beta)", once. Letting the
// pill's text join the name instead reads differently per browser (where the
// spaces fall around a flex child), and an aria-label plus a visible "Beta"
// would say it twice. Outside a button (a heading, a settings row) the pill is
// plain text and reads as "Beta".
import { t, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The accessible name of a control that wears the badge. */
export const betaName = (label: string): string => t("commands.ui.beta.name", { label });

interface BetaBadgeProps {
  /** Inside a control whose name already says "(Beta)": hide it from
   *  assistive tech so it isn't read twice. */
  decorative?: boolean;
  className?: string;
}

export function BetaBadge({ decorative = false, className }: BetaBadgeProps) {
  const t = useT();
  return (
    <span
      data-beta-badge=""
      aria-hidden={decorative ? "true" : undefined}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-1.5 font-sans text-2xs font-semibold leading-4",
        "bg-theme-primary-strong text-bg-elevated",
        className,
      )}
    >
      {t("commands.ui.beta")}
    </span>
  );
}

/** The pill on a square icon button's top-right corner, clear of the glyph. */
export const BETA_CORNER = "pointer-events-none absolute -right-2 -top-2 px-1 leading-3";
