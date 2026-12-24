import type { CSSProperties } from "react";
import { FormatNav, FormatOpening, OtherFormats, Questions, SplitSection, Steps, ViewerSection } from "../components/FormatPage";
import { OPENRASTER_FAQ } from "../data/openraster";
import { formats } from "../i18n/en-US/formats";
import { Link } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";

/* /openraster — Learn · File formats · OpenRaster.
 *
 * Two jobs on one page. The viewer at the top opens any .ora (or .psd) in the
 * tab and saves it back out as PNG, a layered PSD or a fresh .ora; the
 * sections under it say what a .ora is, what is inside, who reads what, and
 * where the format came from.
 *
 * One correction to the design's copy: the editor's tab is labeled
 * "Import / Export" (SETTINGS_TAB_LABELS in the app). The design offered a
 * .ihorse save from the viewer; the site has no .ihorse writer, so the lede
 * does not promise one.
 */

type Key = keyof typeof formats.messages;
type Under<P extends string> = Key extends infer K ? (K extends `${P}.${infer R}` ? R : never) : never;

/** ✓ with a note, or just a note. One row per thing that can go wrong between
 *  apps. Rows and notes are keys under `openraster.compat`. */
type Compat = Under<"openraster.compat">;
type Cell = { ok?: boolean; note?: Compat };
const APPS = ["Krita", "GIMP", "MyPaint", "Image Horse"] as const;
const US = APPS.length - 1;
const COMPAT: { row: Compat; cells: [Cell, Cell, Cell, Cell] }[] = [
  { row: "opens", cells: [{ ok: true }, { ok: true, note: "since" }, { ok: true, note: "native" }, { ok: true, note: "newPhoto" }] },
  { row: "saves", cells: [{ ok: true }, { ok: true }, { ok: true }, { ok: true }] },
  { row: "names", cells: [{ ok: true }, { ok: true }, { ok: true }, { ok: true }] },
  { row: "groups", cells: [{ ok: true }, { ok: true }, { ok: true }, { note: "flattened" }] },
  { row: "blend", cells: [{ ok: true }, { ok: true, note: "gimp" }, { ok: true }, { note: "normal" }] },
  { row: "offset", cells: [{ ok: true }, { ok: true }, { ok: true, note: "default" }, { note: "blank" }] },
];

/** What `unzip -l` shows, with a word on each entry: a key under
 *  `openraster.inside`, or the file's own text. */
const INSIDE: [file: string, note?: Under<"openraster.inside">][] = [
  ["mimetype"],
  ["stack.xml", "stack"],
  ["data/layer0.png", "layer"],
  ["data/layer1.png"],
  ["mergedimage.png", "merged"],
  ["Thumbnails/thumbnail.png", "thumbnail"],
];
const PAD = Math.max(...INSIDE.map(([f]) => f.length)) + 4;

const YEARS = ["2006", "2009", "2010", "2012", "2013", "2026"] as const;

const p = "lf-p";
const cols = { "--cols": APPS.length } as CSSProperties;

export default function OpenRaster() {
  const t = words(formats);
  return (
    <>
      <FormatOpening
        eyebrow={t("eyebrow.ora")}
        title={t("openraster.title")}
        lede={t("openraster.lede")}
        actions={[
          { label: t("open.sample"), href: "#viewer" },
          { label: t("openraster.apps"), href: "#compat" },
        ]}
      />
      <FormatNav current="ora" path="/openraster" />
      <ViewerSection target="psd" />

      <SplitSection title={t("openraster.what.title")}>
        <p className={p}>{t("openraster.what.1")}</p>
        <p className={p}>{t("openraster.what.2")}</p>
      </SplitSection>

      <SplitSection title={t("openraster.inside.title")}>
        <p className={p}>
          <Rich text={t("openraster.inside.text")} tags={{ code: (s) => <code>{s}</code> }} />
        </p>
        <div className="lf-sheet lf-inside">
          <p className="ih-tab">{t("openraster.inside.tab")}</p>
          <pre>
            {INSIDE.map(([f, note], i) => (
              <span key={f}>
                {i ? "\n" : ""}
                {f.padEnd(PAD)}
                <span className="lf-dim2">{f === "mimetype" ? "image/openraster" : note && t(`openraster.inside.${note}`)}</span>
              </span>
            ))}
          </pre>
          <div className="lf-tb">
            <span>
              {t("openraster.inside.container")}
              <b>ZIP</b>
            </span>
            <span>
              {t("openraster.inside.layers")}
              <b>PNG</b>
            </span>
            <span>
              {t("openraster.inside.manifest")}
              <b>XML</b>
            </span>
          </div>
        </div>
      </SplitSection>

      <section className="ih-pad-2xl lf-sec">
        <header id="compat" className="lf-sechead">
          <h2 className="lf-h2">{t("openraster.compat.title")}</h2>
          <p>{t("openraster.compat.text")}</p>
        </header>
        <div role="table" aria-label={t("openraster.compat.label")} className="lf-table">
          <div role="row" className="lf-row lf-head" style={cols}>
            <span />
            {APPS.map((a, i) => (
              <span role="columnheader" key={a} className={i === US ? "lf-us" : undefined}>
                {a}
              </span>
            ))}
          </div>
          {COMPAT.map(({ row, cells }) => (
            <div role="row" className="lf-row" key={row} style={cols}>
              <strong role="rowheader">{t(`openraster.compat.${row}`)}</strong>
              {cells.map((c, i) => (
                <span role="cell" key={APPS[i]} className={i === US ? "lf-us" : undefined}>
                  {c.ok && (
                    <>
                      <b className="lf-y" aria-hidden="true">
                        ✓
                      </b>
                      <span className="visually-hidden">{t("yes")}</span>
                    </>
                  )}
                  {c.ok && c.note && " "}
                  {c.note && t(`openraster.compat.${c.note}`)}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="lf-small">
          <Rich text={t("openraster.compat.note")} tags={{ a: (s) => <Link to="/ihorse">{s}</Link> }} />
        </p>
      </section>

      <SplitSection title={t("openraster.export.title")}>
        <Steps steps={[t("openraster.export.1"), t("openraster.export.2"), t("openraster.export.3")]} />
      </SplitSection>

      <section className="ih-pad-2xl lf-sec">
        <h2 className="lf-h2">{t("openraster.years.title")}</h2>
        <ol className="lf-sheet lf-years">
          {YEARS.map((y) => (
            <li key={y} className="lf-year">
              <p className="ih-tab">{y === "2013" ? `${y} →` : y}</p>
              <p>{t(`openraster.years.${y}`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <Questions faq={OPENRASTER_FAQ} />
      <OtherFormats current="ora" />
    </>
  );
}
