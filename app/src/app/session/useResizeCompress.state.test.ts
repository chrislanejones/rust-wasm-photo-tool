// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useUIStore } from "@/stores/useUIStore";
import { encodeForApply } from "@/lib/applyEncode";
import { useResizeCompress } from "./useResizeCompress";
const resizePixels = vi.hoisted(() => vi.fn((_p: Uint8Array, _w: number, _h: number, w: number, h: number) => new Uint8Array(w * h * 4)));
vi.mock('stamp_tool', () => ({ default: async () => {}, resize_pixels_filter: resizePixels, encode_png_pixels_quality: (_p: Uint8Array, w: number, h: number) => new Uint8Array(w * h) }));
vi.mock('@/lib/applyEncode', async (original) => {
  const real = await original<typeof import('@/lib/applyEncode')>();
  return { ...real, encodeForApply: vi.fn(real.encodeForApply) };
});
vi.mock('@/components/ui/sonner', () => ({ toast: { info: vi.fn() } }));
beforeEach(() => {
  useGalleryStore.setState({ activePhotoId: 'A', documentPhotoId: 'A', documentRevision: 1, photos: [{ id: 'A', mimeType: 'image/png' }] as ReturnType<typeof useGalleryStore.getState>['photos'] });
  useUIStore.setState({ isImageLoading: false });
});
function setup() {
  const tool = { push_compress_marker: vi.fn(), set_export_quality: vi.fn() };
  const stamp = { state: { width: 256, height: 256, undoCount: 0, redoCount: 0 }, toolRef: { current: tool }, resizeWithFilter: vi.fn(), syncState: vi.fn(async () => {}) };
  const persist = vi.fn(async () => ({ status: 'saved' }));
  const props = { stamp, photoBounds: null, quality: 60, activePhotoId: 'A', persistActiveCanvas: persist, setHasBeenModified: vi.fn(), setModifiedPhotos: vi.fn() } as unknown as Parameters<typeof useResizeCompress>[0];
  return { ...renderHook(() => useResizeCompress(props)), tool, stamp, persist };
}
it('guards programmatic Apply calls while the wrong document is loaded', async () => {
  const h = setup();
  act(() => { useGalleryStore.setState({ activePhotoId: 'B' }); });
  expect(await h.result.current.applyCompression(256, 256, 3)).toBe(false);
  expect(await h.result.current.applyResizeOnly(128, 128, 3)).toBe(false);
  expect(h.tool.push_compress_marker).not.toHaveBeenCalled();
  expect(h.stamp.resizeWithFilter).not.toHaveBeenCalled();
});
it('commits the displayed PNG quality as one undoable setting', async () => {
  const h = setup();
  expect(await h.result.current.applyCompression(256, 256, 3)).toBe(true);
  expect(h.tool.push_compress_marker).toHaveBeenCalledWith(60);
  expect(h.stamp.syncState).toHaveBeenCalledOnce();
});
it('combined resize and compression retain the displayed quality in the resized snapshot', async () => {
  const h = setup();
  expect(await h.result.current.applyCompression(128, 128, 3)).toBe(true);
  expect(h.tool.set_export_quality).toHaveBeenCalledWith(60);
  expect(h.tool.push_compress_marker).not.toHaveBeenCalled();
});
it('a save finishing after a switch cannot change the incoming document quality', async () => {
  const h = setup();
  let resolve!: (v: { status: string }) => void;
  h.persist.mockReturnValue(new Promise(res => { resolve = res; }));
  const pending = h.result.current.applyCompression(128, 128, 3);
  act(() => { useGalleryStore.setState({ activePhotoId: 'B', documentPhotoId: 'B', documentRevision: 2 }); });
  resolve({ status: 'saved' });
  expect(await pending).toBe(false);
  expect(h.tool.set_export_quality).not.toHaveBeenCalled();
});

it('weighs the picture itself, never one stretched to the page, until a new size is typed', async () => {
  const h = setup();
  Object.assign(h.tool, { capture_composite_excluding_background: async () => ({ rgba: new Uint8Array(40 * 20 * 4), width: 40, height: 20, free: () => {} }) });
  const req = { filter: 3, exportFormat: 'png' as const, quality: 60, keepSourceEncoding: false, format: 'png' as const };
  // The panel still shows the 256×256 page; the picture on it is 40×20.
  expect((await h.result.current.measureApply({ w: 256, h: 256, ...req }))?.bytes).toBe(40 * 20);
  expect(resizePixels).not.toHaveBeenCalled();
  expect((await h.result.current.measureApply({ w: 128, h: 128, ...req }))?.bytes).toBe(128 * 128);
});

it('weighs a see-through JPEG photo as the WebP Apply saves, and an opaque one as JPEG', async () => {
  useGalleryStore.setState({ photos: [{ id: 'A', mimeType: 'image/jpeg' }] as ReturnType<typeof useGalleryStore.getState>['photos'] });
  const req = { w: 256, h: 256, filter: 3, exportFormat: 'jpeg' as const, quality: 60, keepSourceEncoding: false, format: 'jpeg' as const };
  for (const [alpha, format] of [[0, 'webp'], [255, 'jpeg']] as const) {
    const h = setup();
    Object.assign(h.tool, { capture_composite_excluding_background: async () => ({ rgba: new Uint8Array(4 * 4 * 4).fill(alpha), width: 4, height: 4, free: () => {} }) });
    vi.mocked(encodeForApply).mockResolvedValueOnce({ blob: new Blob(['x']), storedQuality: 60, format, kept: false });
    await h.result.current.measureApply(req);
    expect(vi.mocked(encodeForApply).mock.lastCall![3].format).toBe(format);
    h.unmount();
  }
});
