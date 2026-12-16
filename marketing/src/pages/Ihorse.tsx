import { Fragment, type ReactElement, type ReactNode } from "react";
import { Link } from "react-router";
import IhorseViewer from "../components/IhorseViewer";
import { EDITOR_URL, external } from "../config";
import { IHORSE_FAQ } from "../data/ihorse";
import type { Faq } from "../data/openraster";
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

const FORMATS = [
  {
    to: "/openraster",
    ext: ".ora",
    line: "OpenRaster. The open one Krita and GIMP share.",
  },
  {
    to: "/ihorse",
    ext: ".ihorse",
    line: "Ours. Text and arrows stay editable.",
  },
  { to: "/ora-to-psd", ext: ".psd", line: "Photoshop’s. Layers in and out." },
];

/** ✓ with a note, or just a note. */
type Cell = { ok?: boolean; note?: string };
const COLUMNS = [".ihorse", ".ora", "PNG"] as const;
const COMPARE: { row: string; cells: [Cell, Cell, Cell] }[] = [
  { row: "Layers", cells: [{ ok: true }, { ok: true }, { note: "Flattened" }] },
  {
    row: "Hidden layers kept",
    cells: [{ ok: true }, { ok: true }, { note: "Dropped" }],
  },
  {
    row: "Text you can still retype",
    cells: [
      { ok: true },
      { note: "Painted into its layer" },
      { note: "Painted in" },
    ],
  },
  {
    row: "Arrows and pins you can still move",
    cells: [
      { ok: true },
      { note: "Painted into its layer" },
      { note: "Painted in" },
    ],
  },
  {
    row: "Masks",
    cells: [
      { ok: true, note: "kept as masks" },
      { note: "Left out, only in the preview" },
      { note: "Applied" },
    ],
  },
  {
    row: "Color overlays",
    cells: [
      { ok: true, note: "kept as overlays" },
      { note: "Left out, only in the preview" },
      { note: "Applied" },
    ],
  },
  {
    row: "Opens in other editors",
    cells: [
      { note: "Image Horse only" },
      { ok: true, note: "Krita, GIMP, MyPaint" },
      { ok: true, note: "everything" },
    ],
  },
  {
    row: "Good for sharing a finished picture",
    cells: [
      { note: "Holds a preview, but send a PNG" },
      { note: "Holds a preview, but send a PNG" },
      { ok: true },
    ],
  },
  {
    row: "Undo history",
    cells: [
      { note: "Not saved" },
      { note: "Not saved" },
      { note: "Not saved" },
    ],
  },
];

/** The ZIP's entries, as `unzip -l` would list them, with what each holds. */
const ENTRIES: [string, string][] = [
  ["mimetype", "application/vnd.imagehorse.project"],
  ["project.json", "layers, objects, masks, overlays"],
  ["layers/0.png", "one PNG per layer"],
  ["layers/1.png", ""],
  ["masks/1.png", "a layer’s mask, white shows"],
  ["mergedimage.png", "the whole picture, as saved"],
  ["Thumbnails/thumbnail.png", "≤ 256 px preview"],
];
const PAD = Math.max(...ENTRIES.map(([f]) => f.length)) + 4;

/** An answer with the phrases its `links` name made into links ("editor" is
 *  the editor, off-site). The text is the same string seo.ts puts in the
 *  page's JSON-LD. */
