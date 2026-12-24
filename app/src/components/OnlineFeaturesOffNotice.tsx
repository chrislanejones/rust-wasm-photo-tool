// Shown in a panel whose actions send the image to a server, while the
// "Everything in your browser" switch is on. One copy for every such panel
// (Enhance › AI, OCR), so the reason and the way out read the same everywhere.
// It points at Settings › Security because that page explains the switch in
// full; the New dialog carries the same switch.
import { CloudOff } from "lucide-react";
import { navigateTo } from "@/features/routing";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

export function OnlineFeaturesOffNotice({ what }: { what: string }) {
  const t = useT();
  return (
    <div className="flex items-start gap-2 rounded-lg border border-border bg-bg-tertiary p-3">
      <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" aria-hidden />
      <div className="space-y-1.5">
        <p className="text-2xs leading-relaxed text-text-secondary">
          {t("files.onlineOff.body", { what })}
        </p>
        <Button
          variant="link"
          onClick={() => navigateTo({ kind: "settings", tab: "security" })}
          className="text-2xs font-semibold text-text-primary hover:text-theme-primary"
        >
          {t("files.onlineOff.open")}
        </Button>
      </div>
    </div>
  );
}
