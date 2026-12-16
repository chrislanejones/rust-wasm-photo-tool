import { Link } from "react-router";
import { FormatNav, FormatOpening, OtherFormats, Questions, SplitSection, Steps, ViewerSection } from "../components/FormatPage";
import { ORA_TO_PNG_FAQ } from "../data/openraster";

/* /ora-to-png — the viewer with PNG picked under Convert to. Same panel as
 * /openraster; the page exists because "convert ora to png" is what people
 * type. */

const STEPS = [
  { lead: "Drop the .ora", rest: "on the panel above, or press Choose a file." },
  { lead: "Hide what you don’t want.", rest: "The eye on each layer turns it off; hidden layers stay out of the PNG." },
  {
    lead: "Press Save as PNG",
    rest: "for one flattened image with transparency kept, or pick Layers (.zip) for a zip with one PNG per layer, numbered top to bottom.",
  },
];

export default function OraToPng() {
  return (
    <>
      <FormatOpening
        eyebrow="Convert · File formats · OpenRaster"
        title="Convert .ora to PNG."
        lede="Drop a .ora and get a flattened PNG, or a zip with every layer as its own PNG. It’s converted in this tab — the file never leaves your machine."
        actions={[
          { label: "Open the converter", href: "#viewer" },
          { label: "Everything about .ora", to: "/openraster" },
        ]}
      />
      <FormatNav current="ora" path="/ora-to-png" />
      <ViewerSection target="png" />

      <SplitSection title="How it works">
        <Steps steps={STEPS} />
        <p>
          <Link className="cta cta--ink-outline" to="/openraster">
            Everything about .ora &rarr;
          </Link>
        </p>
      </SplitSection>

      <Questions faq={ORA_TO_PNG_FAQ} />
      <OtherFormats current="ora" />
    </>
  );
}
