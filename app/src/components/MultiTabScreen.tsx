// "Use Image Horse here?" — shown in a tab that another tab has taken over.
// A `ParkedScreen`, the same card as IdleScreen on purpose: both mean "this tab
// is parked, press the button to resume". "Use here" is the only way out, which
// is exactly how Google Messages handles the same situation.
import { AppWindow } from "lucide-react";
import { ParkedScreen } from "@/components/ParkedScreen";
import { useT } from "@/lib/i18n";

export function MultiTabScreen({
  open,
  onUseHere,
}: {
  open: boolean;
  onUseHere: () => void;
}) {
  const t = useT();
  return (
    <ParkedScreen
      open={open}
      icon={AppWindow}
      title={t("files.otherTab.title")}
      actionLabel={t("files.otherTab.useHere")}
      onAction={onUseHere}
    >
      {t("files.otherTab.body")}
    </ParkedScreen>
  );
}
