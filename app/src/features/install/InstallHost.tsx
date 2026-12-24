// The one offer to install Image Horse (ADR-123, question 2 (a)). Mounted in
// App.tsx beside the other hosts, and renders nothing: the note is a toast.
// When it may come is lib/pwa/installPrompt.ts; this adds only what depends on
// the screen: never on a phone's width, never over an open dialog, and not over
// the splash or Resume, but once a photo is open. When one of those turns up
// later, or the app is installed another way, the note goes; it is spent.
import { useEffect } from "react";
import { toast } from "@/components/ui/sonner";
import { t } from "@/lib/i18n";
import { BP_MOBILE } from "@/lib/layout";
import { canInstall, install, mayOfferInstall, noteEditSaved, noteOffered, subscribeInstall } from "@/lib/pwa/installPrompt";
import { onEditSaved } from "@/lib/saveStatus";
import { useGalleryStore } from "@/stores/useGalleryStore";

/** How often to look again while something is in the way. */
const RETRY_MS = 1000;
const NOTE = "install-offer";

/** Both: `documentPhotoId` is null until a photo's pixels are in, and keeps the
 *  old id after the last photo is removed, which clears `activePhotoId`. */
const noPhotoOpen = () => {
  const { activePhotoId, documentPhotoId } = useGalleryStore.getState();
  return activePhotoId === null || documentPhotoId === null;
};

const inTheWay = () =>
  window.innerWidth < BP_MOBILE ||
  noPhotoOpen() ||
  document.querySelector('[aria-modal="true"]') !== null;

export function InstallHost() {
  useEffect(() => {
    let timer: number | undefined;
    let showing = false;
    const answered = () => { showing = false; };
    const consider = () => {
      window.clearTimeout(timer);
      if (showing) {
        if (canInstall() && !inTheWay()) {
          timer = window.setTimeout(consider, RETRY_MS);
          return;
        }
        showing = false;
        toast.dismiss(NOTE);
      }
      if (!mayOfferInstall()) return;
      if (inTheWay()) {
        timer = window.setTimeout(consider, RETRY_MS);
        return;
      }
      if (!noteOffered()) return;
      showing = true;
      toast(t("toast.install.offer"), {
        id: NOTE,
        duration: Infinity,
        action: { label: t("toast.install.yes"), onClick: install },
        cancel: { label: t("toast.install.notNow"), onClick: answered },
        onDismiss: answered,
      });
      timer = window.setTimeout(consider, RETRY_MS);
    };
    const offInstall = subscribeInstall(consider);
    const offSaved = onEditSaved(noteEditSaved);
    consider();
    return () => {
      window.clearTimeout(timer);
      if (showing) toast.dismiss(NOTE);
      offInstall();
      offSaved();
    };
  }, []);
  return null;
}
