import type { ReactNode } from "react";
import { site } from "../i18n/en-US/site";
import { words } from "../i18n/words";
import { SEASON } from "../site/season";

/** The ruled band at the end of a page: one big line, one smaller one, and the
 *  buttons, with Naji in the snow beside them while the season is winter. Used by /blog, the posts and /about; styles in pages/Blog.css. */
export default function ClosingAsk({ line, sub, children }: { line: string; sub: string; children: ReactNode }) {
  const t = words(site);
  return (
    <section className="ih-pad-2xl ca-band">
      {SEASON === "winter" && (
        <img className="ca-art" src="/images/naji-snow.webp" alt={t("winter.naji.alt")} width={960} height={640} loading="lazy" />
      )}
      <div className="ca-copy">
        <p className="ca-line">{line}</p>
        <p className="ca-sub">{sub}</p>
      </div>
      <div className="ca-actions">{children}</div>
    </section>
  );
}
