// Flags for the Language row: drawings, never emoji (Windows shows a flag
// emoji as two letters). Decoration only; the language's name is beside it.
import { forwardRef, type ReactNode } from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";

/** A 3:2 flag on lucide's square grid, so it lines up with the other icons. */
function flag(name: string, art: ReactNode): LucideIcon {
  const Flag = forwardRef<SVGSVGElement, LucideProps>(({ className }, ref) => (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("lucide", className)}
    >
      <svg x="0" y="4" width="24" height="16" viewBox="0 0 60 40" preserveAspectRatio="none">
        {art}
      </svg>
    </svg>
  ));
  Flag.displayName = name;
  return Flag;
}

export const FlagUS = flag(
  "FlagUS",
  <>
    <path fill="#fff" d="M0 0h60v40H0z" />
    {/* Seven red stripes of thirteen. */}
    <path
      stroke="#b22234"
      strokeWidth={40 / 13}
      d={[0, 2, 4, 6, 8, 10, 12].map((i) => `M0 ${((i + 0.5) * 40) / 13}h60`).join("")}
    />
    <path fill="#3c3b6e" d={`M0 0h26v${(7 * 40) / 13}H0z`} />
    {/* At 14 px fifty stars are noise: a few dots read as the canton. */}
    <path stroke="#fff" strokeWidth={3} strokeLinecap="round" d="M5 5h.01M13 5h.01M21 5h.01M9 11h.01M17 11h.01M5 17h.01M13 17h.01M21 17h.01" />
  </>,
);

export const FlagUK = flag(
  "FlagUK",
  <>
    <path fill="#012169" d="M0 0h60v40H0z" />
    <path stroke="#fff" strokeWidth={8} d="M0 0l60 40M60 0L0 40" />
    <path stroke="#c8102e" strokeWidth={3} d="M0 0l60 40M60 0L0 40" />
    <path stroke="#fff" strokeWidth={13} d="M30 0v40M0 20h60" />
    <path stroke="#c8102e" strokeWidth={8} d="M30 0v40M0 20h60" />
  </>,
);

export const FlagFR = flag(
  "FlagFR",
  <>
    <path fill="#fff" d="M0 0h60v40H0z" />
    <path fill="#002654" d="M0 0h20v40H0z" />
    <path fill="#ce1126" d="M40 0h20v40H40z" />
  </>,
);

/** Spanish belongs to twenty countries, so no flag: the letters "ES". */
export const BadgeES = flag(
  "BadgeES",
  <>
    <rect width="60" height="40" rx="6" fill="currentColor" opacity="0.2" />
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth={5}
      d="M27 10H13v20h14M13 20h12M48 13c-2-3-14-4-14 2 0 7 14 3 14 10 0 6-13 6-15 2"
    />
  </>,
);
