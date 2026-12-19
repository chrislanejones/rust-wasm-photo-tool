// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useSvgSourceStore } from "@/stores/useSvgSourceStore";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { useExportActions } from "./useExportActions";

const svgZip = vi.hoisted(() => vi.fn(async () => ({ written: 1, skipped: 0 })));
vi.mock("./svgDownload", () => ({ downloadSvgZip: svgZip }));

const photos = ["a", "b", "c"].map((id) => ({ id, name: id }) as unknown as PhotoEntry);
const setup = (openPhoto = vi.fn(async (p: PhotoEntry) => {
  useGalleryStore.setState({ activePhotoId: p.id, documentPhotoId: p.id });
})) => {
  const exportZip = vi.fn(async () => {});
  const h = renderHook(() => useExportActions({ openPhoto, exportZip, toolRef: { current: null }, loadPhotoEdit: vi.fn() }));
  return { ...h.result.current, openPhoto, exportZip };
};
const tick = (...ids: string[]) => useGalleryStore.setState({ selectedIds: new Set(ids) });
const isOpen = () => useUIStore.getState().exportDialogOpen;

beforeEach(() => {
  svgZip.mockClear();
  useToolStore.setState({ activeTool: "stamp" });
  useUIStore.setState({ exportDialogOpen: false });
  useSvgSourceStore.setState({ sources: {} });
  useGalleryStore.setState({ photos, activePhotoId: "a", documentPhotoId: "a", selectedIds: new Set() });
});

it("one ticked photo that isn't open is opened first, then Export opens on it", async () => {
  tick("c");
  let land!: () => void;
  const openPhoto = vi.fn((p: PhotoEntry) => new Promise<void>((r) => {
    land = () => { useGalleryStore.setState({ activePhotoId: p.id, documentPhotoId: p.id }); r(); };
  }));
  const { openExport } = setup(openPhoto);
  const done = openExport();
  expect(openPhoto).toHaveBeenCalledWith(photos[2]);
  expect(isOpen()).toBe(false); // never over the photo that was open
  await act(async () => { land(); await done; });
  expect(isOpen()).toBe(true);
});

it("does not open Export when the ticked photo would not load, or another was picked meanwhile", async () => {
  tick("c");
  const failed = setup(vi.fn(async () => { useGalleryStore.setState({ activePhotoId: "c" }); }));
  await act(() => failed.openExport());
  expect(isOpen()).toBe(false);
  useGalleryStore.setState({ activePhotoId: "a" });
  const moved = setup(vi.fn(async () => { useGalleryStore.setState({ activePhotoId: "b", documentPhotoId: "b" }); }));
  await act(() => moved.openExport());
  expect(isOpen()).toBe(false);
});

it.each([[[]], [["a"]], [["b", "c"]], [["a", "b", "c"]]])("ticked %j: opens at once and leaves the open photo alone", async (ids) => {
  tick(...ids);
  const { openExport, openPhoto } = setup();
  await act(() => openExport());
  expect(openPhoto).not.toHaveBeenCalled();
  expect(isOpen()).toBe(true);
});

it("in Batch a tick is an Exception, so Export stays on the open photo", async () => {
  tick("c");
  useToolStore.setState({ activeTool: "emoji" });
  const { openExport, openPhoto } = setup();
  await act(() => openExport());
  expect(openPhoto).not.toHaveBeenCalled();
  expect(isOpen()).toBe(true);
});

it("opens nothing with no photos", async () => {
  useGalleryStore.setState({ photos: [], activePhotoId: null });
  const { openExport } = setup();
  await act(() => openExport());
  expect(isOpen()).toBe(false);
});

it("zips the list it is given; as SVG only when one of them is an SVG; exportAll ignores the ticks", async () => {
  const { downloadZip, exportAll, exportZip } = setup();
  await downloadZip([photos[1]!]);
  expect(exportZip).toHaveBeenLastCalledWith([photos[1]], "photos.zip");
  await downloadZip([photos[1]!], true);
  expect(exportZip).toHaveBeenCalledTimes(2);
  useSvgSourceStore.setState({ sources: { b: {} as never } });
  await downloadZip([photos[1]!], true);
  expect(svgZip).toHaveBeenLastCalledWith(expect.objectContaining({ photos: [photos[1]], filename: "svgs.zip" }));
  tick("a", "b");
  await exportAll();
  expect(exportZip).toHaveBeenLastCalledWith(photos, "photos.zip");
});
