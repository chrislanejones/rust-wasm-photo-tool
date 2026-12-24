// Previous photo / Next photo for the desktop Gallery (12-23-2026): they open
// the photo beside the one on the canvas. The strip's own chevrons only scroll
// thumbnails, and PgUp / PgDn, which wrap round the ends, have no button.
//
// THE SAME DOOR AS A THUMBNAIL. A press calls the Gallery's `onSelect`, so the
// save of the outgoing photo, the lock while one loads, the newest press
// winning and "Try again" are the ones a thumbnail click gets. Nothing here
// loads a photo, listens for keys, or touches the ticks.
//
// They stop at both ends. The spent arrow is aria-disabled, not disabled: a
// native one would drop keyboard focus the moment you reach the end.
import type { CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TinyNumberBox } from "@/components/ui/tiny-number-box";
import { useT } from "@/lib/i18n";
import { OWNS_ENTER_ATTR } from "@/lib/ownsKeys";
import { cn } from "@/lib/utils";
import { splitTags } from "../../../../shared/i18n/t";
import { NAV_SIZE } from "./photoNavPlacement";
import type { PhotoNavDir, PhotoNavState } from "./usePhotoNav";

/** One arrow. `bar`: the Gallery header's 32px, so the header keeps its
 *  height; on the stage, 44px. */
export function PhotoNavArrow({ nav, dir, bar, className, style }: {
  nav: PhotoNavState;
  dir: PhotoNavDir;
  bar?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const t = useT();
  const name = dir < 0 ? t("gallery.photo.previous") : t("gallery.photo.next");
  const spent = dir < 0 ? nav.index === 0 : nav.index === nav.total - 1;
  const off = spent || nav.held !== null;
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <Button
      data-photo-nav={dir < 0 ? "prev" : "next"}
      // Enter here is this button's, never "place the shape".
      {...{ [OWNS_ENTER_ATTR]: "" }}
      // Stepping to the photo you want to pick doesn't leave compare mode.
      data-compare-keep=""
      size={bar ? "default" : "large"}
      aria-label={name}
      aria-disabled={off || undefined}
      title={nav.held ?? (spent ? (dir < 0 ? t("gallery.nav.first") : t("gallery.nav.last")) : name)}
      // `detail` is 0 for a key press or a screen reader's activation.
      onClick={(e) => !off && nav.step(dir, e.detail === 0)}
      className={cn(
        "shrink-0 rounded-full p-0",
        bar ? "h-8 w-8 [&_svg]:size-4" : "h-11 w-11 shadow-panel [&_svg]:size-5",
        off &&
          "cursor-not-allowed border-transparent bg-bg-tertiary text-text-muted hover:border-transparent hover:brightness-100",
        className,
      )}
      style={style}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}

/** "5 of 9": the open photo's place, never the number ticked. */
export function PhotoNavPosition({ nav }: { nav: PhotoNavState }) {
  const t = useT();
  return (
    <span data-testid="photo-nav-position" className="gallery-nav-place flex items-center gap-1 whitespace-nowrap">
      <span className="sr-only">{t("gallery.nav.photo")}</span>
      {splitTags(t("gallery.nav.position", { place: nav.index + 1, total: nav.total })).map((part, i) =>
        part.tag === null ? (
          <span key={i}>{part.text.trim()}</span>
        ) : (
          <TinyNumberBox key={i} className="gallery-nav-figure">{part.text}</TinyNumberBox>
        ),
      )}
    </span>
  );
}

/** The pair on the stage; nothing while it lives in the Gallery's count area
 *  (GalleryCount). Under every panel, bar and edit handle. */
export function PhotoNavStage({ nav }: { nav: PhotoNavState | null }) {
  const t = useT();
  if (!nav || nav.placement.mode === "bar") return null;
  const p = nav.placement;
  const below = p.mode === "below";
  const nextX = below ? p.x + p.width : p.nextX;
  return (
    <div
      role="group"
      aria-label={t("gallery.nav.group")}
      data-testid="photo-nav-stage"
      data-placement={p.mode}
      className="pointer-events-none fixed inset-0 z-[var(--z-canvas-overlay)]"
    >
      <PhotoNavArrow
        nav={nav}
        dir={-1}
        className="pointer-events-auto absolute"
        style={{ left: below ? p.x : p.prevX, top: p.y }}
      />
      {below && (
        <div
          className="absolute flex h-11 items-center justify-center text-xs text-text-muted"
          style={{ left: p.x + NAV_SIZE, top: p.y, width: p.width - 2 * NAV_SIZE }}
        >
          <PhotoNavPosition nav={nav} />
        </div>
      )}
      <PhotoNavArrow
        nav={nav}
        dir={1}
        className="pointer-events-auto absolute"
        style={{ left: below ? nextX - NAV_SIZE : nextX, top: p.y }}
      />
    </div>
  );
}
