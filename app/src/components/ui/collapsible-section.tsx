// A collapsed section at the end of a tool panel, named for what is inside it
// ("Placement"), never a generic "Advanced". Chris, 10-05-2026: the word told
// nobody what they would find, so the header is now the thing itself.
//
// A disclosure (WAI-ARIA APG): a real button with `aria-expanded` and
// `aria-controls`, the region `hidden` while shut. An optional `summary` sits
// on the right while it is shut, so a setting that is ON is never hidden. The
// optional `info` lightbulb sits beside the button, not inside it — a button
// cannot hold another button.
//
// The hairline above is `PANEL_DIVIDER`, the same rule that opens every other
// group inside a tool panel.
//
// OPEN BY HEIGHT (UI Refinement Day 6, 12-09-2026). `autoOpen` names the
// panel density from which the section is open by default ("regular": open
// once the settings body is tall enough for the panel's regular layout,
// closed in a short window). It follows the window live while the person has
// not touched it; once they open or close it, their choice wins until the
// panel next mounts (the next tool session). `holdOpen` keeps it open while
// something inside is running or previewing. Neither ever closes it under a
// focused control: a close the window asks for waits until focus leaves.
// Opening and closing change what is drawn, never a value. Callers that pass
// only `defaultOpen` keep the old behaviour exactly: read once, then theirs.
import * as React from "react";
import { ChevronRight } from "lucide-react";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { usePartDensity, type PanelDensity } from "@/components/ui/panel-density";
import { atLeast } from "@/lib/panelDensity";
import { PANEL_DIVIDER } from "@/lib/styles";
import { cn } from "@/lib/utils";

/** Header → content and between parts, per density: 16 / 12 / 16 / 24px. */
const INNER_GAP: Record<PanelDensity, string> = {
  compact: "mt-3 space-y-3",
  regular: "mt-4 space-y-4",
  comfortable: "mt-4 space-y-6",
};

interface CollapsibleSectionProps {
  /** What is inside — the header's name, e.g. "Placement". */
  label: string;
  /** Shown on the right while closed, e.g. "Stabilizer: Off". */
  summary?: React.ReactNode;
  /** Lightbulb tooltip beside the header. */
  info?: React.ReactNode;
  /** Open on first render. Default false: collapsed is the point. */
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
  /** `compact`: 12px from the header to the content and between its parts,
   *  inside a `ToolPanel density="compact"`. Inside an adaptive frame a
   *  compact section takes the frame's density. */
  density?: "regular" | "compact";
  /** Open by default from this panel density up, following the window while
   *  untouched (see the header). Replaces `defaultOpen` when given. */
  autoOpen?: PanelDensity;
  /** Keep open (and open) while true — a running refine, a live preview — so
   *  the status inside is never folded away by a resize. A person can still
   *  close it; their choice wins. */
  holdOpen?: boolean;
}

export function CollapsibleSection({
  label,
  summary,
  info,
  defaultOpen = false,
  children,
  className,
  density = "regular",
  autoOpen,
  holdOpen,
}: CollapsibleSectionProps) {
  const part = usePartDensity(density === "compact");
  const live = autoOpen !== undefined || holdOpen !== undefined;
  // Legacy callers: `defaultOpen` is read once, exactly as before.
  const [initial] = React.useState(defaultOpen);
  const suggested = live ? !!holdOpen || (autoOpen !== undefined ? atLeast(part, autoOpen) : defaultOpen) : initial;
  // null = untouched: follow `suggested`. A click records the person's choice.
  const [chosen, setChosen] = React.useState<boolean | null>(null);
  // Focus inside the region holds it open against a suggested close, so a
  // window resize never hides the control being typed in or dragged.
  const [focusInside, setFocusInside] = React.useState(false);
  const open = chosen ?? (suggested || focusInside);
  const regionId = React.useId();
  return (
    <div
      data-slot="collapsible"
      data-auto={live ? (chosen == null ? "auto" : "chosen") : undefined}
      className={cn(PANEL_DIVIDER, className)}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={() => setChosen(!open)}
          className="flex flex-1 items-center justify-between gap-2 rounded-sm text-2xs text-theme-muted-foreground transition-colors hover:text-theme-foreground"
        >
          <span className="flex items-center gap-1">
            <ChevronRight
              aria-hidden
              className={cn("size-3 transition-transform", open && "rotate-90")}
            />
            {label}
          </span>
          {!open && summary != null && (
            <span className="tabular-nums text-theme-foreground">{summary}</span>
          )}
        </button>
        {info && <InfoTooltip info={info} label={label} />}
      </div>
      {/* Always in the DOM, `hidden` while shut, so `aria-controls` never
          points at an id that is not there. */}
      <div
        id={regionId}
        hidden={!open}
        className={INNER_GAP[density === "compact" ? part : "regular"]}
        onFocus={() => setFocusInside(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusInside(false);
        }}
      >
        {children}
      </div>
    </div>
  );
}
