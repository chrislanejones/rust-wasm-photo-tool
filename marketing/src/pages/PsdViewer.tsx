import { FormatNav, FormatOpening, OtherFormats, Questions, SplitSection, Steps, ViewerSection } from "../components/FormatPage";
import { PSD_VIEWER_FAQ } from "../data/openraster";
import { formats } from "../i18n/en-US/formats";
import { Link } from "../i18n/Link";
import { words } from "../i18n/words";

/* /psd-viewer — View · File formats · Photoshop PSD.
 *
 * The same viewer as the .ora pages, opening its sample as a .psd and set to
 * save a PNG. The reader is lib/psd.ts: 8-bit RGB files, which is most of
 * them; anything else is refused with the reason, and what it opens but can't
 * draw exactly (adjustment layers, masks, layer styles) is listed under the
 * layers. The design offered a .ihorse save; the site has no .ihorse writer,
 * so the copy names the four it does write.
 */

export default function PsdViewer() {
  const t = words(formats);
  return (
    <>
      <FormatOpening
        eyebrow={t("eyebrow.psdView")}
        title={t("psdViewer.title")}
        lede={t("psdViewer.lede")}
        actions={[
          { label: t("open.viewer"), href: "#viewer" },
          { label: t("psdViewer.about"), to: "/ora-to-psd" },
        ]}
      />
      <FormatNav current="psd" path="/psd-viewer" />
      <ViewerSection sampleAs="psd" target="png" />

      <SplitSection title={t("howItWorks")}>
        <Steps steps={[t("psdViewer.steps.1"), t("psdViewer.steps.2"), t("psdViewer.steps.3")]} />
        <p>
          <Link className="cta cta--ink-outline" to="/ora-to-psd">
            {t("psdViewer.about.arrow")}
          </Link>
        </p>
      </SplitSection>

      <Questions faq={PSD_VIEWER_FAQ} />
      <OtherFormats current="psd" />
    </>
  );
}
