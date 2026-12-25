// The gallery count readout — "Selected: # of #" while selecting, otherwise
// "# photos · # max 💡". Its own file because GalleryBar is under the max-lines
// ratchet and this is the one piece of it that is genuinely self-contained:
// props in, no handlers of its own, one store read (is the tier decided?).
//
// With no room for Previous / Next photo on the stage, the pair sits round
// this readout and "5 of 9" (the open photo's place) stands in for the total:
//   ‹ 5 of 9 · 24 max 💡 ›   ·   ‹ 5 of 9 · 3 selected ›
import { SquareCheck } from "lucide-react";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { TinyNumberBox } from "@/components/ui/tiny-number-box";
import { useDelayedFlag } from "@/hooks/usePhotoSwitching";
import { useT } from "@/lib/i18n";
import { TIERS } from "@/lib/tiers";
import { useUIStore } from "@/stores/useUIStore";
import { splitTags } from "../../../../shared/i18n/t";
import { PhotoNavArrow, PhotoNavPosition } from "./PhotoNav";
import type { PhotoNavState } from "./usePhotoNav";
import { THUMB_SKELETON_DELAY_MS } from "./useThumbImage";

// The widest max any tier can show, as blanks a digit wide (U+2007, FIGURE
// SPACE: digit-width in a tabular face, and CSS never collapses it). It sizes
// the box while the tier is pending, so no digit is ever in the DOM to read.
const WIDEST_MAX_BLANKS = String(TIERS.paid.galleryLimit).replace(/./g, "\u2007");

/**
 * The max while the tier is pending (app/session/useUserMode.ts): an empty
 * number box for the gallery's 300 ms grace, then a `line` skeleton across it.
 * Both layers share one grid cell, sized by the invisible box, so neither the
 * grace, the skeleton nor the paid answer moves "max" — it is the width of
 * the widest max. (A free answer is one digit narrower.)
 */
function PendingMax() {
  const shown = useDelayedFlag(true, THUMB_SKELETON_DELAY_MS);
  return (
    <span data-testid="gallery-max-pending" className="inline-grid items-center">
      <TinyNumberBox aria-hidden="true" className="invisible col-start-1 row-start-1">
        {WIDEST_MAX_BLANKS}
      </TinyNumberBox>
      {shown && (
        <Skeleton variant="line" className="col-start-1 row-start-1 w-full" />
      )}
    </span>
  );
}

/** A count sentence: its numbers in boxes, its words in spans. The row's gap is
 *  the space between them. */
function Counted({ text, pending = false }: { text: string; pending?: boolean }) {
  return splitTags(text).map((part, i) =>
    part.tag === null ? (
      <span key={i}>{part.text.trim()}</span>
    ) : pending ? (
      <PendingMax key={i} />
    ) : (
      <TinyNumberBox key={i}>{part.text}</TinyNumberBox>
    ),
  );
}

export function GalleryCount({
  selectionActive,
  selectedCount,
  total,
  maxPhotos,
  nav = null,
}: {
  selectionActive: boolean;
  selectedCount: number;
  total: number;
  maxPhotos?: number;
  nav?: PhotoNavState | null;
}) {
  const t = useT();
  // Not decided yet → do not say "24 max" to someone who may hold 100.
  const tierPending = useUIStore((s) => s.tierPending);
  const inBar = nav?.placement.mode === "bar" ? nav : null;
  const readout = (
    <h2 className="flex items-center gap-2 text-xs font-semibold">
      <span className="flex items-center gap-1 text-xs font-normal text-text-muted">
        {inBar && <PhotoNavPosition nav={inBar} />}
        {selectionActive && inBar ? (
          <span className="flex items-center gap-1 whitespace-nowrap" data-testid="photo-nav-ticked">
            <span aria-hidden="true">·</span>
            <SquareCheck className="gallery-nav-ticks-icon h-3.5 w-3.5" aria-hidden="true" />
            <TinyNumberBox>{selectedCount}</TinyNumberBox>
            <span className="gallery-nav-ticks-word">{t("gallery.nav.ticked", { count: selectedCount })}</span>
          </span>
        ) : selectionActive ? (
          <Counted text={t("gallery.count.selected", { selected: selectedCount, total })} />
        ) : (
          <>
            {!inBar && <Counted text={t("gallery.count.photos", { count: total })} />}
            {maxPhotos != null && (
              <span className={inBar ? "gallery-nav-max flex items-center gap-1" : "contents"}>
                <span>·</span>
                <Counted text={t("gallery.count.max", { max: maxPhotos })} pending={tierPending} />
                {/* Lightbulb, not (i). Every other explanation in the app
                    hides behind a lightbulb (`InfoTooltip`, SectionHeader,
                    the compress block right here) — this was the one (i)
                    left, so it read as a different KIND of affordance. Now
                    it is the same primitive, not a copy of it (Night 8). */}
                <InfoTooltip
                  label={t("gallery.count.limit")}
                  info={
                    <>
                      <p className="font-semibold mb-1.5">
                        {t("gallery.count.limit.title")}
                      </p>
                      <ul className="space-y-1 text-xs">
                        <li className="flex items-center justify-between gap-6">
                          <span>{t("gallery.count.limit.loggedOut")}</span>
                          <span className="font-mono tabular-nums">
                            {TIERS.demo.galleryLimit}
                          </span>
                        </li>
                        <li className="flex items-center justify-between gap-6">
                          <span>{t("gallery.count.limit.loggedIn")}</span>
                          <span className="font-mono tabular-nums">
                            {TIERS.loggedIn.galleryLimit}
                          </span>
                        </li>
                        <li className="flex items-center justify-between gap-6">
                          <span>{t("gallery.count.limit.paid", { price: TIERS.paid.tag })}</span>
                          <span className="font-mono tabular-nums">
                            {TIERS.paid.galleryLimit}
                          </span>
                        </li>
                      </ul>
                    </>
                  }
                />
              </span>
            )}
          </>
        )}
      </span>
    </h2>
  );
  if (!inBar) return readout;
  return (
    <div className="flex items-center gap-1" role="group" aria-label={t("gallery.nav.group")} data-testid="photo-nav-bar">
      <PhotoNavArrow nav={inBar} dir={-1} bar />
      {readout}
      <PhotoNavArrow nav={inBar} dir={1} bar />
    </div>
  );
}
