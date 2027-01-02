import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  PartyPopper,
  Sparkles,
  Star,
  RotateCw,
  Crop,
  Plug,
  FileImage,
  Images,
  Combine,
  Type,
  Wand2,
  Download,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { springBouncy } from "@/lib/animations";
import { CELEBRATION_STATS } from "@/lib/celebrationStats";
import { formatDate, formatNumber, useT, type MessageKey } from "@/lib/i18n";

/** Shipping stats come from `celebrationStats.ts`, which is GENERATED from
 *  `marketing/src/data/releases.ts` by `marketing/scripts/gen-trail-data.mjs`
 *  — the same script that already regenerates the trail-log squares and the
 *  feature list every release.
 *
 *  They used to be hand-typed here. The comment that stood in this spot said
 *  to "re-derive rather than guess" and warned that the release being cut had
 *  to be in releases.ts first "or the popper ships a release behind its own
 *  changelog". Nothing enforced either, so the numbers sat on July's figures
 *  until 2026-08-30 — 96 August releases later, in an app that had shipped
 *  five more versions. The warning aged into the bug it described.
 *
 *  THE HEADLINE IS ENTRIES, NOT FEATURES. A month can ship more than the one
 *  before it and still carry fewer `feature` tags — August 2026 beat July's 205
 *  entries across 61 releases while tagging barely a dozen of its own as
 *  features, because the month went into the engine-worker migration and the
 *  fixes around it. Leading on the feature count would have rendered the
 *  busiest month in the log as the quietest. `Trail.tsx` hit the same wall and
 *  solved it by falling back to total entries; this leads with entries
 *  unconditionally, which needs no threshold to get right.
 *
 *  The current month's figures are deliberately NOT written here. They live in
 *  `CELEBRATION_STATS` and change every release, and a comment quoting them
 *  goes stale the moment one ships — which is the failure this whole file
 *  exists to have fixed. July's numbers stay because they are history and
 *  cannot move. */

/** The month's headline work — icon + label, shown as chips. Drawn from real
 *  release headlines, newest first, and each one checked against
 *  `releases.ts` before it went in: worker v8.32, perspective v8.44–v8.49,
 *  reproducible builds v8.53, layer limit v8.54, cross-layer clicks v8.55,
 *  the mask tile and the upload bar v8.59. Rewritten for September 2026
 *  (v9.0–v9.6) on 09-30-2026; the v8-era chips above it had scrolled out of
 *  living memory.
 *
 *  KEEP THE COUNT EVEN — they render in a `grid-cols-2`, so an odd number
 *  orphans the last chip in a half-empty row.
 *
 *  Hand-written on purpose while the NUMBERS above are generated. A headline
 *  is a judgment about what mattered, and the trail log's `feature` tag does
 *  not carry that — August's biggest change shipped tagged `infra`.
 *
 *  App-facing features only. The trail log this is drawn from covers the
 *  marketing site too, but a chip in the editor for something that only exists
 *  on the website reads as a feature the user cannot find. */
const FEATURES: {
  icon: React.ComponentType<{ className?: string }>;
  labelKey: Extract<MessageKey, `celebration.feature.${string}`>;
}[] = [
  { icon: Star, labelKey: "celebration.feature.star" },
  { icon: RotateCw, labelKey: "celebration.feature.turn" },
  { icon: Plug, labelKey: "celebration.feature.plugins" },
  { icon: Crop, labelKey: "celebration.feature.batchCrop" },
  { icon: FileImage, labelKey: "celebration.feature.svg" },
  { icon: Download, labelKey: "celebration.feature.avif" },
  { icon: Images, labelKey: "celebration.feature.switching" },
  { icon: Combine, labelKey: "celebration.feature.combine" },
  { icon: Wand2, labelKey: "celebration.feature.refine" },
  { icon: Type, labelKey: "celebration.feature.typeface" },
];

const CONFETTI_COLORS = [
  "#f43f5e",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#a855f7",
  "#ec4899",
  "#eab308",
];

interface Particle {
  dx: number;
  dy: number;
  rot: number;
  color: string;
  size: number;
  round: boolean;
  delay: number;
  duration: number;
  left: number;
}

/** A one-shot center-burst confetti popper, generated once per mount.
 *
 *  Geometry is random, and `useMemo`'s callback runs in the RENDER phase, so
 *  the old version called `Math.random()` nine times during render — impure
 *  (ADR-020). Generating on mount instead costs exactly one frame before the
 *  burst, which is invisible against the 0-120ms stagger the particles already
 *  carry, and every span still animates from `initial` to `animate` when it
 *  mounts. Confetti itself only mounts while the dialog is open. */