function answer(f: Faq): ReactNode {
  let parts: (string | ReactElement)[] = [f.a];
  for (const { text, to } of f.links ?? []) {
    parts = parts.flatMap((p): (string | ReactElement)[] => {
      if (typeof p !== "string" || !p.includes(text)) return [p];
      const [before, ...rest] = p.split(text);
      const link =
        to === "editor" ? (
          <a href={EDITOR_URL} {...external}>
            {text}
          </a>
        ) : (
          <Link to={to}>{text}</Link>
        );
      return [before, link, rest.join(text)];
    });
  }
  return parts.map((p, i) => <Fragment key={i}>{p}</Fragment>);
}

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
  return (
    <>
      <header className="ih-opening ihp-opening">
        <div className="ihp-opening__lead">
          <p className="ihp-eyebrow">Learn · File formats · .ihorse</p>
          <h1 className="ih-h1 ihp-h1">A photo you can keep editing.</h1>
        </div>
        <div className="ihp-opening__side">
          <p className="ihp-lede">
            A .ihorse is an Image Horse project: every layer, mask and color
            overlay, and the text, arrows and pins you added, still as objects.
            Save it on one device and pick it up on another. The sample below is
            a project &mdash; take it apart, all in this tab, nothing uploaded.
          </p>
          <div className="ihp-actions">
            <a className="cta cta--ink cta--lg" href="#viewer">
              Explore the sample
            </a>
            <a className="cta cta--ink-outline cta--lg" href="#compare">
              How it compares
            </a>
          </div>
        </div>
      </header>

      <nav className="ih-pad-b2xl ihp-formats" aria-label="File formats">
        {FORMATS.map((f) => (
          <Link
            key={f.to}
            to={f.to}
            className={`ihp-fmt${f.to === "/ihorse" ? " is-on" : ""}`}
            aria-current={f.to === "/ihorse" ? "page" : undefined}
          >
            <strong>{f.ext}</strong>
            <span>{f.line}</span>
          </Link>
        ))}
      </nav>

      <section
        id="viewer"
        className="ih-pad-b2xl ihp-viewer"
        aria-label="Image Horse project viewer"
      >
        <IhorseViewer />
      </section>

      <Split title="What is a .ihorse file?">
        <p className="ihp-p">
          It is the editor&rsquo;s own save file. A PNG keeps the picture; a
          .ihorse keeps the work: the layers apart, the masks still masks, and
          every caption, arrow and numbered pin still an object you can select
          and change. Open it again and you are where you left off.
        </p>
        <p className="ihp-p">
          Like a .ora, it is a ZIP of PNGs, so nothing about it is secret. What
          it adds is the editor&rsquo;s own description of each object, written
          by the same engine that reads it back.
        </p>
      </Split>

      <Split title="What’s inside">
        <p className="ihp-p">
          Rename one to .zip and look. <code>mimetype</code> comes first and
          uncompressed, as in a .ora, so a file browser can tell what it is from
          the first bytes. <code>project.json</code> lists the layers bottom
          first, and the objects on each.
        </p>
        <div className="ihp-sheet">
          <p className="ih-tab">sample.ihorse · unzipped</p>
          <pre className="ihp-pre">
            {ENTRIES.map(([file, what], i) => (
              <Fragment key={file}>
                {i > 0 && "\n"}
                {file.padEnd(PAD)}
                <span>{what}</span>
              </Fragment>
            ))}
          </pre>
          <div className="ihp-tb">
            <span>
              Container<b>ZIP</b>
            </span>
            <span>
              Layers<b>PNG</b>
            </span>
            <span>
              Manifest<b>JSON</b>
            </span>
            <span>
              Format version<b>1</b>
            </span>
          </div>
        </div>
      </Split>

      <section className="ih-pad-2xl ihp-section">
        <header id="compare" className="ihp-head">
          <h2 className="ihp-h2">How the formats differ</h2>
          <p className="ihp-small">
            Three files for three jobs: a project to keep working, a .ora to
            move layers to another editor, a PNG to share the finished picture.
          </p>
        </header>
        <div
          role="table"
          aria-label="How .ihorse, .ora and PNG differ"
          className="ihp-table"
        >
          <div role="row" className="ihp-row ihp-row--head">
            <span role="columnheader">
              <span className="visually-hidden">What</span>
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
              <strong role="rowheader">{row}</strong>
              {cells.map((c, i) => (
                <span
                  role="cell"
                  key={COLUMNS[i]}
                  className={i === 0 ? "is-us" : undefined}
                >
                  {c.ok && <b className="ihp-yes">✓</b>}
                  {c.ok && !c.note && (
                    <span className="visually-hidden">Yes</span>
                  )}
                  {c.ok && c.note && " "}
                  {c.note}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="ihp-small">
          As of version 1 of the format and the editor&rsquo;s current release.
        </p>
      </section>

      <Split title="What a project keeps that a picture doesn’t">
        <p className="ihp-p">
          A project is for picking the work up again, so it keeps everything:{" "}
          <strong>hidden layers</strong>, <strong>layers faded to 0%</strong>,
          and the <strong>pixels a mask hides</strong>. The sample above has a
          layer called <em>Private notes</em> that its picture doesn&rsquo;t
          show: press its eye. Inspect the <em>Warm tone</em> mask and the
          viewer tells you how much of that layer is hidden &mdash; hidden, not
          deleted.
        </p>
        <p className="ihp-p">
          The editor says so when you save: it names what the file holds that
          the picture does not show. Send a PNG when you mean to send only the
          picture. Undo history is not saved, so nothing you took back travels
          with the file.
        </p>
      </Split>

      <Split title="Save a project">
        <ol className="ihp-steps">
          <li>
            <span className="ihp-steps__n">1</span>
            <span>
              <strong>Open Settings &rarr; Import / Export</strong> and press{" "}
              <strong>Save project</strong>. Or pick the <strong>IHORSE</strong>{" "}
              tile in the Export dialog, or Save Project in the command palette.
            </span>
          </li>
          <li>
            <span className="ihp-steps__n">2</span>
            <span>
              <strong>Read the note.</strong> If the file holds hidden layers or
              masked pixels, the editor lists them.
            </span>
          </li>
          <li>
            <span className="ihp-steps__n">3</span>
            <span>
              <strong>Keep the .ihorse.</strong> It takes your photo&rsquo;s
              name. Put it anywhere you keep files.
            </span>
          </li>
        </ol>
        <p className="ihp-p">
          To open one, drop it on the editor. It opens as a new photo in your
          gallery and never replaces the one you are working on. An opened
          project starts with a clean undo history.
        </p>
      </Split>

      <section className="ih-pad-2xl ihp-section">
        <h2 className="ihp-h2">Questions</h2>
        <div className="ihp-faq">
          {IHORSE_FAQ.map((f, i) => (
            <article className="ihp-q" key={f.q}>
              <p className="ih-num">Q{i + 1}</p>
              <h3>{f.q}</h3>
              <p>{answer(f)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ih-pad-2xl ihp-section">
        <div className="ihp-head ihp-head--baseline">
          <h2 className="ihp-h2 ihp-h2--sm">The other two formats</h2>
          <p className="ihp-small">
            Each has its own page, with a viewer that works in this tab.
          </p>
        </div>
        <div className="ihp-cards">
          <Link to="/openraster" className="ihp-card">
            <span className="ih-tab">.ora · OpenRaster</span>
            <strong>Move layers to another editor.</strong>
            <span>
              The open layered format Krita, GIMP and MyPaint share. Text
              arrives as paint.
            </span>
            <em>Open that page &rarr;</em>
          </Link>
          <Link to="/ora-to-psd" className="ihp-card">
            <span className="ih-tab">.psd · Photoshop</span>
            <strong>Hand it to someone on Photoshop.</strong>
            <span>
              Names, order, opacity, hidden layers, blend modes and positions
              kept.
            </span>
            <em>Open that page &rarr;</em>
          </Link>
          <a href={EDITOR_URL} {...external} className="ihp-card ihp-card--ink">
            <span className="ih-tab">The editor</span>
            <strong>Or just open the editor.</strong>
            <span>
              {PSD_IN_EDITOR
                ? "It reads and writes all three, on your machine."
                : "It reads and writes .ihorse and .ora, on your machine. PSD in the editor is still being built."}
            </span>
            <em>Open the editor &rarr;</em>
          </a>
        </div>
        {!PSD_IN_EDITOR && (
          <p className="ihp-small">
            Native PSD in the editor is on{" "}
            <Link to="/in-the-works">What&rsquo;s coming</Link>.
          </p>
        )}
      </section>
    </>
  );
}
