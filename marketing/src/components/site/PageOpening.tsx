import type { AnchorHTMLAttributes, ReactNode } from "react";
import { DownloadIcon } from "../Icons";
import { external } from "../../config";
import { site } from "../../i18n/en-US/site";
import { words } from "../../i18n/words";

/* The opening that /architecture and /design-system share: eyebrow and
 * headline on the left with the page's tiles under them, the lede on the
 * right with a "Take it with you" box under it. The two rows line up, so the
 * lede sits level with the foot of the headline and the box level with the
 * tiles. Under 56rem it is one column, in reading order.
 *
 * The tiles are the page's own (a filter on one page, tabs on the other), so
 * the page renders them and passes them in; `.ih-tiles` and `.ih-tile` style
 * both. */

export function PageOpening({
  eyebrow,
  title,
  lede,
  tiles,
  take,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  lede: ReactNode;
  tiles?: ReactNode;
  take?: ReactNode;
}) {
  return (
    <header className="ih-opening ih-open">
      <div className="ih-open__lead">
        <p className="ih-open__eyebrow">{eyebrow}</p>
        <h1 className="ih-h1 ih-open__h1">{title}</h1>
      </div>
      <p className="ih-open__lede">{lede}</p>
      {tiles && <div className="ih-open__tiles">{tiles}</div>}
      {take && <div className="ih-open__take">{take}</div>}
    </header>
  );
}

export type TakeLink = {
  label: string;
  href: string;
  /** A file to save (gets the download icon and attribute), not a page to open. */
  download?: string;
  type?: string;
  /** Opens another site in a new tab. */
  away?: boolean;
};

/** The tabbed box of files to take away. The first link is the filled one. */
export function TakeAway({ links, foot }: { links: TakeLink[]; foot?: ReactNode }) {
  const t = words(site);
  return (
    <div className="ih-take">
      <p className="ih-tab">{t("take.title")}</p>
      {links.map((l, i) => {
        const attrs: AnchorHTMLAttributes<HTMLAnchorElement> = l.download
          ? { download: l.download, type: l.type }
          : l.away
            ? external
            : {};
        return (
          <a key={l.href} className={i === 0 ? "cta cta--ink" : "cta cta--ink-outline"} href={l.href} {...attrs}>
            {l.download && <DownloadIcon size={16} />} {l.label}
            {l.away && <span className="visually-hidden"> {t("take.newTab")}</span>}
          </a>
        );
      })}
      {foot && <p className="ih-take__foot">{foot}</p>}
    </div>
  );
}
