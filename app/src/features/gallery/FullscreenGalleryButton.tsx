// The way into the full-screen gallery, beside Export or Share.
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
import { useUIStore } from "@/stores/useUIStore";
import { fullscreenGalleryFeature } from "./fullscreen.feature";

function useClerkOpenSignIn(): () => void {
  const clerk = useClerk();
  return () => clerk.openSignIn();
}
const useOpenSignIn: () => (() => void) | null = CLOUD_CONFIGURED ? useClerkOpenSignIn : () => null;

/** Whether the button draws at all, for a layout that counts its tiles. */
export function useFullscreenGalleryShown(): boolean {
  const signedIn = useUIStore((s) => s.userMode !== "demo");
  return signedIn || CLOUD_CONFIGURED;
}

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
  const signedIn = useUIStore((s) => s.userMode !== "demo");
  const openSignIn = useOpenSignIn();
  if (!signedIn && !openSignIn) return null;

  const Icon = fullscreenGalleryFeature.icon;
  const title = signedIn
    ? "Open the gallery full screen"
    : "Sign in to open the gallery full screen";
  return (
    <Button
      size="default"
      onClick={signedIn ? onOpen : openSignIn!}
      title={title}
      aria-label={signedIn ? fullscreenGalleryFeature.label : "Full-screen gallery: sign in to use"}
      data-signed-in={signedIn || undefined}
      className={className}
    >
      <Icon className="h-3.5 w-3.5" />
      {tile && <span className={labelClassName}>Full Screen</span>}
    </Button>
  );
}
