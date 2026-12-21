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
const toastInfo = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/sonner", async (orig) => {
  const real = await orig<typeof import("@/components/ui/sonner")>();
  return { ...real, toast: Object.assign((...a: unknown[]) => toastInfo(...a), real.toast, { info: toastInfo }) };
});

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
  toastInfo.mockClear();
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

// ── The dialog names the photo the gallery says is open, and its single-image
// actions (Download, Clipboard, Share, layered formats) read the engine. The
// two must be the same photo, when Export opens and for as long as it is open.

it("Export again after the ticked photo failed to load retries it; still failing, Export stays shut", async () => {
  tick("c");
  // The failed switch: the gallery says c, the engine still holds a.
  useGalleryStore.setState({ activePhotoId: "c", documentPhotoId: "a" });
  const failing = setup(vi.fn(async () => {}));
  await act(() => failing.openExport());
  expect(failing.openPhoto).toHaveBeenCalledWith(photos[2]);
  expect(isOpen()).toBe(false);
  // The retry lands: now Export opens on c.
  const landing = setup();
  await act(() => landing.openExport());
  expect(landing.openPhoto).toHaveBeenCalledWith(photos[2]);
  expect(isOpen()).toBe(true);
});

it("nothing ticked during a failed switch: the open photo is retried, not exported under the other's name", async () => {
  useGalleryStore.setState({ activePhotoId: "b", documentPhotoId: "a" });
  const failing = setup(vi.fn(async () => {}));
  await act(() => failing.openExport());
  expect(failing.openPhoto).toHaveBeenCalledWith(photos[1]);
  expect(isOpen()).toBe(false);
  const landing = setup();
  await act(() => landing.openExport());
  expect(isOpen()).toBe(true);
});

it("a single-image Export closes, and says why, when another photo replaces the open one", async () => {
  const { openExport } = setup();
  await act(() => openExport());
  expect(isOpen()).toBe(true);
  // An import that was already pending lands and becomes the open photo.
  act(() => {
    useGalleryStore.setState({ activePhotoId: "b" });
  });
  expect(isOpen()).toBe(false);
  expect(toastInfo).toHaveBeenCalledWith(expect.stringMatching(/open photo changed/i));
});

it("a ticked photo's Export closes when the canvas moves to another photo, even before it has loaded", async () => {
  tick("c");
  const { openExport } = setup();
  await act(() => openExport());
  expect(isOpen()).toBe(true);
  act(() => {
    useGalleryStore.setState({ documentPhotoId: "a" });
  });
  expect(isOpen()).toBe(false);
});

it("a ZIP of ticked photos does not depend on the open photo, so a switch leaves it open", async () => {
  tick("b", "c");
  const { openExport } = setup();
  await act(() => openExport());
  act(() => {
    useGalleryStore.setState({ activePhotoId: "b", documentPhotoId: "b" });
  });
  expect(isOpen()).toBe(true);
});

it("closing Export ends the watch: a later switch does not touch the dialog or toast", async () => {
  const { openExport } = setup();
  await act(() => openExport());
  act(() => {
    useUIStore.getState().setExportDialogOpen(false);
  });
  toastInfo.mockClear();
  act(() => {
    useGalleryStore.setState({ activePhotoId: "b", documentPhotoId: "b" });
  });
  expect(toastInfo).not.toHaveBeenCalled();
});
