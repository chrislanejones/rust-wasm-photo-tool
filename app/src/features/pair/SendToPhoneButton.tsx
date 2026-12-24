// The gallery's "Send to phone" (ADR-105, "Sending"), beside Pair a phone.
// Only while a phone is connected. Sends the selected photos' stored
// ORIGINALS, or the open photo with nothing selected; edits are not included
// (the dialog says so). A send that would carry none says why.
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useT } from "@/lib/i18n";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { usePairStore } from "./pairStore";
import { sendGalleryPhotos } from "./sendController";
import { usePairSendStore } from "./sendStore";

export function SendToPhoneButton({ labelClassName, className }: { labelClassName?: string; className?: string }) {
  const t = useT();
  const connected = usePairStore((s) => s.role === "computer" && s.status === "connected");
  const moving = usePairSendStore((s) => s.view !== null && s.view.phase !== "ended");
  const selected = useGalleryStore((s) => s.selectedIds.size);
  if (!connected) return null;
  const name = selected > 1 ? t("files.pair.send.some", { number: selected }) : t("files.pair.send");
  return (
    <Button
      size="default"
      className={className}
      disabled={moving}
      title={selected > 1 ? t("files.pair.send.some.title", { number: selected }) : t("files.pair.send.title")}
      aria-label={name}
      data-testid="pair-send-to-phone"
      onClick={() => {
        void sendGalleryPhotos().then((refused) => {
          if (refused.length && !usePairSendStore.getState().view) {
            toast.error(t("toast.pair.nothingSent", { name: refused[0]!.name, reason: refused[0]!.reason }));
          }
        });
      }}
    >
      <Send className="h-3.5 w-3.5" aria-hidden="true" />
      <span className={labelClassName}>{name}</span>
    </Button>
  );
}
