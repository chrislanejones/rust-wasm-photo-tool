// Custom tool icons, hand-drawn for the tool rail.
//
// Covers the five tool-GROUP tiles (Enhance, Select, Create, Edit, Batch) and
// the five Enhance SUB-TOOLS (Resize, Adjustments, Levels, Presets, AI).
//
// Drawn on lucide's 24px grid with its stroke settings, so each one can sit
// beside the lucide icons unchanged, and takes only `className`, which is all
// ToolButton / SubtoolRow pass to an icon. To use them, swap the `icon:`
// fields in features/tools/toolGroups.ts for the matching entry of
// GROUP_ICONS / ENHANCE_ICONS in ./toolIconSets.
import { cn } from "@/lib/utils";

type IconProps = { className?: string };

function ToolSvg({ className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("lucide", className)}
    >
      {children}
    </svg>
  );
}

// ── Tool groups ──────────────────────────────────────────────────────────────

/** Enhance: one large sparkle, a small one and a plus. */
export function GroupEnhanceIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <path d="M10 5.5Q12.4 10.6 17.5 13Q12.4 15.4 10 20.5Q7.6 15.4 2.5 13Q7.6 10.6 10 5.5Z" />
      <path d="M18.5 2.5Q19.46 4.54 21.5 5.5Q19.46 6.46 18.5 8.5Q17.54 6.46 15.5 5.5Q17.54 4.54 18.5 2.5Z" />
      <path d="M19 16.5v3" />
      <path d="M17.5 18h3" />
    </ToolSvg>
  );
}

/** Select: a dashed marquee with a pointer over its open corner. */
export function GroupSelectIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M11 3h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M3 11v2" />
      <path d="M3 17v2a2 2 0 0 0 2 2h2" />
      <path d="M12 12 22 15.5 17.7 17.7 15.5 22Z" />
    </ToolSvg>
  );
}

/** Create: a brush laying down a stroke beneath it. */
export function GroupCreateIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <path d="m12 10.5 7.3-7.3a1.7 1.7 0 0 1 2.4 2.4L14.4 12.9" />
      <path d="M11.6 10.9a2.8 2.8 0 0 0-4 0C6.2 12.3 6.8 15 4 16.6c3.2 1.2 6.6.6 8-.9a2.8 2.8 0 0 0-.4-4.8Z" />
      <path d="M3 21c5-2.5 9 1 18-1.5" />
    </ToolSvg>
  );
}

/** Edit: a skewed transform box with a handle on each corner. */
export function GroupEditIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <rect x="5.5" y="3" width="4" height="4" rx="1" />
      <rect x="18" y="3" width="4" height="4" rx="1" />
      <rect x="2" y="17" width="4" height="4" rx="1" />
      <rect x="14.5" y="17" width="4" height="4" rx="1" />
      <path d="M9.5 5H18" />
      <path d="M6 19h8.5" />
      <path d="m6.9 7-2.3 10" />
      <path d="m19.4 7-2.3 10" />
    </ToolSvg>
  );
}

/** Batch: three photos tossed in a loose pile. */
export function GroupBatchIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <g transform="rotate(7 14 15)">
        <rect x="8.5" y="9.5" width="11.5" height="11.5" rx="2" />
        <path d="m8.5 18.5 3-3 3.8 3.8" />
        <circle cx="16" cy="13.3" r="1.2" />
      </g>
      <g transform="rotate(-16 7 9)">
        <path d="M2.5 14.5V5.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2" />
        <path d="M2.5 14.5a2 2 0 0 0 2 2H5" />
      </g>
      <g transform="rotate(24 18 6)">
        <path d="M14.5 5.5V4.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2V10" />
      </g>
    </ToolSvg>
  );
}

// ── Enhance sub-tools ────────────────────────────────────────────────────────

/** Resize: a frame shrinking into a smaller one (Resize & Compress). */
export function EnhanceResizeIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <rect x="3" y="11" width="10" height="10" rx="2" />
      <path d="M3 7V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-1" />
      <path d="M18.5 5.5 14 10" />
      <path d="M14 6v4h4" />
    </ToolSvg>
  );
}

/** Adjustments: a rotary control knob: pointer line, scale dots around it. */
export function EnhanceAdjustmentsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <circle cx="12" cy="12.5" r="5.5" />
      <path d="M13.06 11.44 15.89 8.61" />
      <path d="M5.28 19.22h.01" />
      <path d="M2.5 12.5h.01" />
      <path d="M5.28 5.78h.01" />
      <path d="M12 3h.01" />
      <path d="M18.72 5.78h.01" />
      <path d="M21.5 12.5h.01" />
      <path d="M18.72 19.22h.01" />
    </ToolSvg>
  );
}

/** Levels: a histogram curve on its baseline. */
export function EnhanceLevelsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <path d="M2.5 20h19" />
      <path d="M3.5 20c1.8 0 2.3-7 4.2-7s2.1 4 3.6 4S13.3 4 15.3 4s2.2 16 5.2 16" />
    </ToolSvg>
  );
}

/** Presets: three overlapping color filters. */
export function EnhancePresetsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <circle cx="12" cy="8.5" r="5" />
      <circle cx="8.5" cy="14.5" r="5" />
      <circle cx="15.5" cy="14.5" r="5" />
    </ToolSvg>
  );
}

/** AI: a chip with a sparkle at its core. */
export function EnhanceAiIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className}>
      <rect x="5" y="5" width="14" height="14" rx="3" />
      <path d="M9 2v3" />
      <path d="M15 2v3" />
      <path d="M9 19v3" />
      <path d="M15 19v3" />
      <path d="M2 9h3" />
      <path d="M2 15h3" />
      <path d="M19 9h3" />
      <path d="M19 15h3" />
      <path d="M12 8.5Q13.120000000000001 10.879999999999999 15.5 12Q13.120000000000001 13.120000000000001 12 15.5Q10.879999999999999 13.120000000000001 8.5 12Q10.879999999999999 10.879999999999999 12 8.5Z" />
    </ToolSvg>
  );
}
