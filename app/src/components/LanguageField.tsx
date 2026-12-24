// The Language row: Settings › General and the phone's Settings sheet.
import { useId } from "react";
import { Languages } from "lucide-react";
import { PaneHeading } from "@/components/ui/pane-heading";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { BadgeES, FlagFR, FlagUK, FlagUS } from "@/components/icons/flags";
import { useT } from "@/lib/i18n";
import { FINISHED_LOCALES, LOCALE_NAMES, type LanguageChoice } from "../../../shared/i18n/locales";

/** Decoration beside the language's own name. */
const FLAGS = { "en-US": FlagUS, "en-GB": FlagUK, es: BadgeES, fr: FlagFR };

interface LanguageFieldProps {
  value: LanguageChoice;
  onChange: (next: LanguageChoice) => void;
}

export function LanguageField({ value, onChange }: LanguageFieldProps) {
  const t = useT();
  const id = useId();
  return (
    <>
      <PaneHeading id={id} title={t("settings.general.language.title")}>
        {t("settings.general.language.body")}
      </PaneHeading>
      <ToggleButtonGroup
        fill
        // As many to a row as fit: five languages outgrow one row everywhere.
        className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]"
        mode="select"
        aria-labelledby={id}
        items={(["auto", ...FINISHED_LOCALES] as const).map((choice) => ({
          key: choice,
          icon: choice === "auto" ? Languages : FLAGS[choice],
          label: choice === "auto" ? t("settings.general.language.auto") : LOCALE_NAMES[choice],
          active: value === choice,
          onToggle: () => onChange(choice),
        }))}
      />
    </>
  );
}
