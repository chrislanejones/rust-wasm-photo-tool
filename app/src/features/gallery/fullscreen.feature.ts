// Full-screen gallery: every photo in the gallery as a grid, edge to edge;
// click one to see it on its own.
//
// One surface: the gallery's action row, at its far right. Signed in
// only (free or paid); signed out, the same button opens sign-in. The viewer
// is GalleryViewer.tsx; the button and its sign-in gate are
// FullscreenGalleryButton.tsx.
import { Maximize } from "lucide-react";
import { defineFeature } from "@/features/registry/defineFeature";
import { t } from "@/lib/i18n";

export const fullscreenGalleryFeature = defineFeature({
  id: "gallery.fullscreen",
  get label() {
    return t("gallery.fullscreen");
  },
  icon: Maximize,
  placement: {},
});
