// @vitest-environment jsdom
//
// Export › "Under N KB" in the dialog, with a fake encoder (q × 1,000 bytes):
// off by default and the plain Download untouched; on, Download waits for a
// measurement, then writes THE MEASURED BLOB (no second encode); a miss
// blocks Download and offers a limit it meets; bad input blocks too; the row
// is left out where it cannot apply; stale searches never land.
import type { ComponentProps } from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());
import { TooltipProvider } from "@/components/ui/tooltip";
import { DownloadDialog } from "./DownloadDialog";
import type { ExportSizeLimitWiring } from "./ExportSizeLimit";
import { useExportLimitStore } from "@/stores/useExportLimitStore";
import { useZipRecipeStore } from "@/stores/useZipRecipeStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { DownloadFormatOption } from "@/app/session/useDownloadFormat";

const FORMATS: DownloadFormatOption[] = [
  { value: "jpeg", label: "JPEG", hint: "Small · no transparency" },
  { value: "png", label: "PNG", hint: "Lossless · transparency" },
  { value: "webp", label: "WebP", hint: "Small · transparency" },
  { value: "avif", label: "AVIF", hint: "Smallest · modern" },
  { value: "ora", label: "ORA", hint: "Krita · GIMP" },
];

const GALLERY = useGalleryStore.getState();
afterEach(() => {
  useExportLimitStore.setState({ enabled: false, text: "150", status: "idle", outcome: null });
  useGalleryStore.setState({ photos: GALLERY.photos, activePhotoId: GALLERY.activePhotoId });
});

function wiring(over: Partial<ExportSizeLimitWiring> = {}, mime = "image/webp") {
  const encoded: number[] = [];
  const w: ExportSizeLimitWiring = {
    format: "webp",
    maxQuality: 80,
    docKey: "doc-1",
    prepare: vi.fn(async () => ({
      width: 10,
      height: 10,
      rgba: new Uint8Array(400),
      encode: async (q: number) => {
        encoded.push(q);
        return new Blob([new Uint8Array(q * 1000)], { type: mime });
      },
      finalize: async (b: Blob) => b,
    })),
    onResize: vi.fn(),
    download: vi.fn(),
    ...over,
  };
  return { w, encoded };
}

function renderDialog(over: Partial<ComponentProps<typeof DownloadDialog>> = {}) {
  const props: ComponentProps<typeof DownloadDialog> = {
    open: true,
    onOpenChange: vi.fn(),
    photoCount: 3,
    formats: FORMATS,
    pluginFormats: [],
    format: "webp",
    onFormatChange: vi.fn(),
    fileName: { value: "", defaultStem: "photo-revised", onChange: vi.fn() },
    ext: ".webp",
    downloadLabel: "Download WebP",
    onDownload: vi.fn(),
    shareAction: <button type="button">Share link</button>,
    onCopy: vi.fn(),
    onDownloadAll: vi.fn(),
    zipFormat: "webp",
    zipLabel: "WebP",
    svg: { selected: false, all: 0 },
    ...over,
  };
  const r = render(<DownloadDialog {...props} />, { wrapper: TooltipProvider });
  return { ...r, props, dialog: within(screen.getByRole("dialog")) };
}

const primary = (d: ReturnType<typeof within>) => d.getByRole("button", { name: /^Download (JPEG|PNG|WebP|AVIF)$/ });

it("is off by default; the plain Download is untouched", () => {
  const { w } = wiring();
  const { dialog, props } = renderDialog({ sizeLimit: w });
  const sw = dialog.getByRole("switch", { name: "Limit file size" });
  expect(sw.getAttribute("aria-checked")).toBe("false");
  expect(dialog.queryByLabelText("Under")).toBeNull();
  expect(dialog.getByTestId("export-limit-max-quality").textContent).toBe("Quality 80 max");
  fireEvent.click(primary(dialog));
  expect(props.onDownload).toHaveBeenCalledTimes(1);
  expect(w.download).not.toHaveBeenCalled();
  expect(w.prepare).not.toHaveBeenCalled();
});

it("on: Download waits, then writes the measured blob — one search, no second encode", async () => {
  const { w, encoded } = wiring();
  const { dialog, props } = renderDialog({ sizeLimit: w });
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  expect((dialog.getByLabelText("Under") as HTMLInputElement).value).toBe("150");
  expect(primary(dialog).hasAttribute("disabled")).toBe(true);
  // 80 → 80,000 bytes already fits 150 KB: quality stays at the ceiling.
  await waitFor(() => expect(dialog.getByTestId("export-limit-result").textContent).toBe("80 KB · WebP · Quality 80 · Under limit"));
  expect(dialog.getByTestId("export-limit-status").textContent).toContain("80,000 of 150,000 bytes");
  expect(encoded).toEqual([80]);
  fireEvent.click(primary(dialog));
  expect(props.onDownload).not.toHaveBeenCalled();
  expect(w.download).toHaveBeenCalledTimes(1);
  const blob = (w.download as ReturnType<typeof vi.fn>).mock.calls[0][0] as Blob;
  expect(blob.size).toBe(80_000);
  expect(encoded).toEqual([80]);
});

