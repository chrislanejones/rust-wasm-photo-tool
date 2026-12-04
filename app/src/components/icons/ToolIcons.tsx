// Custom tool icons — two hand-drawn sets for the tool rail.
//
// Covers the five tool-GROUP tiles (Enhance, Select, Create, Edit, Batch) and
// the five Enhance SUB-TOOLS (Resize, Adjustments, Levels, Presets, AI).
//
//   • Line*  — 2px outline, round caps: the same weight as the lucide icons
//              around it, so it can replace them one at a time.
//   • Duo*   — 1.75px outline plus a tinted second layer drawn in the same
//              ink (currentColor at low opacity). Still monochrome, so it
//              follows TILE_IDLE / TILE_SELECTED's text color like lucide does.
//
// Every icon is drawn on lucide's 24px grid and takes only `className`, which
// is all ToolButton / SubtoolRow pass to an icon. To try a set, swap the
// `icon:` fields in features/tools/toolGroups.ts for the matching entry of
// LINE_GROUP_ICONS / DUO_GROUP_ICONS (groups, in ./toolIconSets) and LINE_ENHANCE_ICONS /
// DUO_ENHANCE_ICONS (Enhance sub-tools).
import { cn } from "@/lib/utils";

type IconProps = { className?: string };

function ToolSvg({ className, strokeWidth, children }: IconProps & { strokeWidth: number; children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("lucide", className)}
    >
      {children}
    </svg>
  );
}

// ── Set A — Line ──────────────────────────────────────────────────────

/** Line · Enhance (tool group) */
export function LineEnhanceIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <path d="M12 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-6" />
      <path d="m3 16 5-5 5 5" />
      <path d="m14 14 2-2 5 5" />
      <path d="M18 2Q19.28 4.72 22 6Q19.28 7.28 18 10Q16.72 7.28 14 6Q16.72 4.72 18 2Z" />
    </ToolSvg>
  );
}

/** Line · Select (tool group) */
export function LineSelectIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M11 3h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 11v1" />
      <path d="M3 11v2" />
      <path d="M3 17v2a2 2 0 0 0 2 2h2" />
      <path d="M11 21h1" />
      <path d="M14 14 21.5 16.6 18.2 18.2 16.6 21.5Z" />
    </ToolSvg>
  );
}

/** Line · Create (tool group) */
export function LineCreateIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <path d="m11 13 8.8-8.8a1.7 1.7 0 0 1 2.4 2.4L13.4 15.4" />
      <path d="M10.6 13.4a2.8 2.8 0 0 0-4 0C5.2 14.8 5.8 18 3 19.6c3.2 1.2 6.6.6 8-.9a2.8 2.8 0 0 0-.4-5.3Z" />
      <path d="M3 6c1.2-1.6 2.4-1.6 3.6 0S9 7.6 10.2 6" />
    </ToolSvg>
  );
}

/** Line · Edit (tool group) */
export function LineEditIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <path d="M7 3v12a2 2 0 0 0 2 2h12" />
      <path d="M17 21V9a2 2 0 0 0-2-2H3" />
      <path d="M13.5 2.6a7 7 0 0 1 7.6 6.2" />
      <path d="m19 7.2 2.1 1.8 1.7-2.2" />
    </ToolSvg>
  );
}

/** Line · Batch (tool group) */
export function LineBatchIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M6 18V8a2 2 0 0 1 2-2h10" />
      <path d="M3 15V5a2 2 0 0 1 2-2h10" />
      <path d="m9 19 3.5-3.5L17 20" />
      <circle cx="17" cy="13" r="1.3" />
    </ToolSvg>
  );
}

/** Line · Resize (Enhance sub-tool) */
export function LineResizeIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <rect x="8" y="8" width="8" height="8" rx="1.5" />
      <path d="M3 3l4 4" />
      <path d="M7 3.5V7H3.5" />
      <path d="M21 21l-4-4" />
      <path d="M17 20.5V17h3.5" />
      <path d="M21 3h-3" />
      <path d="M21 3v3" />
      <path d="M3 21h3" />
      <path d="M3 21v-3" />
    </ToolSvg>
  );
}

