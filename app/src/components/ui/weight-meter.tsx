// One labelled meter: a name (with an optional lightbulb), the reading in
// words on the right, and a track under it whose fill is the reading as a
// fraction (UI Refinement Day 6, 12-09-2026).
//
// Made for Enhance › Resize & Compress, which needs TWO, measuring two
// different things (Image weight against Google's limit; the saving against
// the upload). Two instances of one primitive, never the same fill copied:
// each caller hands over its own fraction, tone and words.
//
// HONEST STATES. `status="loading"` draws a skeleton for the words and an
// empty neutral track (never a 0% or a Pass before the number is in);
// `unknown` draws "—" and the same empty track. Only `ready` fills the track
// and colors it. The color always repeats what the words already say
// (Pass / Over, smaller / bigger), so it is never the only signal. The fill's
// WIDTH is clamped to the track; the number in the words is not.
import * as React from "react";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type MeterTone = "success" | "warning" | "destructive";

const TEXT: Record<MeterTone, string> = {
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
};
const FILL: Record<MeterTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
};

export interface WeightMeterProps {
  label: string;
  /** Lightbulb beside the label; `infoLabel` names its button. */
  info?: React.ReactNode;
  infoLabel?: string;
  status: "ready" | "loading" | "unknown";
  /** The reading in words ("≈ 120 KB / 340 KB · Pass"). Shown when ready. */
  reading: string;
  /** Fill as a fraction of the track (0–1; clamped for drawing only). */
  fraction: number;
  tone: MeterTone;
  /** Color the words as well as the fill (the Pass / Over line does). */
  toneText?: boolean;
  /** The track's accessible name, e.g. "Image weight: 35% of Google's limit". */
  meterLabel: string;
  /** Hover text on the track. */
  title?: string;
  "data-testid"?: string;
  /** Extra attributes on the track for tests (`data-direction`). */
  trackProps?: Record<string, string | undefined>;
  className?: string;
}

export function WeightMeter({
  label,
  info,
  infoLabel,
  status,
  reading,
  fraction,
  tone,
  toneText = false,
  meterLabel,
  title,
  trackProps,
  className,
  ...rest
}: WeightMeterProps) {
  const t = useT();
  const ready = status === "ready";
  const width = ready ? Math.max(0, Math.min(1, Number.isFinite(fraction) ? fraction : 0)) * 100 : 0;
  return (
    <div
      data-slot="weight-meter"
      data-status={status}
      data-testid={rest["data-testid"]}
      className={cn("space-y-1.5 text-2xs", className)}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-theme-muted-foreground">
          {label}
          {info && <InfoTooltip label={infoLabel ?? label} info={info} />}
        </span>
        {status === "loading" ? (
          <Skeleton variant="line" className="w-24" aria-label={t("commands.ui.meter.measuring", { label: label.toLowerCase() })} />
        ) : (
          <span
            data-slot="reading"
            className={cn("tabular-nums", ready ? (toneText ? TEXT[tone] : "text-theme-foreground") : "text-theme-muted-foreground")}
            aria-live="polite"
          >
            {ready ? reading : "—"}
          </span>
        )}
      </div>
      <div
        data-slot="meter-track"
        data-tone={ready ? tone : "neutral"}
        className="h-1.5 w-full overflow-hidden rounded-full bg-theme-muted"
        role="img"
        aria-label={ready ? meterLabel : t(status === "loading" ? "commands.ui.meter.loading" : "commands.ui.meter.unknown", { label })}
        title={title}
        {...trackProps}
      >
        <div
          data-slot="meter-fill"
          className={cn(
            "h-full transition-all duration-700 ease-out motion-reduce:transition-none",
            ready ? FILL[tone] : "bg-transparent",
          )}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
