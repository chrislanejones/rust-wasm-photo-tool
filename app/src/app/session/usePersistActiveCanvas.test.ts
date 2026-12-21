// @vitest-environment jsdom
// When an Apply may refuse a bigger file, and when it must not (12-18-2026).
import { renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { usePersistActiveCanvas } from "./usePersistActiveCanvas";

vi.mock("stamp_tool", () => ({ default: async () => {}, encode_png_pixels_quality: () => new Uint8Array(5_000), resize_pixels: vi.fn() }));
vi.mock("@/components/ui/sonner", () => ({ toast: { info: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/codecWorkerClient", () => ({ encodeViaWorker: async (_p: Uint8Array, _w: number, _h: number, type: string) => new Blob([new Uint8Array(900)], { type }) }));
vi.mock("@/lib/dexie/originalsAdapter", () => ({ putOriginal: async () => "new-key" }));
vi.mock("@/lib/originalRefs", () => ({ deleteReplacedOriginal: async () => {} }));
vi.mock("@/lib/workingCopy", () => ({ makeThumbnailFromPixels: async () => new Blob() }));

type Photos = ReturnType<typeof useGalleryStore.getState>["photos"];
const stored = () => useGalleryStore.getState().photos[0]!;

/** Apply a 40×20 picture, 5,000 B encoded, over the given stored photo. */
async function apply(photo: { byteSize: number; originalByteSize: number; origWidth: number; origHeight: number; mimeType?: string }, alpha = 0, opts: Parameters<ReturnType<typeof usePersistActiveCanvas>>[0] = { format: "png" }) {
  useGalleryStore.setState({
    activePhotoId: "A",
    photos: [{ id: "A", name: "pic", mimeType: "image/png", originalKey: "old-key", uploadKey: "old-key", ...photo }] as unknown as Photos,
  });
  const tool = { capture_composite_excluding_background: async () => ({ rgba: new Uint8Array(40 * 20 * 4).fill(alpha), width: 40, height: 20, free: () => {} }) };
  const stamp = { toolRef: { current: tool } } as unknown as Parameters<typeof usePersistActiveCanvas>[0]["stamp"];
  const h = renderHook(() => usePersistActiveCanvas({ stamp, exportFormat: "png", quality: 50 }));
  return h.result.current(opts);
}

beforeEach(() => vi.spyOn(console, "info").mockImplementation(() => {}));

it("keeps the smaller stored file when it holds this same picture", async () => {
  expect(await apply({ byteSize: 1_000, originalByteSize: 1_000, origWidth: 40, origHeight: 20 })).toEqual({ status: "kept", newBytes: 5_000, oldBytes: 1_000 });
  expect(stored().originalKey).toBe("old-key");
});

it("replaces a new canvas's blank page, however small it was", async () => {
  expect((await apply({ byteSize: 349, originalByteSize: 0, origWidth: 40, origHeight: 20 })).status).toBe("saved");
  expect(stored()).toMatchObject({ originalKey: "new-key", byteSize: 5_000 });
});

it("replaces a stored file of another size: it is not this picture any more", async () => {
  expect((await apply({ byteSize: 1_000, originalByteSize: 1_000, origWidth: 90, origHeight: 90 })).status).toBe("saved");
  expect(stored()).toMatchObject({ byteSize: 5_000, origWidth: 40, origHeight: 20 });
});

it("saves a JPEG with its background cut away as WebP, so the cut survives", async () => {
  const jpeg = { byteSize: 1_000, originalByteSize: 1_000, origWidth: 40, origHeight: 20, mimeType: "image/jpeg" };
  await apply(jpeg, 0, { format: "jpeg" });
  expect(stored().mimeType).toBe("image/webp");
  await apply(jpeg, 0, { keepSourceEncoding: true, allowGrow: true });
  expect(stored().mimeType).toBe("image/webp");
  await apply(jpeg, 255, { format: "jpeg" });
  expect(stored().mimeType, "an ordinary JPEG stays a JPEG").toBe("image/jpeg");
});
