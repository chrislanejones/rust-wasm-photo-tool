import { Link } from "react-router";
import { FormatNav, FormatOpening, OtherFormats, Questions, ViewerSection } from "../components/FormatPage";
import { WHAT_IS_ORA_FAQ } from "../data/openraster";

/* /what-is-ora — the two-minute answer, with a .ora open to click through.
 * The long version, with the compatibility table and the history, is
 * /openraster. */

const POINTS = [
  {
    title: "It’s a ZIP.",
    text: (
      <>
        Rename any .ora to .zip and look inside: a <code>mimetype</code> file, a <code>stack.xml</code> listing the
        layers top to bottom, one PNG per layer, a flattened <code>mergedimage.png</code>, and a thumbnail.
      </>
    ),
  },
  {
    title: "It’s open.",
    text: "The spec was proposed at the first Libre Graphics Meeting in 2006 as an alternative to PSD, and nobody owns it. That’s why the free editors agreed on it as the way to hand layered work to each other.",
  },
  {
    title: "It’s pixels only.",
    text: "Names, order, opacity, visibility, position and blend mode travel. Text, shapes and masks don’t — every app writes them as paint.",
  },
];

export default function WhatIsOra() {
  return (
    <>
      <FormatOpening
        eyebrow="Learn · File formats · OpenRaster"
        title="What is a .ora file?"
        lede="A .ora file is an OpenRaster image: a layered picture saved as a ZIP of PNGs with one XML file describing the stack. Krita, GIMP, MyPaint and Image Horse all read and write it. There’s one open below — click its layers."
        actions={[
          { label: "Open the sample", href: "#viewer" },
          { label: "The full guide", to: "/openraster" },
        ]}
      />
      <FormatNav current="ora" path="/what-is-ora" />
      <ViewerSection target="png" />

      <section className="ih-pad-2xl lf-sec">
        <h2 className="lf-h2">In two minutes</h2>
        <div className="lf-qs lf-qs--3">
          {POINTS.map((pt, i) => (
            <article className="lf-q" key={pt.title}>
              <p className="ih-num">{String(i + 1).padStart(2, "0")}</p>
              <h3>{pt.title}</h3>
              <p>{pt.text}</p>
            </article>
          ))}
        </div>
        <p>
          <Link className="cta cta--ink-outline" to="/openraster">
            The full guide: history, compatibility, round-trips &rarr;
          </Link>
        </p>
      </section>

      <Questions faq={WHAT_IS_ORA_FAQ} />
      <OtherFormats current="ora" />
    </>
  );
}