it("searches below the ceiling to fit; typing again restarts after a pause", async () => {
  const { w, encoded } = wiring();
  const { dialog } = renderDialog({ sizeLimit: w });
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  const field = dialog.getByLabelText("Under");
  fireEvent.change(field, { target: { value: "4" } });
  fireEvent.change(field, { target: { value: "45" } });
  await waitFor(() => expect(dialog.getByTestId("export-limit-result").textContent).toBe("45 KB · WebP · Quality 45 · Under limit"));
  // Only the settled value was searched (the "4" never reached the encoder).
  expect(w.prepare).toHaveBeenCalledTimes(1);
  expect(Math.max(...encoded)).toBe(80);
  expect(Math.min(...encoded)).toBeGreaterThanOrEqual(10);
  expect(dialog.getByRole("button", { name: "Download WebP" }).hasAttribute("disabled")).toBe(false);
});

it("a miss blocks Download, says what was measured, and offers a limit it meets", async () => {
  const { w } = wiring();
  const { dialog, props } = renderDialog({ sizeLimit: w });
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  fireEvent.change(dialog.getByLabelText("Under"), { target: { value: "5" } });
  await waitFor(() => expect(dialog.getByTestId("export-limit-result").textContent).toBe("10 KB · WebP · Quality 10 · Over by 5 KB"));
  expect(primary(dialog).hasAttribute("disabled")).toBe(true);
  fireEvent.click(primary(dialog));
  expect(props.onDownload).not.toHaveBeenCalled();
  expect(w.download).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole("button", { name: "Resize…" }));
  expect(w.onResize).toHaveBeenCalledTimes(1);
  fireEvent.click(dialog.getByRole("button", { name: "Use 10 KB" }));
  await waitFor(() => expect(dialog.getByTestId("export-limit-result").textContent).toContain("Under limit"));
});

it("PNG is measured once and explains the options", async () => {
  const { w, encoded } = wiring({ format: "png" }, "image/png");
  const { dialog } = renderDialog({ sizeLimit: w, format: "png", ext: ".png", downloadLabel: "Download PNG" });
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  fireEvent.change(dialog.getByLabelText("Under"), { target: { value: "50" } });
  await waitFor(() => expect(dialog.getByTestId("export-limit-result").textContent).toBe("80 KB · PNG · Over by 30 KB"));
  expect(encoded).toEqual([80]);
  expect(dialog.getByTestId("export-limit-status").textContent).toMatch(/PNG is lossless.*Pick WebP or JPEG/);
});

it("an AVIF the browser wrote as PNG: named PNG, extension and button follow the bytes", async () => {
  const { w } = wiring({ format: "avif" }, "image/png");
  const { dialog } = renderDialog({ sizeLimit: w, format: "avif", ext: ".avif", downloadLabel: "Download AVIF" });
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  await waitFor(() => expect(dialog.getByTestId("export-limit-result").textContent).toBe("80 KB · PNG · Under limit"));
  expect(dialog.getByTestId("export-limit-status").textContent).toContain("can't write AVIF; it saves PNG");
  expect(screen.getByRole("dialog").querySelector("#export-file-ext")?.textContent).toBe(".png");
  expect(dialog.getByRole("button", { name: "Download PNG" })).toBeTruthy();
  // The footer's summary names the bytes too, not the format asked for.
  expect(screen.getByRole("dialog").querySelector("#export-summary")?.textContent).toBe("photo-revised.png · 1 image · PNG");
});

it("bad input blocks Download with a reason, and never searches", async () => {
  const { w } = wiring();
  const { dialog } = renderDialog({ sizeLimit: w });
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  for (const v of ["0", "1.5", "-3", ""]) {
    fireEvent.change(dialog.getByLabelText("Under"), { target: { value: v } });
    expect(dialog.getByTestId("export-limit-status").textContent).toBe("Type a whole number of KB, 1 or more.");
    expect(primary(dialog).hasAttribute("disabled")).toBe(true);
  }
  await new Promise((r) => setTimeout(r, 400));
  expect(w.prepare).not.toHaveBeenCalled();
});