function Confetti() {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    setParticles(
      Array.from({ length: 48 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const dist = 120 + Math.random() * 220;
      return {
        dx: Math.cos(angle) * dist,
        // bias the burst slightly upward, then let it spray out
        dy: Math.sin(angle) * dist - 60,
        rot: (Math.random() - 0.5) * 720,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        size: 6 + Math.random() * 8,
        round: Math.random() > 0.5,
        delay: Math.random() * 0.12,
        duration: 0.9 + Math.random() * 0.7,
        left: 50 + (Math.random() - 0.5) * 12,
        };
      }),
    );
  }, []);

  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      {particles.map((p, i) => (
        <motion.span
          key={i}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
          animate={{ x: p.dx, y: p.dy, opacity: 0, scale: 0.5, rotate: p.rot }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeOut" }}
          style={{
            position: "absolute",
            left: `${p.left}%`,
            top: "38%",
            width: p.size,
            height: p.size,
            borderRadius: p.round ? "50%" : 2,
            background: p.color,
          }}
        />
      ))}
    </div>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Ctrl+\ easter egg — a confetti popper celebrating the week's shipped features,
 * with a few highlighted icons. Pure fun; the confetti regenerates each open
 * because the dialog body only mounts while open.
 */
export function CelebrationDialog({ open, onOpenChange }: Props) {
  const t = useT();
  // The generated stats name the month in English.
  const month = formatDate(new Date(`${CELEBRATION_STATS.month} 1, 2000`), { month: "long" });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md overflow-hidden">
        {open && <Confetti />}
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PartyPopper className="h-5 w-5 text-theme-accent" />
            {t("celebration.title", { month })}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4" style={{ position: "relative", zIndex: 1 }}>
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={springBouncy}
            className="flex flex-col items-center gap-1 py-1 text-center"
          >
            <div className="flex items-baseline gap-2">
              <span className="text-6xl font-extrabold tabular-nums text-theme-accent">
                {CELEBRATION_STATS.monthShipped}
              </span>
              <Sparkles className="h-6 w-6 text-theme-accent" />
            </div>
            <span className="text-sm font-semibold text-text-secondary">
              {t("celebration.shipped", { month })}
            </span>
            {/* Milestone */}
            <span className="mt-1 rounded-full border border-theme-sidebar-border bg-bg-elevated px-3 py-1 text-2xs font-semibold text-theme-accent">
              {/* On the 1st of a month the generated stats are genuinely 1
                  release and 1 fix, so each count has its own plural. */}
              {t("celebration.across", {
                releases: t("celebration.across.releases", { count: CELEBRATION_STATS.releases }),
                features: t("celebration.across.features", { count: CELEBRATION_STATS.features }),
                fixes: t("celebration.across.fixes", { count: CELEBRATION_STATS.fixes }),
              })}
            </span>
          </motion.div>

          {/* Stat row */}
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { n: CELEBRATION_STATS.releases, label: t("celebration.stat.releases") },
              { n: CELEBRATION_STATS.allTime, label: t("celebration.stat.allTime") },
              { n: formatNumber(CELEBRATION_STATS.monthPct / 100, { style: "percent", maximumFractionDigits: 1 }), label: t("celebration.stat.thisMonth") },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-lg border border-theme-sidebar-border bg-bg-elevated px-2 py-2"
              >
                <div className="text-lg font-bold tabular-nums text-text-primary">
                  {s.n}
                </div>
                <div className="text-2xs uppercase tracking-wide text-text-muted">
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {FEATURES.map(({ icon: Icon, labelKey }, i) => (
              <motion.div
                key={labelKey}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.05, duration: 0.25 }}
                className="flex items-center gap-2 rounded-lg border border-theme-sidebar-border bg-bg-elevated px-3 py-2"
              >
                <Icon className="h-4 w-4 shrink-0 text-theme-accent" />
                <span className="text-2xs font-medium text-text-secondary">
                  {t(labelKey)}
                </span>
              </motion.div>
            ))}
          </div>
        </DialogBody>

        <DialogFooter style={{ position: "relative", zIndex: 1 }}>
          <Button size="large" className="w-full" onClick={() => onOpenChange(false)}>
            <PartyPopper className="h-4 w-4" /> {t("celebration.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
