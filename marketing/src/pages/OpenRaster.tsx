import type { CSSProperties } from "react";
import { Link } from "react-router";
import { FormatNav, FormatOpening, OtherFormats, Questions, SplitSection, Steps, ViewerSection } from "../components/FormatPage";
import { OPENRASTER_FAQ } from "../data/openraster";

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

/** ✓ with a note, or just a note. One row per thing that can go wrong between apps. */
type Cell = { ok?: boolean; note?: string };
const APPS = ["Krita", "GIMP", "MyPaint", "Image Horse"] as const;
const US = APPS.length - 1;
const COMPAT: { row: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  { row: "Opens .ora", cells: [{ ok: true }, { ok: true, note: "since 2.8" }, { ok: true, note: "native format" }, { ok: true, note: "as a new photo" }] },
  { row: "Saves .ora", cells: [{ ok: true }, { ok: true }, { ok: true }, { ok: true }] },
  { row: "Layer names, order, opacity, hidden layers", cells: [{ ok: true }, { ok: true }, { ok: true }, { ok: true }] },
  { row: "Layer groups", cells: [{ ok: true }, { ok: true }, { ok: true }, { note: "Flattened to one stack" }] },
  { row: "Blend modes", cells: [{ ok: true }, { ok: true, note: "its own modes use a gimp: prefix" }, { ok: true }, { note: "Read as normal" }] },
  {
    row: "Layers offset or smaller than the canvas",
    cells: [{ ok: true }, { ok: true }, { ok: true, note: "writes them by default" }, { note: "Placed at 0,0 — may import blank" }],
  },
];

/** What `unzip -l` shows, with a word on each entry. */
const INSIDE: [string, string][] = [
  ["mimetype", "image/openraster"],
  ["stack.xml", "the layers, in order"],
  ["data/layer0.png", "one PNG per layer"],
  ["data/layer1.png", ""],
  ["mergedimage.png", "the whole picture, flattened"],
  ["Thumbnails/thumbnail.png", "small preview"],
];
const PAD = Math.max(...INSIDE.map(([f]) => f.length)) + 4;

const YEARS: { year: string; text: string }[] = [
  {
    year: "2006",
    text: "Adobe narrows the license on the PSD specification. Krita developers Boudewijn Rempt and Cyrille Berger propose an open layered format: a ZIP of PNGs described by one XML file.",
  },
  { year: "2009", text: "MyPaint adopts .ora as its native save format, the first app to live in it day to day." },
  { year: "2010", text: "Pinta 0.4 ships support. By now Krita reads and writes it too." },
  { year: "2012", text: "GIMP 2.8 includes an OpenRaster plug-in out of the box. All three major free editors speak the format." },
  {
    year: "2013 →",
    text: "The baseline spec is versioned, 0.0.1 through 0.0.5, picking up mergedimage.png, blend modes and per-layer offsets.",
  },
  { year: "2026", text: "Image Horse reads and writes .ora entirely in the browser, with a Rust engine in a worker." },
];

const EXPORT_STEPS = [
  { lead: "Open Settings → Import / Export.", rest: "It sits beside the other export formats in the top bar." },
  {
    lead: "Press Export as .ora.",
    rest: "Every layer is written out as a PNG by the engine’s own encoder, alongside the flattened picture and a thumbnail.",
  },
  { lead: "Open it in Krita or GIMP.", rest: "The file takes your photo’s name. Text and shapes arrive painted into their layers." },
];

const p = "lf-p";
const cols = { "--cols": APPS.length } as CSSProperties;

export default function OpenRaster() {
  return (
    <>
      <FormatOpening
        eyebrow="Learn · File formats · OpenRaster"
        title="Open a .ora file in your browser."
        lede="OpenRaster is the open layered format Krita, GIMP and MyPaint share. Drop a .ora below to see every layer, hide or reorder them, and save the result as PNG, a layered PSD or a fresh .ora."
        actions={[
          { label: "Open the sample", href: "#viewer" },
          { label: "Which apps open it", href: "#compat" },
        ]}
      />
      <FormatNav current="ora" path="/openraster" />
      <ViewerSection target="psd" />

      <SplitSection title="What is an .ora file?">
        <p className={p}>
          OpenRaster is an open file format for layered images. A .ora file is a ZIP archive: one PNG for each layer,
          a short XML file that lists them in order with their names, opacity, visibility and position, and a
          flattened copy of the whole picture for anything that just wants to show it.
        </p>
        <p className={p}>
          No company owns it. That is the point: it is the format to reach for when a layered image has to leave one
          editor and arrive in another with its layers still apart.
        </p>
      </SplitSection>

      <SplitSection title="What’s inside">
        <p className={p}>
          Rename any .ora to .zip and you can open it. The one rule that trips people up: <code>mimetype</code> has to
          be the first file in the archive, stored without compression, or some editors refuse it.
        </p>
        <div className="lf-sheet lf-inside">
          <p className="ih-tab">sample.ora · unzipped</p>
          <pre>
            {INSIDE.map(([f, note], i) => (
              <span key={f}>
                {i ? "\n" : ""}
                {f.padEnd(PAD)}
                <span className="lf-dim2">{note}</span>
              </span>
            ))}
          </pre>
          <div className="lf-tb">
            <span>
              Container<b>ZIP</b>
            </span>
            <span>
              Layers<b>PNG</b>
            </span>
            <span>
              Manifest<b>XML</b>
            </span>
          </div>
        </div>
      </SplitSection>

      <section className="ih-pad-2xl lf-sec">
        <header id="compat" className="lf-sechead">
          <h2 className="lf-h2">Who reads and writes what</h2>
          <p>The format is simple; the apps aren&rsquo;t identical. This is what to expect when a file moves between them.</p>
        </header>
        <div role="table" aria-label="Who reads and writes .ora" className="lf-table">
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
              <strong role="rowheader">{row}</strong>
              {cells.map((c, i) => (
                <span role="cell" key={APPS[i]} className={i === US ? "lf-us" : undefined}>
                  {c.ok && (
                    <>
                      <b className="lf-y" aria-hidden="true">
                        ✓
                      </b>
                      <span className="visually-hidden">Yes</span>
                    </>
                  )}
                  {c.ok && c.note && " "}
                  {c.note}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="lf-small">
          Text, shapes and masks are not in the baseline format, so none of them survive a round trip as editable
          objects. Image Horse paints text and shapes into their layer and leaves masks out. To keep them editable,
          save a <Link to="/ihorse">.ihorse</Link> instead.
        </p>
      </section>

      <SplitSection title="Export a .ora from Image Horse">
        <Steps steps={EXPORT_STEPS} />
      </SplitSection>

      <section className="ih-pad-2xl lf-sec">
        <h2 className="lf-h2">Twenty years of .ora</h2>
        <ol className="lf-sheet lf-years">
          {YEARS.map((y) => (
            <li key={y.year} className="lf-year">
              <p className="ih-tab">{y.year}</p>
              <p>{y.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Questions faq={OPENRASTER_FAQ} />
      <OtherFormats current="ora" />
    </>
  );
}