/** Line · Adjustments (Enhance sub-tool) */
export function LineAdjustmentsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <path d="M3 6h8" /><path d="M15 6h6" /><circle cx="13" cy="6" r="2" />
      <path d="M3 12h3" /><path d="M10 12h11" /><circle cx="8" cy="12" r="2" />
      <path d="M3 18h11" /><path d="M18 18h3" /><circle cx="16" cy="18" r="2" />
    </ToolSvg>
  );
}

/** Line · Levels (Enhance sub-tool) */
export function LineLevelsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <path d="M3 15h18" />
      <path d="M3 15c1.5 0 2.2-5 4-5s2 3 3.5 3 2.5-9 4.5-9 2.5 11 6 11" />
      <path d="M4.5 21 6 18.5 7.5 21Z" />
      <path d="M10.5 21 12 18.5 13.5 21Z" />
      <path d="M16.5 21 18 18.5 19.5 21Z" />
    </ToolSvg>
  );
}

/** Line · Presets (Enhance sub-tool) */
export function LinePresetsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <circle cx="12" cy="8.5" r="5" />
      <circle cx="8.5" cy="14.5" r="5" />
      <circle cx="15.5" cy="14.5" r="5" />
    </ToolSvg>
  );
}

/** Line · AI (Enhance sub-tool) */
export function LineAiIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={2}>
      <rect x="5" y="5" width="14" height="14" rx="3" />
      <path d="M9 2v3" /><path d="M15 2v3" /><path d="M9 19v3" /><path d="M15 19v3" />
      <path d="M2 9h3" /><path d="M2 15h3" /><path d="M19 9h3" /><path d="M19 15h3" />
      <path d="M12 8.5Q13.120000000000001 10.879999999999999 15.5 12Q13.120000000000001 13.120000000000001 12 15.5Q10.879999999999999 13.120000000000001 8.5 12Q10.879999999999999 10.879999999999999 12 8.5Z" />
    </ToolSvg>
  );
}

// ── Set B — Duotone ───────────────────────────────────────────────────

/** Duotone · Enhance (tool group) */
export function DuoEnhanceIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <path fill="currentColor" fillOpacity="0.28" stroke="none" d="M3 18V6a3 3 0 0 1 3-3h12Z" />
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M3 21 21 3" />
      <path fill="currentColor" stroke="none" d="M16 11.4Q17.152 13.847999999999999 19.6 15Q17.152 16.152 16 18.6Q14.847999999999999 16.152 12.4 15Q14.847999999999999 13.847999999999999 16 11.4Z" />
      <path d="M7 7.5h3" /><path d="M8.5 6v3" />
    </ToolSvg>
  );
}

/** Duotone · Select (tool group) */
export function DuoSelectIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <ellipse fill="currentColor" fillOpacity="0.28" stroke="none" cx="13" cy="10" rx="8" ry="6" />
      <path d="M6.2 13.2A8 6 0 1 1 9 15.2" strokeDasharray="2.6 2.4" />
      <circle cx="7.3" cy="16.3" r="1.6" />
      <path d="M6.6 17.8c-.8 1.4-.6 2.6.6 3.7" />
    </ToolSvg>
  );
}

/** Duotone · Create (tool group) */
export function DuoCreateIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <circle fill="currentColor" fillOpacity="0.28" stroke="none" cx="8.5" cy="15.5" r="6" />
      <path d="M16.6 4.4a2.1 2.1 0 0 1 3 3L9.5 17.5 5 19l1.5-4.5Z" />
      <path d="m14.5 6.5 3 3" />
    </ToolSvg>
  );
}

/** Duotone · Edit (tool group) */
export function DuoEditIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <rect fill="currentColor" fillOpacity="0.28" stroke="none" x="7" y="7" width="10" height="10" />
      <path d="M7 3v12a2 2 0 0 0 2 2h12" />
      <path d="M17 21V9a2 2 0 0 0-2-2H3" />
    </ToolSvg>
  );
}

/** Duotone · Batch (tool group) */
export function DuoBatchIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <path d="M3 15V5a2 2 0 0 1 2-2h10" strokeOpacity="0.45" />
      <path d="M6 18V8a2 2 0 0 1 2-2h10" strokeOpacity="0.7" />
      <rect fill="currentColor" fillOpacity="0.28" stroke="none" x="9" y="9" width="12" height="12" rx="2" />
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="m9 19 3.5-3.5L17 20" />
      <circle fill="currentColor" stroke="none" cx="17" cy="13" r="1.4" />
    </ToolSvg>
  );
}

