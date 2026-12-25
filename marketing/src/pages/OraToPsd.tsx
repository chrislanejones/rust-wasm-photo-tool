import type { CSSProperties } from "react";
import { FormatNav, FormatOpening, OtherFormats, Questions, SplitSection, Steps, ViewerSection } from "../components/FormatPage";
import { ORA_TO_PSD_FAQ } from "../data/openraster";
import { formats } from "../i18n/en-US/formats";
import { Link } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { formatNumber, words } from "../i18n/words";
import { PSD_BLEND } from "../lib/ora";
import { PSD_IN_EDITOR } from "../site/flags";

/* /ora-to-psd — Learn · File formats · Photoshop PSD.
 *
 * The viewer opens the sample as a .ora with .psd picked under Convert to:
 * the route is the .ora → PSD converter. It reads a dropped .psd too
 * (lib/psd.ts). The PSD writer is lib/ora.ts, `encodePsd`: 8-bit RGB, one
 * layer record per layer, RLE channels.
 *
 * PSD in the EDITOR is a plan, not built (site/flags.ts, PSD_IN_EDITOR), so
 * the editor section says what is true today until that flag flips.
 */

/** Blend modes the writer maps to a Photoshop key, Normal not counted. */
const BLEND_COUNT = Object.values(PSD_BLEND).filter((k) => k !== "norm").length;

const CARRIES = [
  { tab: "oraToPsd.kept", id: "names" },
  { tab: "oraToPsd.kept", id: "blend" },
  { tab: "oraToPsd.changed", id: "groups" },
  { tab: "oraToPsd.file", id: "rgb" },
] as const;

const KINDS = [".psd", ".ora", ".ihorse"] as const;
/** One row per job, a cell per kind: "yes" is a tick, the rest are words. */
const JOBS = [
  { row: "oraToPsd.jobs.photoshop", cells: ["yes", "no", "no"] },
  { row: "oraToPsd.jobs.krita", cells: ["yes", "yes", "no"] },
  { row: "oraToPsd.jobs.layers", cells: ["yes", "yes", "yes"] },
  { row: "oraToPsd.jobs.text", cells: ["no", "oraToPsd.jobs.painted", "yes"] },
  { row: "oraToPsd.jobs.owner", cells: ["oraToPsd.jobs.adobe", "yes", "oraToPsd.jobs.ours"] },
] as const;
const cols = { "--cols": KINDS.length } as CSSProperties;

export default function OraToPsd() {
  const t = words(formats);
  const editor = PSD_IN_EDITOR ? "oraToPsd.builtIn" : "oraToPsd.editor";
  return (
    <>
      <FormatOpening
        eyebrow={t("eyebrow.psd")}
        title={t("oraToPsd.title")}
        lede={t("oraToPsd.lede")}
        actions={[
          { label: t("open.sample"), href: "#viewer" },
          { label: t("oraToPsd.carries.title"), href: "#carries" },
        ]}
      />
      <FormatNav current="psd" path="/ora-to-psd" />
      <ViewerSection target="psd" />

      <SplitSection title={t("oraToPsd.what.title")}>
        <p className="lf-p">
          {t("oraToPsd.what.1")}
        </p>
        <p className="lf-p">
          <Rich text={t("oraToPsd.what.2")} tags={{ a: (s) => <Link to="/psd-viewer">{s}</Link> }} />
        </p>
      </SplitSection>

      <section className="ih-pad-2xl lf-sec">
        <header id="carries" className="lf-sechead">
          <h2 className="lf-h2">{t("oraToPsd.carries.title")}</h2>
          <p>
            {t("oraToPsd.carries.text")}
          </p>
        </header>
        <div className="lf-qs lf-qs--4">
          {CARRIES.map((c) => (
            <article className="lf-q" key={c.id}>
              <p className="ih-tab">{t(c.tab)}</p>
              <h3>{c.id === "blend" ? t("oraToPsd.blend.title", { count: formatNumber(BLEND_COUNT) }) : t(`oraToPsd.${c.id}.title`)}</h3>
              <p>{t(`oraToPsd.${c.id}.text`)}</p>
            </article>
          ))}
        </div>
      </section>

      <SplitSection title={t(`${editor}.title`)}>
        <p className="lf-p">{t(`${editor}.text`)}</p>
        <Steps steps={[t(`${editor}.1`), t(`${editor}.2`), t(`${editor}.3`)]} />
        {!PSD_IN_EDITOR && (
          <p>
            <Link className="cta cta--ink-outline" to="/in-the-works">
              {t("oraToPsd.editor.coming")}
            </Link>
          </p>
        )}
      </SplitSection>

      <section className="ih-pad-2xl lf-sec">
        <h2 className="lf-h2">{t("oraToPsd.jobs.title")}</h2>
        <div role="table" aria-label={t("oraToPsd.jobs.title")} className="lf-table">
          <div role="row" className="lf-row lf-head" style={cols}>
            <span />
            {KINDS.map((k, i) => (
              <span role="columnheader" key={k} className={i === 0 ? "lf-us" : undefined}>
                {k}
              </span>
            ))}
          </div>
          {JOBS.map(({ row, cells }) => (
            <div role="row" className="lf-row" key={row} style={cols}>
              <strong role="rowheader">{t(row)}</strong>
              {cells.map((c, i) => (
                <span role="cell" key={KINDS[i]} className={i === 0 ? "lf-us" : undefined}>
                  {c === "yes" ? (
                    <>
                      <b className="lf-y" aria-hidden="true">
                        ✓
                      </b>
                      <span className="visually-hidden">{t("yes")}</span>
                    </>
                  ) : (
                    t(c)
                  )}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      <Questions faq={ORA_TO_PSD_FAQ} />
      <OtherFormats current="psd" />
    </>
  );
}
