import { beforeEach, describe, expect, it, vi } from "vitest";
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

// 12-24: an import saved before start-up had read the saved list replaced it,
// and an earlier session's photos were gone after a reload.
describe("saving before the earlier gallery has been reopened", () => {
  let store: typeof import("./galleryManifest");
  const ids = async () => (await store.loadGalleryManifest())?.photos.map((p) => p.id) ?? null;
  /** A new page: same storage, new module. */
  const newPage = async () => {
    vi.resetModules();
    store = await import("./galleryManifest");
  };

  beforeEach(async () => {
    await newPage();
    await store.clearGalleryManifest();
    await newPage();
    await store.saveGalleryManifest(list("x", "y"), "x");
    await newPage();
  });

  it("keeps the earlier photos, however many saves come first", async () => {
    await Promise.all([store.saveGalleryManifest(list("a"), "a"), store.saveGalleryManifest(list("a", "b"), "a")]);
    expect(await ids()).toEqual(["x", "y", "a", "b"]);
  });

  it("does not bring back a new photo removed before the reopen", async () => {
    await store.saveGalleryManifest(list("a", "b"), "a");
    await store.saveGalleryManifest(list("b"), "b");
    expect(await ids()).toEqual(["x", "y", "b"]);
  });

  it("saves exactly what is open once the earlier photos are", async () => {
    await store.saveGalleryManifest(list("a"), "a");
    await store.saveGalleryManifest(list("x", "y", "a"), "a");
    await store.saveGalleryManifest(list("y", "a"), "a");
    expect(await ids()).toEqual(["y", "a"]);
  });

  it("lets the earlier gallery go when the user starts fresh", async () => {
    await store.saveGalleryManifest(list("a"), "a");
    store.declineSavedGallery();
    await store.saveGalleryManifest(list("a", "b"), "a");
    expect(await ids()).toEqual(["a", "b"]);
  });

  it("stays empty after Delete all", async () => {
    await store.clearGalleryManifest();
    expect(await ids()).toBeNull();
    await store.saveGalleryManifest(list("a"), "a");
    expect(await ids()).toEqual(["a"]);
  });
});
