// Pairing's mount (ADR-105), at the composition root beside CommandPalette:
// App.tsx, not AppShell, which gains nothing. It renders in both layouts and
// outlives the gallery, so a connection is not dropped with a panel.
//
//  - The computer: holds the Pair a phone dialog (Beta `pair`).
//  - The phone: starts the join when this page was opened from a QR code and
//    the online switch allows it. The phone view (MobileShell) shows it in
//    PairPhoneCard; a wider screen opened from the link gets the same card in
//    a dialog.
//  - Either: the online switch turned off ends any attempt at once.
//  - Either, once connected: the photo protocol on the channel
//    (sendController) and its dialog (PairTransferDialog).
import { useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { PairDialog } from "./PairDialog";
import { PairPhoneCard } from "./PairPhoneCard";
import { PairTransferDialog } from "./PairTransferDialog";
import { watchPairChannel } from "./sendController";
import { isPairingActive, startJoining, stopPairing } from "./pairController";
import { usePairStore } from "./pairStore";
import { usePairAvailability, usePairBeta, usePairSignaling } from "./usePair";

export function PairHost() {
  const t = useT();
  const beta = usePairBeta();
  const signaling = usePairSignaling();
  const availability = usePairAvailability(signaling);
  const invite = usePairStore((s) => s.invite);
  const bp = useBreakpoint();
  const joined = useRef<string | null>(null);

  // Photos go both ways on whatever channel is connected.
  useEffect(() => watchPairChannel(), []);

  // "Everything in your browser" switched on: nothing more goes to the server,
  // and an open connection is closed.
  useEffect(() => {
    if (availability === "online-off" && isPairingActive()) {
      stopPairing();
      joined.current = null;
    }
  }, [availability]);

  // The phone: join once per link, as soon as it is allowed.
  useEffect(() => {
    if (invite === null || availability !== "ready" || !signaling) return;
    if (joined.current === invite) return;
    joined.current = invite;
    startJoining(signaling, invite);
  }, [invite, availability, signaling]);

  return (
    <>
      {beta && <PairDialog signaling={signaling} />}
      <PairTransferDialog />
      {invite !== null && !bp.mobile && (
        <Dialog
          open
          onOpenChange={(o) => {
            if (o) return;
            stopPairing();
            usePairStore.getState().setInvite(null);
          }}
        >
          <DialogContent size="default" className="p-0">
            <DialogTitle className="sr-only">{t("files.pair.phone.title")}</DialogTitle>
            <DialogDescription className="sr-only">{t("files.pair.phone.fromCode")}</DialogDescription>
            <PairPhoneCard />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
