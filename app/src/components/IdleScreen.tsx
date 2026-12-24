// Full-screen "paused to save power" idle screen, shown after the idle timeout.
// The editor is fully covered while the browser throttles the tab; only
// "Continue" (→ wake) dismisses it, and edits are safe. A `ParkedScreen`, the
// same card MultiTabScreen shows.
import { Hourglass } from "lucide-react";
import { ParkedScreen } from "@/components/ParkedScreen";
import { useT } from "@/lib/i18n";

export function IdleScreen({
  open,
  onContinue,
}: {
  open: boolean;
  onContinue: () => void;
}) {
  const t = useT();
  return (
    <ParkedScreen
      open={open}
      icon={Hourglass}
      title={t("files.idle.title")}
      actionLabel={t("files.idle.continue")}
      onAction={onContinue}
    >
      {t("files.idle.body")}
    </ParkedScreen>
  );
}
