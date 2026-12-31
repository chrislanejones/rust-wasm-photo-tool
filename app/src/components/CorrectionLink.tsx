// "Send a correction": the website's Contact page, in the language on screen,
// with what the person was looking at filled in. English has nothing to
// correct, so its link is the plain Contact page.
import { useLocale, useT } from "@/lib/i18n";
import { correctionHash, type Correction } from "../../../shared/i18n/correction";
import { BETA_LOCALES } from "../../../shared/i18n/locales";

export function CorrectionLink({ about, children }: { about: Correction; children: string }) {
  const t = useT();
  const beta = BETA_LOCALES.includes(useLocale());
  return (
    <a
      href={t("settings.general.language.contactUrl") + (beta ? correctionHash(about) : "")}
      target="_blank"
      rel="noreferrer noopener"
      className="underline hover:text-text-primary"
    >
      {children}
    </a>
  );
}
