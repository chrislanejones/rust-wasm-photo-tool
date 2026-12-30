import { PanelLeft } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useT } from "@/lib/i18n";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Heads-up shown when the window is snapped or small (≤ BP_COMPACT, 1275px) but above the
 * mobile floor — the range where the compact "dock" layout takes over. This is
 * the COMPACT version: full editing, laid out for a window snapped to half the
 * screen (Win+←/→ / split-screen) — the left icon rail + sliding panel. It was
 * once called the "tablet version", but its real audience is snapped desktop
 * windows. A dismissible nudge built on the shared Dialog primitives; re-arms
 * if the window grows wide and is snapped narrow again (AppShell resets the
 * dismissed flag).
 */
export function CompactVersionNotice({ open, onOpenChange }: Props) {
  const t = useT();
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("notice.compact.title")}
      titleIcon={PanelLeft}
      confirmLabel={t("notice.compact.confirm")}
      onConfirm={() => onOpenChange(false)}
    >
      {t("notice.compact.body")}
    </ConfirmDialog>
  );
}
