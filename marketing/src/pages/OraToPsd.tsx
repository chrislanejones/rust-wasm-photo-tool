import type { CSSProperties } from "react";
import { Link } from "react-router";
import { FormatNav, FormatOpening, OtherFormats, Questions, SplitSection, Steps, ViewerSection } from "../components/FormatPage";
import { ORA_TO_PSD_FAQ } from "../data/openraster";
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

const CARRIES: { tab: string; changed?: boolean; title: string; text: string }[] = [
  { tab: "Kept", title: "Names, order, opacity", text: "And position, and whether a layer was hidden." },
  {
    tab: "Kept",
    title: `${BLEND_COUNT} blend modes`,
    text: "The standard ones map to their Photoshop equivalents. Anything else falls back to Normal.",
  },
  { tab: "Changed", changed: true, title: "Layer groups", text: "Flattened into one stack." },
  {
    tab: "The file",
    title: "8-bit RGB, RLE-compressed",
    text: "The same shape Photoshop writes itself. Affinity, Krita, GIMP and Photopea open it too.",
  },
];

const EDITOR_STEPS = PSD_IN_EDITOR
  ? [
      {
        lead: "To open one,",
        rest: "go to Settings › Import / Export and import the .psd. It arrives as a new photo, so the one you have open is left alone.",
      },
      { lead: "To save one,", rest: "press Export, or Alt+E, and pick PSD under Layered file." },
      { lead: "Nothing is uploaded.", rest: "The file is read and written on your computer." },
    ]
  : [
      {
        lead: "To bring a PSD in,",
        rest: "open it on this page and save it as .ora, then import that in the editor from Settings › Import / Export. It arrives as a new photo.",
      },
      { lead: "To send one out,", rest: "export a .ora from the editor and convert it here: pick .psd under Convert to." },
      { lead: "Nothing is uploaded.", rest: "Both steps run on your computer." },
    ];

type Cell = { yes?: boolean; text?: string };
const KINDS = [".psd", ".ora", ".ihorse"] as const;
const JOBS: { row: string; cells: [Cell, Cell, Cell] }[] = [
  { row: "Opens in Photoshop", cells: [{ yes: true }, { text: "No" }, { text: "No" }] },
  { row: "Opens in Krita and GIMP", cells: [{ yes: true }, { yes: true }, { text: "No" }] },
  { row: "Layers, names, opacity, hidden layers", cells: [{ yes: true }, { yes: true }, { yes: true }] },
  { row: "Text and arrows still editable in Image Horse", cells: [{ text: "No" }, { text: "Painted into the layer" }, { yes: true }] },
  { row: "Nobody owns the format", cells: [{ text: "Adobe’s" }, { yes: true }, { text: "Ours, and it’s a plain ZIP" }] },
];
const cols = { "--cols": KINDS.length } as CSSProperties;

export default function OraToPsd() {
  return (
    <>
      <FormatOpening
        eyebrow="Learn · File formats · Photoshop PSD"
        title="Layers in and out of Photoshop, without Photoshop."
        lede="Drop a .psd below to see its layers, or open a .ora and get a real layered PSD back — names, order, opacity, hidden layers, blend modes and positions kept — written in this tab, never uploaded."
        actions={[
          { label: "Open the sample", href: "#viewer" },
          { label: "What carries across", href: "#carries" },
        ]}
      />
      <FormatNav current="psd" path="/ora-to-psd" />
      <ViewerSection target="psd" />

      <SplitSection title="What is a .psd file?">
        <p className="lf-p">
          It is Photoshop&rsquo;s own layered file, and the one most designers and print shops will ask you for. Unlike
          a .ora or a .ihorse it is not a ZIP: it is one binary file, laid out the way Adobe&rsquo;s specification
          describes.
        </p>
        <p className="lf-p">
          Photoshop doesn&rsquo;t open OpenRaster, and nothing but Image Horse opens a .ihorse. A PSD is how layers made
          here reach someone who works there. To look inside one without Photoshop, use the{" "}
          <Link to="/psd-viewer">PSD viewer</Link>.
        </p>
      </SplitSection>

      <section className="ih-pad-2xl lf-sec">
        <header id="carries" className="lf-sechead">
          <h2 className="lf-h2">What carries across</h2>
          <p>
            Each layer becomes a PSD layer with the same name, in the same order, at the same opacity and position,
            hidden if it was hidden.
          </p>
        </header>
        <div className="lf-qs lf-qs--4">
          {CARRIES.map((c) => (
            <article className="lf-q" key={c.title}>
              <p className={c.changed ? "ih-tab ih-tab--srv" : "ih-tab"}>{c.tab}</p>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </article>
          ))}
        </div>
      </section>

      <SplitSection title={PSD_IN_EDITOR ? "In the editor, PSD is built in" : "In the editor, PSD is still being built"}>
        <p className="lf-p">
          {PSD_IN_EDITOR
            ? "There is nothing to add and nothing to switch on. Image Horse opens a .psd as a new photo with its layers, and saves your project as a layered .psd, all in the browser tab."
            : "Opening and saving a .psd inside the editor is planned, not shipped. Until it is, the way across is .ora, which the editor already reads and writes, and this page, which turns one into the other."}
        </p>
        <Steps steps={EDITOR_STEPS} />
        {!PSD_IN_EDITOR && (
          <p>
            <Link className="cta cta--ink-outline" to="/in-the-works">
              See what&rsquo;s coming &rarr;
            </Link>
          </p>
        )}
      </SplitSection>

      <section className="ih-pad-2xl lf-sec">
        <h2 className="lf-h2">Which file for which job</h2>
        <div role="table" aria-label="Which file for which job" className="lf-table">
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
              <strong role="rowheader">{row}</strong>
              {cells.map((c, i) => (
                <span role="cell" key={KINDS[i]} className={i === 0 ? "lf-us" : undefined}>
                  {c.yes ? (
                    <>
                      <b className="lf-y" aria-hidden="true">
                        ✓
                      </b>
                      <span className="visually-hidden">Yes</span>
                    </>
                  ) : (
                    c.text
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
