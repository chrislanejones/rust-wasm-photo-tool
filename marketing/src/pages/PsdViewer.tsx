import { Link } from "react-router";
import { FormatNav, FormatOpening, OtherFormats, Questions, SplitSection, Steps, ViewerSection } from "../components/FormatPage";
import { PSD_VIEWER_FAQ } from "../data/openraster";

/* /psd-viewer — View · File formats · Photoshop PSD.
 *
 * The same viewer as the .ora pages, opening its sample as a .psd and set to
 * save a PNG. The reader is lib/psd.ts: 8-bit RGB files, which is most of
 * them; anything else is refused with the reason, and what it opens but can't
 * draw exactly (adjustment layers, masks, layer styles) is listed under the
 * layers. The design offered a .ihorse save; the site has no .ihorse writer,
 * so the copy names the four it does write.
 */

const STEPS = [
  { lead: "Drop the .psd", rest: "on the panel above, or press Choose a file. Nothing is uploaded and there is nothing to install." },
  {
    lead: "Look through the layers.",
    rest: "The eye on each one turns it off, and Pulled apart lifts the stack so you can see what sits on what.",
  },
  {
    lead: "Save what you need:",
    rest: "a PNG to share, a .ora for Krita or GIMP, every layer as its own PNG, or a fresh .psd.",
  },
];

export default function PsdViewer() {
  return (
    <>
      <FormatOpening
        eyebrow="View · File formats · Photoshop PSD"
        title="Open a PSD file without Photoshop."
        lede="Drop a .psd and see its layers, hide the ones you don’t want, and save a PNG. It is read in this tab, so the file never leaves your computer."
        actions={[
          { label: "Open the viewer", href: "#viewer" },
          { label: "Everything about .psd", to: "/ora-to-psd" },
        ]}
      />
      <FormatNav current="psd" path="/psd-viewer" />
      <ViewerSection sampleAs="psd" target="png" />

      <SplitSection title="How it works">
        <Steps steps={STEPS} />
        <p>
          <Link className="cta cta--ink-outline" to="/ora-to-psd">
            Everything about .psd &rarr;
          </Link>
        </p>
      </SplitSection>

      <Questions faq={PSD_VIEWER_FAQ} />
      <OtherFormats current="psd" />
    </>
  );
}
