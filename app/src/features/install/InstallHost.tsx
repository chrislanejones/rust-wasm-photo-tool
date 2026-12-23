// The one offer to install Image Horse (ADR-123, question 2 (a)). Mounted in
// App.tsx beside the other hosts, and renders nothing: the note is a toast.
// When it may come is lib/pwa/installPrompt.ts; this adds only what depends on
// the screen: never on a phone's width, never over an open dialog, and not over
// the splash or Resume, but once a photo is open.
import { useEffect } from "react";
import { toast } from "@/components/ui/sonner";
import { BP_MOBILE } from "@/lib/layout";
import { install, mayOfferInstall, noteEditSaved, noteOffered, subscribeInstall } from "@/lib/pwa/installPrompt";
import { onEditSaved } from "@/lib/saveStatus";
import { useGalleryStore } from "@/stores/useGalleryStore";

/** How often to look again while something is in the way. */
const RETRY_MS = 1000;

const inTheWay = () =>
  window.innerWidth < BP_MOBILE ||
  useGalleryStore.getState().documentPhotoId === null ||
  document.querySelector('[aria-modal="true"]') !== null;

export function InstallHost() {
  useEffect(() => {
    let timer: number | undefined;
    const consider = () => {
      window.clearTimeout(timer);
      if (!mayOfferInstall()) return;
      if (inTheWay()) {
        timer = window.setTimeout(consider, RETRY_MS);
        return;
      }
      noteOffered();
      toast("Install Image Horse as an app?", {
        id: "install-offer",
        duration: Infinity,
        action: { label: "Install", onClick: install },
        cancel: { label: "Not now", onClick: () => {} },
      });
    };
    const offInstall = subscribeInstall(consider);
    const offSaved = onEditSaved(noteEditSaved);
    consider();
    return () => {
      window.clearTimeout(timer);
      offInstall();
      offSaved();
    };
  }, []);
  return null;
}
