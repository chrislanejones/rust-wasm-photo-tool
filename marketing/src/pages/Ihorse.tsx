import { Fragment, type ReactNode } from "react";
import IhorseViewer from "../components/IhorseViewer";
import OraFaq from "../components/OraFaq";
import { external } from "../config";
import { IHORSE_FAQ } from "../data/ihorse";
import { ihorse } from "../i18n/en-US/ihorse";
import { Link, editorUrl } from "../i18n/Link";
import { locale } from "../i18n/locale";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";
import { PSD_IN_EDITOR } from "../site/flags";

/* /ihorse — Learn · File formats. The Image Horse project file (.ihorse).
 *
 * A viewer at the top that opens the sample project on its own, then the
 * article: what a project is, what is inside, how it compares, what it keeps
 * that a picture does not, how to save one, the questions, and the other two
 * layered formats.
 *
 * The comparison is the one in the plan for the format, with "Limited" turned
 * into what actually happens, because "limited" tells a reader nothing.
 * .ora masks and overlays: app/src/lib/openraster/export.ts writes each layer
 * with get_layer_png (raw pixels, no mask, no overlay) and only the flattened
 * mergedimage.png (export_png) shows them. Matches docs/21's table.
 */

type Key = keyof (typeof ihorse)["messages"];

const FORMATS = [
  { to: "/openraster", ext: ".ora", line: "formats.ora" },
  { to: "/ihorse", ext: ".ihorse", line: "formats.ihorse" },
  { to: "/ora-to-psd", ext: ".psd", line: "formats.psd" },
] as const;

type Row = Extract<Key, `row.${string}`>;
/** ✓ with a note, or just a note. */
type Cell = { ok?: boolean; note?: Extract<Key, `cell.${string}`> };
const COLUMNS = [".ihorse", ".ora", "PNG"] as const;
const COMPARE: { row: Row; cells: [Cell, Cell, Cell] }[] = [
  {
    row: "row.layers",
    cells: [{ ok: true }, { ok: true }, { note: "cell.flattened" }],
  },
  {
    row: "row.hidden",
    cells: [{ ok: true }, { ok: true }, { note: "cell.dropped" }],
  },
  {
    row: "row.text",
    cells: [
      { ok: true },
      { note: "cell.paintedLayer" },
      { note: "cell.painted" },
    ],
  },
  {
    row: "row.arrows",
    cells: [
      { ok: true },
      { note: "cell.paintedLayer" },
      { note: "cell.painted" },
    ],
  },
  {
    row: "row.masks",
    cells: [
      { ok: true, note: "cell.asMasks" },
      { ok: true, note: "cell.oraKept" },
      { note: "cell.applied" },
    ],
  },
  {
    row: "row.overlays",
    cells: [
      { ok: true, note: "cell.asOverlays" },
      { ok: true, note: "cell.oraKept" },
      { note: "cell.applied" },
    ],
  },
  {
    row: "row.others",
    cells: [
      { note: "cell.onlyUs" },
      { ok: true, note: "cell.oraEditors" },
      { ok: true, note: "cell.everything" },
    ],
  },
  {
    row: "row.sharing",
    cells: [{ note: "cell.preview" }, { note: "cell.preview" }, { ok: true }],
  },
  {
    row: "row.undo",
    cells: [
      { note: "cell.notSaved" },
      { note: "cell.notSaved" },
      { note: "cell.notSaved" },
    ],
  },
];

/** The ZIP's entries, as `unzip -l` would list them, with what each holds:
 *  a line of the dictionary, or the entry's own contents. */
const ENTRIES: { file: string; what?: Extract<Key, `inside.${string}`>; holds?: string }[] = [
  { file: "mimetype", holds: "application/vnd.imagehorse.project" },
  { file: "project.json", what: "inside.manifest" },
  { file: "layers/0.png", what: "inside.layers" },
  { file: "layers/1.png" },
  { file: "masks/1.png", what: "inside.masks" },
  { file: "mergedimage.png", what: "inside.merged" },
  { file: "Thumbnails/thumbnail.png", what: "inside.thumbnail" },
];
const PAD = Math.max(...ENTRIES.map(({ file }) => file.length)) + 4;

/** Markup in this page's sentences. An <em> is a layer of the sample file,
 *  named in English whatever the page's language. */
const TAGS = {
  b: (s: string) => <strong>{s}</strong>,
  code: (s: string) => <code>{s}</code>,
  em: (s: string) => (
    <em lang={locale() === "en-US" ? undefined : "en"}>{s}</em>
  ),
};

/** A section with its heading on the left and its text on the right. */
function Split({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="ih-pad-2xl ihp-section">
      <div className="ihp-split">
        <h2 className="ihp-h2 ihp-split__h">{title}</h2>
        <div className="ihp-split__body">{children}</div>
      </div>
    </section>
  );
}