/** Duotone · Resize (Enhance sub-tool) */
export function DuoResizeIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <rect fill="currentColor" fillOpacity="0.28" stroke="none" x="3" y="3" width="18" height="18" rx="3" />
      <rect x="3" y="3" width="18" height="18" rx="3" strokeDasharray="3 3" strokeOpacity="0.6" />
      <rect x="3" y="11" width="10" height="10" rx="2" />
      <path d="M13 11 19 5" />
      <path d="M14.5 5H19v4.5" />
    </ToolSvg>
  );
}

/** Duotone · Adjustments (Enhance sub-tool) */
export function DuoAdjustmentsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <path fill="currentColor" stroke="none" d="M12 7a5 5 0 0 1 0 10Z" />
      <circle fill="currentColor" fillOpacity="0.28" stroke="none" cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 2v1.5" /><path d="M12 20.5V22" />
      <path d="M2 12h1.5" /><path d="M20.5 12H22" />
      <path d="m4.9 4.9 1.1 1.1" /><path d="m18 18 1.1 1.1" />
      <path d="m4.9 19.1 1.1-1.1" /><path d="m18 6 1.1-1.1" />
    </ToolSvg>
  );
}

/** Duotone · Levels (Enhance sub-tool) */
export function DuoLevelsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <path fill="currentColor" fillOpacity="0.28" stroke="none" d="M3 15c1.5 0 2.2-5 4-5s2 3 3.5 3 2.5-9 4.5-9 2.5 11 6 11Z" />
      <path d="M3 15c1.5 0 2.2-5 4-5s2 3 3.5 3 2.5-9 4.5-9 2.5 11 6 11" />
      <path d="M3 15h18" />
      <path fill="currentColor" stroke="none" d="M4.5 21 6 18.5 7.5 21Z" />
      <path d="M4.5 21 6 18.5 7.5 21Z" />
      <path fill="currentColor" fillOpacity="0.28" stroke="none" d="M10.5 21 12 18.5 13.5 21Z" />
      <path d="M10.5 21 12 18.5 13.5 21Z" />
      <path d="M16.5 21 18 18.5 19.5 21Z" />
    </ToolSvg>
  );
}

/** Duotone · Presets (Enhance sub-tool) */
export function DuoPresetsIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <rect fill="currentColor" fillOpacity="0.12" stroke="none" x="3" y="3" width="8" height="8" rx="2" />
      <rect fill="currentColor" fillOpacity="0.35" stroke="none" x="13" y="3" width="8" height="8" rx="2" />
      <rect fill="currentColor" fillOpacity="0.6" stroke="none" x="3" y="13" width="8" height="8" rx="2" />
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
      <path fill="currentColor" stroke="none" d="M17 14.6Q17.768 16.232 19.4 17Q17.768 17.768 17 19.4Q16.232 17.768 14.6 17Q16.232 16.232 17 14.6Z" />
    </ToolSvg>
  );
}

/** Duotone · AI (Enhance sub-tool) */
export function DuoAiIcon({ className }: IconProps) {
  return (
    <ToolSvg className={className} strokeWidth={1.75}>
      <path fill="currentColor" fillOpacity="0.28" stroke="none" d="M10 5.5Q12.4 10.6 17.5 13Q12.4 15.4 10 20.5Q7.6 15.4 2.5 13Q7.6 10.6 10 5.5Z" />
      <path d="M10 5.5Q12.4 10.6 17.5 13Q12.4 15.4 10 20.5Q7.6 15.4 2.5 13Q7.6 10.6 10 5.5Z" />
      <path fill="currentColor" stroke="none" d="M18.5 2.5Q19.46 4.54 21.5 5.5Q19.46 6.46 18.5 8.5Q17.54 6.46 15.5 5.5Q17.54 4.54 18.5 2.5Z" />
      <circle fill="currentColor" stroke="none" cx="19" cy="17.5" r="1.3" />
    </ToolSvg>
  );
}
