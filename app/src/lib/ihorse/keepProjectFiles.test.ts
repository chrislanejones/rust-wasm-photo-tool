// A photo that leaves the gallery forgets its file (Night 5, ADR-117 §6).
import { afterEach, describe, expect, it } from "vitest";
import { useGalleryStore } from "@/stores/useGalleryStore";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { keepProjectFiles } from "./keepProjectFiles";
import { forgetAllProjectHandles, projectHandleFor, rememberProjectHandle, type ProjectFileHandle } from "./saveTarget";

const h = (name: string) => ({ kind: "file", name }) as unknown as ProjectFileHandle;
const photo = (id: string) => ({ id }) as unknown as PhotoEntry;

afterEach(() => {
  useGalleryStore.getState().setPhotos([]);
  forgetAllProjectHandles();
});

describe("keepProjectFiles", () => {
  it("forgets the file of a deleted photo, and of every photo on Delete All, and nothing else", () => {
    useGalleryStore.getState().setPhotos([photo("a"), photo("b"), photo("c")]);
    rememberProjectHandle("a", h("A.ihorse"));
    rememberProjectHandle("b", h("B.ihorse"));
    rememberProjectHandle("c", h("C.ihorse"));
    const stop = keepProjectFiles();
    useGalleryStore.getState().setPhotos([photo("b"), photo("c"), photo("d")]);
    expect(projectHandleFor("a")).toBeUndefined();
    expect(projectHandleFor("b")?.name).toBe("B.ihorse");
    useGalleryStore.getState().setPhotos([]);
    expect(projectHandleFor("b")).toBeUndefined();
    expect(projectHandleFor("c")).toBeUndefined();
    stop();
  });

  it("forgets nothing when the gallery fills on start (a restored list keeps its ids)", () => {
    rememberProjectHandle("a", h("A.ihorse"));
    const stop = keepProjectFiles();
    useGalleryStore.getState().setPhotos([photo("a")]);
    expect(projectHandleFor("a")?.name).toBe("A.ihorse");
    stop();
  });
});