it("a change mid-search drops the stale result", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const { w } = wiring({
    prepare: vi.fn(async () => {
      await gate;
      return {
        width: 1,
        height: 1,
        encode: async (q: number) => new Blob([new Uint8Array(q * 1000)], { type: "image/webp" }),
        finalize: async (b: Blob) => b,
      };
    }),
  });
  const { dialog, rerender, props } = renderDialog({ sizeLimit: w });
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  await waitFor(() => expect(w.prepare).toHaveBeenCalledTimes(1));
  // The document changes while the first search is still preparing.
  rerender(<DownloadDialog {...props} sizeLimit={{ ...w, docKey: "doc-2", maxQuality: 60 }} />);
  await act(async () => release());
  await waitFor(() => expect(dialog.getByTestId("export-limit-result").textContent).toBe("60 KB · WebP · Quality 60 · Under limit"));
  expect(w.prepare).toHaveBeenCalledTimes(2);
});

it("is left out on All images, with a recipe, and for a layered format; closing drops the measured file", async () => {
  const { w } = wiring();
  useExportLimitStore.setState({ enabled: true });
  const { dialog, unmount } = renderDialog({ sizeLimit: w });
  await waitFor(() => expect(useExportLimitStore.getState().outcome).not.toBeNull());
  fireEvent.click(dialog.getByRole("radio", { name: "All images (3)" }));
  expect(dialog.queryByTestId("export-size-limit")).toBeNull();
  expect(useExportLimitStore.getState().outcome).toBeNull();
  fireEvent.click(dialog.getByRole("radio", { name: "Selected image" }));
  expect(dialog.getByTestId("export-size-limit")).toBeTruthy();
  unmount();
  expect(useExportLimitStore.getState().outcome).toBeNull();

  useZipRecipeStore.getState().setRecipeId("builtin:email-small");
  try {
    const r = renderDialog({ sizeLimit: w });
    expect(r.dialog.queryByTestId("export-size-limit")).toBeNull();
    r.unmount();
  } finally {
    useZipRecipeStore.getState().setRecipeId(null);
  }
  const r = renderDialog({ sizeLimit: w, format: "ora" as never });
  expect(r.dialog.queryByTestId("export-size-limit")).toBeNull();
});

it("closing mid-encode: the old search never publishes, and the reopened one waits for it", async () => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  let running = 0;
  let overlapped = false;
  let calls = 0;
  const prepare = vi.fn(async () => {
    const first = ++calls === 1;
    return {
      width: 1,
      height: 1,
      encode: async (q: number) => {
        running++;
        if (running > 1) overlapped = true;
        if (first) await held;
        running--;
        // The first search's file would be "80 KB"; the second's "60 KB".
        return new Blob([new Uint8Array((first ? q : q - 20) * 1000)], { type: "image/webp" });
      },
      finalize: async (b: Blob) => b,
    };
  });
  const { w } = wiring({ prepare });
  useExportLimitStore.setState({ enabled: true });
  const first = renderDialog({ sizeLimit: w });
  await waitFor(() => expect(useExportLimitStore.getState().status).toBe("searching"));
  await waitFor(() => expect(running).toBe(1));
  first.unmount(); // close while the first encode is still running

  const reopened = renderDialog({ sizeLimit: w });
  await new Promise((r) => setTimeout(r, 400)); // past the debounce
  // Queued behind the aborted search: nothing new has started encoding.
  expect(prepare).toHaveBeenCalledTimes(1);
  await act(async () => release());
  await waitFor(() =>
    expect(reopened.dialog.getByTestId("export-limit-result").textContent).toBe("60 KB · WebP · Quality 80 · Under limit"),
  );
  expect(prepare).toHaveBeenCalledTimes(2);
  expect(overlapped).toBe(false);
  expect(useExportLimitStore.getState().outcome?.bytes).toBe(60_000);
});

it("the footer's 'compressed' is the measured file against the upload, and says nothing while it measures", async () => {
  // The gallery's own number (the stored edit, 500,000 of a 1,000,000-byte
  // upload) is not what a measured Download writes.
  useGalleryStore.setState({
    photos: [{ id: "p1", byteSize: 500_000, originalByteSize: 1_000_000 } as PhotoEntry],
    activePhotoId: "p1",
  });
  const { w } = wiring();
  const { dialog } = renderDialog({ sizeLimit: w });
  expect(dialog.getByTestId("export-compressed").textContent).toBe("50% compressed");
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  // Measuring: no number yet, rather than one about another file.
  expect(dialog.queryByTestId("export-compressed")).toBeNull();
  await waitFor(() => expect(dialog.getByTestId("export-limit-result").textContent).toBe("80 KB · WebP · Quality 80 · Under limit"));
  // 80,000 bytes measured, of a 1,000,000-byte upload.
  expect(dialog.getByTestId("export-compressed").textContent).toBe("92% compressed");
  // Off again: the gallery's number again.
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  expect(dialog.getByTestId("export-compressed").textContent).toBe("50% compressed");
});
