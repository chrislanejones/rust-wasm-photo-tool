import { useState } from "react";
import { navigateTo } from "@/features/routing";
import { Link2 } from "lucide-react";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { toast } from "@/components/ui/sonner";
import { useShare } from "@/hooks/useShare";
import { useT } from "@/lib/i18n";

interface Props {
  /** Produce the flattened canvas snapshot to share (PNG). */
  exportPng: () => Promise<Blob | null>;
  canvasW: number;
  canvasH: number;
  /** Human label stored with the share (e.g. the photo filename). */
  fileName?: string;
  disabled?: boolean;
  /** Called after a link is created (e.g. to close the export dialog). */
  onShared?: () => void;
}

/** "Create share link" action for the export dialog. Uploads a read-only PNG
 *  snapshot to Convex, mints a public URL, and copies it to the clipboard.
 *  Self-contained so AppShell only has to mount it. */
export function ShareButton({
  exportPng,
  canvasW,
  canvasH,
  fileName,
  disabled,
  onShared,
}: Props) {
  const t = useT();
  const { createShare, canShare, availability } = useShare();
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (busy) return;
    if (!canShare) {
      // Say which of the three it actually is. "Sign in to create share links"
      // was shown for all of them, including to users who were signed in —
      // sending them to look for a sign-in button they had already used.
      if (availability === "online-off") {
        toast.info(t("share.toast.onlineOff"), {
          description: t("share.toast.onlineOff.body"),
          action: {
            label: t("share.toast.onlineOff.settings"),
            onClick: () => navigateTo({ kind: "settings", tab: "security" }),
          },
        });
      } else if (availability === "connecting") {
        toast.info(t("share.toast.connecting"));
      } else if (availability === "backend-rejected") {
        toast.error(t("share.toast.rejected"), {
          description: t("share.toast.rejected.body"),
        });
      } else {
        toast.info(t("share.toast.signIn"));
      }
      return;
    }
    setBusy(true);
    try {
      const blob = await exportPng();
      if (!blob) throw new Error(t("share.error.empty"));
      const { url } = await createShare({
        blob,
        canvasW,
        canvasH,
        title: fileName,
      });
      try {
        await navigator.clipboard.writeText(url);
        toast.success(t("share.toast.copied"), { description: url });
      } catch {
        // Clipboard blocked (permissions / insecure context) — surface the URL
        // so the user can still copy it by hand.
        toast.success(t("share.toast.created"), { description: url });
      }
      onShared?.();
    } catch (err) {
      toast.error(t("share.toast.failed", { error: err instanceof Error ? err.message : String(err) }));
    } finally {
      setBusy(false);
    }
  };

  return (
    // The Download dialog's action row is the tool panels' PanelActionBar
    // (Apply Crop), so this is a PanelAction beside Download and Clipboard.
    <PanelAction
      icon={Link2}
      onClick={handleClick}
      disabled={disabled || busy}
      title={
        canShare
          ? t("share.tooltip")
          : availability === "online-off"
            ? t("share.tooltip.onlineOff")
            : availability === "connecting"
            ? t("share.tooltip.connecting")
            : availability === "backend-rejected"
              ? t("share.tooltip.rejected")
              : t("share.tooltip.signIn")
      }
    >
      {busy ? t("share.button.busy") : t("share.button")}
    </PanelAction>
  );
}
