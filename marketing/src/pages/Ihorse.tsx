import Footer from "../components/Footer";
import OraFaq from "../components/OraFaq";
import IhorseViewer from "../components/IhorseViewer";
import NextCards from "../components/NextCards";
import { pickNextCards } from "../data/nextCards";
import { EDITOR_URL, external } from "../config";
import { IHORSE_FAQ } from "../data/ihorse";

/* /ihorse — Learn · File formats. The Image Horse project file (.ihorse).
 *
 * The /openraster page's shape, for the format that keeps what .ora cannot:
 * a viewer at the top that opens the sample project on its own, then the
 * article — what a project is, what is inside, how it compares, what it keeps
 * that a picture does not, and how to save and open one.
 *
 * The comparison is the one in the plan for the format, with "Limited" turned
 * into what actually happens, because "limited" tells a reader nothing.
 * .ora masks and overlays: app/src/lib/openraster/export.ts writes each layer
 * with get_layer_png (raw pixels, no mask, no overlay) and only the flattened
 * mergedimage.png (export_png) shows them. Matches docs/21's table.
 */

/** ✓ with a note, or just a note. */
type Cell = { ok?: boolean; note?: string };
const FORMATS = [".ihorse", ".ora", "PNG"] as const;
const COMPARE: { row: string; cells: [Cell, Cell, Cell] }[] = [
  { row: "Layers", cells: [{ ok: true }, { ok: true }, { note: "Flattened" }] },
  { row: "Hidden layers kept", cells: [{ ok: true }, { ok: true }, { note: "Dropped" }] },
  { row: "Text you can still retype", cells: [{ ok: true }, { note: "Painted into its layer" }, { note: "Painted in" }] },
  { row: "Arrows and pins you can still move", cells: [{ ok: true }, { note: "Painted into its layer" }, { note: "Painted in" }] },
  { row: "Masks", cells: [{ ok: true, note: "kept as masks" }, { note: "Left out, only in the preview" }, { note: "Applied" }] },
  { row: "Color overlays", cells: [{ ok: true, note: "kept as overlays" }, { note: "Left out, only in the preview" }, { note: "Applied" }] },
  { row: "Opens in other editors", cells: [{ note: "Image Horse only" }, { ok: true, note: "Krita, GIMP, MyPaint" }, { ok: true, note: "everything" }] },
  { row: "Good for sharing a finished picture", cells: [{ note: "Holds a preview, but send a PNG" }, { note: "Holds a preview, but send a PNG" }, { ok: true }] },
  { row: "Undo history", cells: [{ note: "Not saved" }, { note: "Not saved" }, { note: "Not saved" }] },
];

