// Compare mode's line in the gallery bar (11-12-2026). It sits where the
// Compress buttons were — they go away in compare mode — and reads like the
// count readout ("# photos · # max"): muted text, numbers in TinyNumberBoxes,
// a lightbulb for the explanation and an X to leave, the same tiny close the
// New dialog (Alt + N) has (wide layout only: compact's Compare tile is its
// way out). It replaced a floating pill over the bar's top
// edge. Its own file because GalleryBar is under the max-lines ratchet.
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { RichText } from "@/components/ui/rich-text";
import { TinyNumberBox } from "@/components/ui/tiny-number-box";
import { COMPARE_PICKS } from "@/features/canvas/comparePick";
import { useT } from "@/lib/i18n";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";

const NUMBER_BOX = { n: (text: string) => <TinyNumberBox>{text}</TinyNumberBox> };

/** What compare mode is doing, in the old pill's words. */
function CompareStatusText() {
  const t = useT();
  const picked = useScreenshotCompareStore((s) => s.picks.length);
  const comparingNow = useScreenshotCompareStore((s) => s.otherId !== null);
  const pending = useScreenshotCompareStore((s) => s.pending !== null);
  // The spaces between the spans are for textContent and screen readers; the
  // flex row drops them and spaces the words with its own gap.
  if (picked < COMPARE_PICKS) {
    return (
      <>
        <span>{t("gallery.compare.pick", { total: COMPARE_PICKS })}</span> <span>·</span>{" "}
        <RichText text={t("gallery.compare.picked", { picked, total: COMPARE_PICKS })} tags={NUMBER_BOX} />
      </>
    );
  }
  if (comparingNow) {
    return <RichText text={t("gallery.compare.comparing", { total: COMPARE_PICKS })} tags={NUMBER_BOX} />;
  }
  return <span>{pending ? t("gallery.compare.opening") : t("gallery.compare.pick", { total: COMPARE_PICKS })}</span>;
}

export function GalleryCompareStatus({ vertical }: { vertical?: boolean }) {
  const t = useT();
  const stop = useScreenshotCompareStore((s) => s.stop);
  return (
    <div
      data-testid="compare-status"
      className={
        vertical
          ? // Where the compact form's compress block was: under a border.
            "flex flex-wrap items-center justify-center gap-2 border-t border-theme-border pt-2.5"
          : "flex items-center gap-2"
      }
    >
      <p role="status" className="flex flex-wrap items-center gap-1 text-xs text-text-muted">
        <CompareStatusText />
      </p>
      <InfoTooltip
        label={t("gallery.compare")}
        info={
          <>
            {t("gallery.compare.info.pick")}
            <br />
            <br />
            {t("gallery.compare.info.modes")}
            <br />
            <br />
            {vertical ? t("gallery.compare.info.stop.compact") : t("gallery.compare.info.stop")}
          </>
        }
      />
      {/* Compact has no top bar, so its Gallery tab carries the Compare tile,
          which reads "Stop comparing" while comparing. An X beside it would
          be a second control for the same thing, so only the wide bar has it. */}
      {!vertical && (
        <Button size="tiny" onClick={stop} aria-label={t("gallery.compare.stop")}>
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
