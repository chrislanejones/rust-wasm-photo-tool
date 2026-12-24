// Small pieces the full-screen gallery's two views share. Kept out of
// GalleryViewer.tsx so the grid and photo views can import them without a
// cycle.
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The ✕, the same in both views: it always closes the whole viewer. */
export function CloseButton() {
  const t = useT();
  return (
    <DialogClose asChild>
      <Button size="tiny" aria-label={t("gallery.viewer.close")} title={t("dialog.close")}>
        <X className="h-4 w-4" />
      </Button>
    </DialogClose>
  );
}

/** The thin rule between header groups, as in the dock's action row. */
export function Rule() {
  return <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />;
}

/** The tick chip drawn on a photo. The dock's checkbox colors
 *  (Thumb.tsx says why): `theme-primary-foreground` is the one dark that is
 *  the same in both themes, so the chip reads on any photo in either. */
export function TickChip({ on, size = "md", className }: { on: boolean; size?: "sm" | "md"; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center rounded-md border",
        size === "sm" ? "h-4 w-4" : "h-6 w-6",
        on
          ? "border-theme-primary bg-theme-primary-foreground text-on-photo"
          : "border-on-photo/80 bg-black/45 text-transparent",
        className,
      )}
    >
      <Check className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} strokeWidth={3} />
    </span>
  );
}
