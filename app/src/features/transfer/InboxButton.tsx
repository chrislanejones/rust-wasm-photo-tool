// The gallery header's Inbox button (ADR-102): shown only when photos from the
// phone are waiting, with their count. Opens the dialog TransferHost holds, so
// it shows only while a host is mounted to hold it.
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useTransferStore } from "./transferStore";
import { useInboxItems } from "./useInbox";

export function InboxButton({ labelClassName, className }: { labelClassName?: string; className?: string }) {
  const t = useT();
  const count = useInboxItems().length;
  const hosted = useTransferStore((s) => s.addPhotos !== null);
  const open = useTransferStore((s) => s.setInboxOpen);
  if (count === 0 || !hosted) return null;
  const name = t("files.transfer.inbox.button", { count });
  return (
    <Button size="default" onClick={() => open(true)} title={name} aria-label={name} className={className} data-testid="inbox-button">
      <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
      <span className={labelClassName}>{t("files.transfer.inbox.title")}</span>
      {/* -my-0.5: the 16px pill takes the icon's 12px of the row, so icon-only
          this button is as tall as Export, not 4px taller. */}
      <span
        aria-hidden="true"
        data-testid="inbox-count"
        className="-my-0.5 rounded-full bg-theme-primary-foreground px-1.5 text-2xs font-semibold leading-4 text-on-photo"
      >
        {count}
      </span>
    </Button>
  );
}
