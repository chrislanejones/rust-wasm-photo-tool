// The way into the full-screen gallery: the far right of the wide Gallery, and
// beside Export in the dock.
//
// SIGNED IN ONLY, free or paid. Signed out, the button is there but off:
// `aria-disabled`, not `disabled`, so Tab still reaches it and the tooltip says
// why on focus as well as on hover. It never opens sign-in: a signed-out gallery is 12 photos at most, and a
// gallery button should not turn into a sign-in window. A keyless build has
// nothing to sign in to, so it draws nothing, like UserMenu.
import { Button } from "@/components/ui/button";
import { HintTooltip } from "@/components/ui/tooltip";
import { CLOUD_CONFIGURED } from "@/lib/cloud";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";
import { fullscreenGalleryFeature } from "./fullscreen.feature";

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
  if (!signedIn && !CLOUD_CONFIGURED) return null;

  const Icon = fullscreenGalleryFeature.icon;
  const button = (
    <Button
      size="default"
      onClick={() => signedIn && onOpen()}
      aria-disabled={!signedIn || undefined}
      title={signedIn ? t("gallery.fullscreen.tooltip") : undefined}
      aria-label={signedIn ? fullscreenGalleryFeature.label : t("gallery.fullscreen.signIn")}
      data-signed-in={signedIn || undefined}
      className={cn(
        !signedIn &&
          "cursor-not-allowed border-transparent bg-bg-tertiary text-text-muted hover:border-transparent hover:brightness-100",
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {tile && <span className={labelClassName}>{t("gallery.fullscreen.short")}</span>}
    </Button>
  );
  if (signedIn) return button;
  return <HintTooltip label={t("gallery.fullscreen.signIn.tooltip")}>{button}</HintTooltip>;
}