export default function Ihorse() {
  const t = words(ihorse);
  return (
    <>
      <header className="ih-opening ihp-opening">
        <div className="ihp-opening__lead">
          <p className="ihp-eyebrow">{t("eyebrow")}</p>
          <h1 className="ih-h1 ihp-h1">{t("heading")}</h1>
        </div>
        <div className="ihp-opening__side">
          <p className="ihp-lede">
            {t("lede")}
          </p>
          <div className="ihp-actions">
            <a className="cta cta--ink cta--lg" href="#viewer">
              {t("explore")}
            </a>
            <a className="cta cta--ink-outline cta--lg" href="#compare">
              {t("compare.link")}
            </a>
          </div>
        </div>
      </header>

      <nav className="ih-pad-b2xl ihp-formats" aria-label={t("formats")}>
        {FORMATS.map((f) => (
          <Link
            key={f.to}
            to={f.to}
            className={`ihp-fmt${f.to === "/ihorse" ? " is-on" : ""}`}
            aria-current={f.to === "/ihorse" ? "page" : undefined}
          >
            <strong>{f.ext}</strong>
            <span>{t(f.line)}</span>
          </Link>
        ))}
      </nav>

      <section
        id="viewer"
        className="ih-pad-b2xl ihp-viewer"
        aria-label={t("viewer")}
      >
        <IhorseViewer />
      </section>

      <Split title={t("what.title")}>
        <p className="ihp-p">
          {t("what.1")}
        </p>
        <p className="ihp-p">
          {t("what.2")}
        </p>
      </Split>

      <Split title={t("inside.title")}>
        <p className="ihp-p">
          <Rich text={t("inside.1")} tags={TAGS} />
        </p>
        <div className="ihp-sheet">
          <p className="ih-tab">{t("inside.tab")}</p>
          <pre className="ihp-pre">
            {ENTRIES.map(({ file, what, holds }, i) => (
              <Fragment key={file}>
                {i > 0 && "\n"}
                {file.padEnd(PAD)}
                <span>{what ? t(what) : holds}</span>
              </Fragment>
            ))}
          </pre>
          <div className="ihp-tb">
            <span>
              {t("inside.box.container")}<b>ZIP</b>
            </span>
            <span>
              {t("inside.box.layers")}<b>PNG</b>
            </span>
            <span>
              {t("inside.box.manifest")}<b>JSON</b>
            </span>
            <span>
              {t("inside.box.version")}<b>1</b>
            </span>
          </div>
        </div>
      </Split>

      <section className="ih-pad-2xl ihp-section">
        <header id="compare" className="ihp-head">
          <h2 className="ihp-h2">{t("compare.title")}</h2>
          <p className="ihp-small">
            {t("compare.sub")}
          </p>
        </header>
        <div
          role="table"
          aria-label={t("compare.label")}
          className="ihp-table"
        >
          <div role="row" className="ihp-row ihp-row--head">
            <span role="columnheader">
              <span className="visually-hidden">{t("compare.what")}</span>
            </span>
            {COLUMNS.map((c, i) => (
              <span
                role="columnheader"
                key={c}
                className={i === 0 ? "is-us" : undefined}
              >
                {c}
              </span>
            ))}
          </div>
          {COMPARE.map(({ row, cells }) => (
            <div role="row" className="ihp-row" key={row}>
              <strong role="rowheader">{t(row)}</strong>
              {cells.map((c, i) => (
                <span
                  role="cell"
                  key={COLUMNS[i]}
                  className={i === 0 ? "is-us" : undefined}
                >
                  {c.ok && <b className="ihp-yes">✓</b>}
                  {c.ok && !c.note && (
                    <span className="visually-hidden">{t("compare.yes")}</span>
                  )}
                  {c.ok && c.note && " "}
                  {c.note && t(c.note)}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="ihp-small">
          {t("compare.foot")}
        </p>
      </section>

      <Split title={t("keeps.title")}>
        <p className="ihp-p">
          <Rich text={t("keeps.1")} tags={TAGS} />
        </p>
        <p className="ihp-p">{t("keeps.2")}</p>
      </Split>

      <Split title={t("steps.title")}>
        <ol className="ihp-steps">
          {(["steps.1", "steps.2", "steps.3"] as const).map((step, i) => (
            <li key={step}>
              <span className="ihp-steps__n">{i + 1}</span>
              <span>
                <Rich text={t(step)} tags={TAGS} />
              </span>
            </li>
          ))}
        </ol>
        <p className="ihp-p">{t("steps.open")}</p>
      </Split>

      <section className="ih-pad-2xl ihp-section">
        <h2 className="ihp-h2">{t("questions")}</h2>
        <OraFaq faq={IHORSE_FAQ} />
      </section>

      <section className="ih-pad-2xl ihp-section">
        <div className="ihp-head ihp-head--baseline">
          <h2 className="ihp-h2 ihp-h2--sm">{t("others.title")}</h2>
          <p className="ihp-small">
            {t("others.sub")}
          </p>
        </div>
        <div className="ihp-cards">
          <Link to="/openraster" className="ihp-card">
            <span className="ih-tab">{t("others.ora.tab")}</span>
            <strong>{t("others.ora.title")}</strong>
            <span>
              {t("others.ora.body")}
            </span>
            <em>{t("others.open")}</em>
          </Link>
          <Link to="/ora-to-psd" className="ihp-card">
            <span className="ih-tab">{t("others.psd.tab")}</span>
            <strong>{t("others.psd.title")}</strong>
            <span>
              {t("others.psd.body")}
            </span>
            <em>{t("others.open")}</em>
          </Link>
          <a href={editorUrl()} {...external} className="ihp-card ihp-card--ink">
            <span className="ih-tab">{t("others.editor.tab")}</span>
            <strong>{t("others.editor.title")}</strong>
            <span>
              {PSD_IN_EDITOR
                ? t("others.editor.body")
                : t("others.editor.body.noPsd")}
            </span>
            <em>{t("others.editor.open")}</em>
          </a>
        </div>
        {!PSD_IN_EDITOR && (
          <p className="ihp-small">
            <Rich
              text={t("others.psd.coming")}
              tags={{ a: (s) => <Link to="/in-the-works">{s}</Link> }}
            />
          </p>
        )}
      </section>
    </>
  );
}
