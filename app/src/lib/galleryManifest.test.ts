import { describe, expect, it } from "vitest";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { withSavedPhotos } from "./galleryManifest";

const list = (...ids: string[]) => ids.map((id) => ({ id }) as PhotoEntry);

describe("reopening a saved gallery", () => {
  it("is the saved list when nothing is open", () => {
    expect(withSavedPhotos(list("a", "b"), [])).toEqual(list("a", "b"));
  });

  it("keeps a photo imported after the list was saved", () => {
    expect(withSavedPhotos(list("a"), list("a", "b", "c"))).toEqual(list("a", "b", "c"));
  });

  it("puts an earlier session's photos before the new ones", () => {
    expect(withSavedPhotos(list("x", "y"), list("a"))).toEqual(list("x", "y", "a"));
  });
});
