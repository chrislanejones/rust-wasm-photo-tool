import { FormatNav, FormatOpening, OtherFormats, Questions, ViewerSection } from "../components/FormatPage";
import { WHAT_IS_ORA_FAQ } from "../data/openraster";
import { formats } from "../i18n/en-US/formats";
import { Link } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";

/* /what-is-ora — the two-minute answer, with a .ora open to click through.
 * The long version, with the compatibility table and the history, is
 * /openraster. */

const POINTS = ["zip", "open", "pixels"] as const;

export default function WhatIsOra() {
  const t = words(formats);
  return (
    <>
      <FormatOpening
        eyebrow={t("eyebrow.ora")}
        title={t("whatIsOra.title")}
        lede={t("whatIsOra.lede")}
        actions={[
          { label: t("open.sample"), href: "#viewer" },
          { label: t("whatIsOra.guide"), to: "/openraster" },
        ]}
      />
      <FormatNav current="ora" path="/what-is-ora" />
      <ViewerSection target="png" />

      <section className="ih-pad-2xl lf-sec">
        <h2 className="lf-h2">{t("whatIsOra.points.title")}</h2>
        <div className="lf-qs lf-qs--3">
          {POINTS.map((pt, i) => (
            <article className="lf-q" key={pt}>
              <p className="ih-num">{String(i + 1).padStart(2, "0")}</p>
              <h3>{t(`whatIsOra.${pt}.title`)}</h3>
              <p>
                <Rich text={t(`whatIsOra.${pt}.text`)} tags={{ code: (s) => <code>{s}</code> }} />
              </p>
            </article>
          ))}
        </div>
        <p>
          <Link className="cta cta--ink-outline" to="/openraster">
            {t("whatIsOra.guide.long")}
          </Link>
        </p>
      </section>

      <Questions faq={WHAT_IS_ORA_FAQ} />
      <OtherFormats current="ora" />
    </>
  );
}
