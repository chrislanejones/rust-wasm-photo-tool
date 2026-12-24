// The way into the full-screen gallery: the far right of the wide Gallery, and
// beside Export in the dock.
//
// SIGNED IN ONLY, free or paid. Signed out, the button is still there (so it
// can be found) and opens sign-in instead, with the title saying why. A
// keyless build has nothing to sign in to, so it draws nothing, like UserMenu.
//
// The Clerk hook is chosen once, at module load, as in app/session/useUserMode:
// Clerk's hooks throw without a provider and a keyless build renders none.
import { useClerk } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import { CLOUD_CONFIGURED } from "@/lib/cloud";
import { useT } from "@/lib/i18n";
import { useUIStore } from "@/stores/useUIStore";
import { fullscreenGalleryFeature } from "./fullscreen.feature";

function useClerkOpenSignIn(): () => void {
  const clerk = useClerk();
  return () => clerk.openSignIn();
}
const useOpenSignIn: () => (() => void) | null = CLOUD_CONFIGURED ? useClerkOpenSignIn : () => null;

export function FullscreenGalleryButton({
  onOpen,
  className,
  labelClassName,
  tile = false,
}: {
  onOpen: () => void;
  className?: string;
  labelClassName?: string;
  /** Compact's tile grid shows the label under the icon; the wide row is
   *  icon-only, so it does not push Export onto a second line. */
  tile?: boolean;
}) {
  const t = useT();
  const signedIn = useUIStore((s) => s.userMode !== "demo");
  const openSignIn = useOpenSignIn();
  if (!signedIn && !openSignIn) return null;

  const Icon = fullscreenGalleryFeature.icon;
  const title = signedIn
    ? t("gallery.fullscreen.tooltip")
    : t("gallery.fullscreen.signIn.tooltip");
  return (
    <Button
      size="default"
      onClick={signedIn ? onOpen : openSignIn!}
      title={title}
      aria-label={signedIn ? fullscreenGalleryFeature.label : t("gallery.fullscreen.signIn")}
      data-signed-in={signedIn || undefined}
      className={className}
    >
      <Icon className="h-3.5 w-3.5" />
      {tile && <span className={labelClassName}>{t("gallery.fullscreen.short")}</span>}
    </Button>
  );
}
