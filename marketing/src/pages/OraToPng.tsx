import { FormatNav, FormatOpening, OtherFormats, Questions, SplitSection, Steps, ViewerSection } from "../components/FormatPage";
import { ORA_TO_PNG_FAQ } from "../data/openraster";
import { formats } from "../i18n/en-US/formats";
import { Link } from "../i18n/Link";
import { words } from "../i18n/words";

/* /ora-to-png — the viewer with PNG picked under Convert to. Same panel as
 * /openraster; the page exists because "convert ora to png" is what people
 * type. */

export default function OraToPng() {
  const t = words(formats);
  return (
    <>
      <FormatOpening
        eyebrow={t("eyebrow.oraConvert")}
        title={t("oraToPng.title")}
        lede={t("oraToPng.lede")}
        actions={[
          { label: t("open.converter"), href: "#viewer" },
          { label: t("oraToPng.about"), to: "/openraster" },
        ]}
      />
      <FormatNav current="ora" path="/ora-to-png" />
      <ViewerSection target="png" />

      <SplitSection title={t("howItWorks")}>
        <Steps steps={[t("oraToPng.steps.1"), t("oraToPng.steps.2"), t("oraToPng.steps.3")]} />
        <p>
          <Link className="cta cta--ink-outline" to="/openraster">
            {t("oraToPng.about.arrow")}
          </Link>
        </p>
      </SplitSection>

      <Questions faq={ORA_TO_PNG_FAQ} />
      <OtherFormats current="ora" />
    </>
  );
}
