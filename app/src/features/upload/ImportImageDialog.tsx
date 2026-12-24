import type { CSSProperties } from "react";
import { Images, Layers } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "@/components/ui/dialog";
import { ActionTile } from "@/components/ui/action-tile";
import { DecodedImage } from "@/components/ui/decoded-image";
import { RichText } from "@/components/ui/rich-text";
import { useT } from "@/lib/i18n";

/** The preview's tallest edge; matches the old `<img>` cap. */
const PREVIEW_MAX_H = 200;

/**
 * The box the preview settles into, worked out from the size the import
 * already decoded: as tall as `PREVIEW_MAX_H` allows, never wider than the
 * photo, and the dialog's width can still shrink it (`max-width: 100%` keeps
 * the ratio through `aspect-ratio`). Reserving it up front is what stops the
 * frame collapsing to its padding and then growing when the `<img>` arrives.
 * Unknown dimensions get a square.
 *
 * The width is `min(<px>, 100%)`, not a bare pixel width. The dialog lays its
 * content out as a grid, and a fixed width becomes that column's minimum: a
 * 3759×1304 screenshot asked for 577 px in a 512 px dialog and pushed Close and
 * "Add Image to Gallery" off its right edge (10-15-2026). The percentage takes
 * the box out of the column's minimum, so the dialog's width wins.
 */
function importPreviewBox(w: number, h: number): CSSProperties {
  if (!(w > 0 && h > 0)) return { width: fitWidth(PREVIEW_MAX_H), aspectRatio: "1 / 1" };
  return {
    width: fitWidth(Math.min(w, (PREVIEW_MAX_H * w) / h)),
    aspectRatio: `${w} / ${h}`,
  };
}

const fitWidth = (px: number) => `min(${px}px, 100%)`;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Object URL of the dropped / pasted image, for the preview thumbnail. */
  previewUrl: string | null;
  width: number;
  height: number;
  /** Whether the user's tier can use layers (logged-in or paid). */
  canUseLayers: boolean;
  /** Whether an image is currently open (the layer actions need one). */
  hasActivePhoto: boolean;
  onNewLayer: () => void;
  onAddToGallery: () => void;
}

/**
 * Choice dialog shown after an image is dropped or pasted into the app. Mirrors
 * the Download dialog exactly — same Dialog primitives, the same stacked
 * `ActionTile` footer, matching header/body/footer structure — and asks where
 * the image should go: its own new layer, or a new gallery image. The layer
 * action is gated by tier (login/paid) and by having an image open; a disabled
 * tile explains why via its tooltip.
 *
 * There used to be a third tile, "Merge into layer", which baked the image
 * straight into the current layer's pixels. It was destructive, confusing next
 * to "Add to Layer", and froze up on big images, so it was removed: a new
 * layer is the one way onto the canvas (Chris, 10-14-2026).
 */
export function ImportImageDialog({
  open,
  onOpenChange,
  previewUrl,
  width,
  height,
  canUseLayers,
  hasActivePhoto,
  onNewLayer,
  onAddToGallery,
}: Props) {
  const t = useT();
  const newLayerTitle = !hasActivePhoto
    ? t("upload.import.layer.tooltip.noPhoto")
    : !canUseLayers
      ? t("upload.import.layer.tooltip.logIn")
      : t("upload.import.layer.tooltip");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("upload.import.title")}</DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <DialogDescription>
            <RichText
              text={hasActivePhoto ? t("upload.import.body") : t("upload.import.body.noPhoto")}
              tags={{ b: (text) => <strong className="font-semibold text-text-secondary">{text}</strong> }}
            />
          </DialogDescription>

          {previewUrl && (
            <div className="import-preview">
              <span
                className="import-preview-box"
                style={importPreviewBox(width, height)}
                data-testid="import-preview-box"
              >
                <DecodedImage
                  key={previewUrl}
                  source={previewUrl}
                  alt={t("upload.import.preview")}
                  className="size-full object-contain"
                  fallback={
                    <span className="flex size-full items-center justify-center bg-bg-elevated text-xs text-text-secondary">
                      {t("upload.import.preview.none")}
                    </span>
                  }
                />
              </span>
              {width > 0 && height > 0 && (
                <span className="import-preview-dims">
                  {width} × {height}
                </span>
              )}
            </div>
          )}
        </DialogBody>

        <DialogFooter className="flex-row gap-2">
          <ActionTile
            icon={Layers}
            label={t("upload.import.layer")}
            disabled={!canUseLayers || !hasActivePhoto}
            title={newLayerTitle}
            onClick={onNewLayer}
          />
          <ActionTile
            icon={Images}
            label={t("upload.import.gallery")}
            title={t("upload.import.gallery.tooltip")}
            onClick={onAddToGallery}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