export default function Ihorse() {
  return (
    <>
      <main id="main">
        <header className="tp-head">
          <div className="tp-head__lead">
            <p className="tp-head__eyebrow">Learn · File formats</p>
            <h1 className="tp-head__title">A photo you can keep editing.</h1>
          </div>
          <div className="tp-head__side">
            <p className="tp-head__lede">
              A .ihorse is an Image Horse project: every layer, mask and color overlay, and the text, arrows and pins
              you added, still as objects. Save it on one device and pick it up on another. The sample below is a real
              project &mdash; take it apart, all in this tab, nothing uploaded.
            </p>
            <div className="tp-actions">
              <a className="tp-btn tp-btn--fill" href="#viewer">
                Explore the sample
              </a>
              <a className="tp-btn tp-btn--line" href="#compare">
                How it compares
              </a>
            </div>
          </div>
        </header>

        <section id="viewer" className="ora-wrap" aria-label="Image Horse project viewer">
          <IhorseViewer />
        </section>

        <article className="tp-board">
          <section className="ora-what">
            <h2 className="tp-board__h2">What is a .ihorse file?</h2>
            <div className="ora-what__text">
              <p className="tp-split__p">
                It is the editor&rsquo;s own save file. A PNG keeps the picture; a .ihorse keeps the work: the layers
                apart, the masks still masks, and every caption, arrow and numbered pin still an object you can select
                and change. Open it again and you are where you left off.
              </p>
              <p className="tp-split__p">
                Like a .ora, it is a ZIP of PNGs, so nothing about it is secret. What it adds is the editor&rsquo;s own
                description of each object, written by the same engine that reads it back.
              </p>
            </div>
          </section>

          <section className="tp-split">
            <div className="ora-col">
              <h2 className="tp-split__h2">What&rsquo;s inside</h2>
              <p className="tp-split__p">
                Rename one to .zip and look. <code className="ora-code">mimetype</code> comes first and uncompressed,
                as in a .ora, so a file browser can tell what it is from the first bytes.{" "}
                <code className="ora-code">project.json</code> lists the layers bottom first, and the objects on
                each.
              </p>
            </div>
            <div className="ora-col">
              <pre className="ora-pre">
                {"mimetype                  "}<span>application/vnd.imagehorse.project</span>
                {"\nproject.json              "}<span>layers, objects, masks, overlays</span>
                {"\nlayers/0.png              "}<span>one PNG per layer</span>
                {"\nlayers/1.png\nmasks/1.png               "}<span>a layer&rsquo;s mask, white shows</span>
                {"\nmergedimage.png           "}<span>the whole picture, as saved</span>
                {"\nThumbnails/thumbnail.png  "}<span>≤ 256 px preview</span>
              </pre>
              <pre className="ora-pre">
                {`{ "format": "imagehorse-project", "version": 1,
  "width": 1220, "height": 820,
  "layers": [ …,
    { "name": "Notes", "pixels": "layers/3.png",
      "texts": [{ "text": "Sunset", "font_size": 32, … }],
      "shapes": [{ "kind": 4, "x0": 600, "y0": 210, … }] } ] }`}
              </pre>
            </div>
          </section>

          <section id="compare" className="ora-trip">
            <div className="ora-trip__head">
              <h2 className="tp-board__h2">How the formats differ</h2>
              <p className="tp-split__p">
                Three files for three jobs: a project to keep working, a .ora to move layers to another editor, a PNG
                to share the finished picture.
              </p>
            </div>
            <div className="ora-table-wrap">
              <table className="ora-table">
                <thead>
                  <tr>
                    <td />
                    {FORMATS.map((f) => (
                      <th scope="col" key={f} className={f === ".ihorse" ? "is-us" : undefined}>
                        {f}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map(({ row, cells }) => (
                    <tr key={row}>
                      <th scope="row">{row}</th>
                      {cells.map((c, i) => (
                        <td key={FORMATS[i]}>
                          {c.ok && <span className="ora-mark">✓</span>}
                          {c.ok && c.note && " "}
                          {c.note}
                          {c.ok && !c.note && <span className="visually-hidden">Yes</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="ora-source">As of version 1 of the format and the editor&rsquo;s current release.</p>
          </section>

          <section className="tp-split">
            <div className="ora-col">
              <h2 className="tp-board__h2">What a project keeps that a picture doesn&rsquo;t</h2>
            </div>
            <div className="ora-col">
              <p className="tp-split__p">
                A project is for picking the work up again, so it keeps everything: <strong>hidden layers</strong>,{" "}
                <strong>layers faded to 0%</strong>, and the <strong>pixels a mask hides</strong>. The sample above has a
                layer called <em>Private notes</em> that its picture doesn&rsquo;t show: press its eye. Inspect the{" "}
                <em>Warm tone</em> mask and the viewer tells you how much of that layer is hidden &mdash; hidden, not
                deleted.
              </p>
              <p className="tp-split__p">
                The editor says so when you save: it names what the file holds that the picture does not show. Send a
                PNG when you mean to send only the picture. Undo history is not saved, so nothing you took back travels
                with the file.
              </p>
            </div>
          </section>

          <section className="tp-split">
            <div className="ora-col">
              <h2 className="tp-split__h2">Save a project</h2>
              <ol className="ora-steps">
                <li>
                  <span className="ora-steps__n">1</span>
                  <span>
                    <strong>Open Settings &rarr; Import / Export</strong> and press <strong>Save project</strong>. Or pick
                    the <strong>IHORSE</strong> tile in the Export dialog, or Save Project in the command palette.
                  </span>
                </li>
                <li>
                  <span className="ora-steps__n">2</span>
                  <span>
                    <strong>Read the note.</strong> If the file holds hidden layers or masked pixels, the editor lists
                    them.
                  </span>
                </li>
                <li>
                  <span className="ora-steps__n">3</span>
                  <span>
                    <strong>Keep the .ihorse.</strong> It takes your photo&rsquo;s name. Put it anywhere you keep files.
                  </span>
                </li>
              </ol>
            </div>
            <div className="ora-col">
              <h2 className="tp-split__h2">Open one</h2>
              <p className="tp-split__p">
                <strong>Drop it on the editor</strong>, or use Open project on the same tab. It opens as a new photo in
                your gallery and never replaces the one you are working on. The layers come back in order with their
                names, opacity and visibility, the masks and overlays come back live, and every object is selectable
                again. An opened project starts with a clean undo history.
              </p>
              <p className="tp-split__p">
                Both directions run on your machine, the same as everything else in the editor. The viewer at the top of
                this page reads the file the same way, without the engine.
              </p>
            </div>
          </section>

          <section className="tp-split">
            <h2 className="tp-board__h2">Questions</h2>
            <OraFaq faq={IHORSE_FAQ} />
          </section>
        </article>

        <NextCards cards={pickNextCards("/ihorse")} />

        <section className="tp-close">
          <div className="tp-close__text">
            <p className="tp-close__line">Close the tab. Keep the work.</p>
            <p className="tp-close__sub">Save project is in Settings &rarr; Import / Export, and in the Export dialog.</p>
          </div>
          <a className="tp-btn tp-btn--fill" href={EDITOR_URL} {...external}>
            Open the editor
          </a>
        </section>
      </main>

      <Footer line="A project keeps the work, not just the picture." />
    </>
  );
}
