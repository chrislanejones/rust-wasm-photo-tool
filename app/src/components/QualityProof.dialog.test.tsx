// @vitest-environment jsdom
//
// Export › Compare qualities in the dialog, with a fake encoder (q × 1,000
// bytes). Who is offered it, what Use and Cancel do, that Download writes THE
// PICKED BLOB and only while its inputs stand, and that a failed or late
// encode can't be chosen. The pictures are e2e/quality-proof.spec.ts's.
import type { ComponentProps } from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";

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
import type { DownloadFormatOption } from "@/app/session/useDownloadFormat";

const FORMATS: DownloadFormatOption[] = [
  { value: "jpeg", label: "JPEG", hint: "Small · no transparency" },
  { value: "png", label: "PNG", hint: "Lossless · transparency" },
  { value: "webp", label: "WebP", hint: "Small · transparency" },
  { value: "avif", label: "AVIF", hint: "Smallest · modern" },
  { value: "ora", label: "ORA", hint: "Krita · GIMP" },
];

const GALLERY = useGalleryStore.getState();
beforeEach(() => {
  // jsdom lays nothing out: give the sheet the room for all four tiles.
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(900);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.stubGlobal("ImageData", class {});
  vi.stubGlobal("createImageBitmap", async () => ({ width: 1, height: 1, close: () => {} }));
});
afterEach(() => {
  failing.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  useExportLimitStore.setState({ enabled: false, text: "150", status: "idle", outcome: null });
  useGalleryStore.setState({ photos: GALLERY.photos, activePhotoId: GALLERY.activePhotoId });
});

/** Qualities whose next encode throws. */
const failing = new Set<number>();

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
        if (failing.delete(q)) throw new Error("encoder");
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
    onDownloadZip: vi.fn(),
    zipFormat: "webp",
    zipLabel: "WebP",
    svg: { selected: false, all: 0 },
    ...over,
  };
  const r = render(<DownloadDialog {...props} />, { wrapper: TooltipProvider });
  return { ...r, props, dialog: within(screen.getByRole("dialog")) };
}

const primary = (d: ReturnType<typeof within>) => d.getByRole("button", { name: /^Download (JPEG|PNG|WebP|AVIF)$/ });

const openProof = (d: ReturnType<typeof within>) => {
  fireEvent.click(d.getByRole("button", { name: "Compare qualities…" }));
  return within(screen.getByTestId("quality-proof"));
};
const allMeasured = () =>
  waitFor(() => expect(screen.getByTestId("quality-proof-status").textContent).toBe("Nothing is saved until you download."));
const use = (proof: ReturnType<typeof within>) => proof.getByRole("button", { name: /^(Use quality|Choose a quality)/ });

it("encodes the four in turn from one capture; Use hands over those bytes, and Download writes them", async () => {
  const { w, encoded } = wiring({ maxQuality: 75 });
  const { dialog, props } = renderDialog({ sizeLimit: w });
  expect(dialog.getByTestId("export-quality").textContent).toBe("Quality 75");
  const proof = openProof(dialog);
  expect(use(proof).textContent).toBe("Choose a quality");
  expect(use(proof).hasAttribute("disabled")).toBe(true);
  await allMeasured();
  expect(encoded).toEqual([50, 70, 80, 90]);
  expect(w.prepare).toHaveBeenCalledTimes(1);
  // 75 is not one of the four, and is not rounded to one.
  expect(use(proof).hasAttribute("disabled")).toBe(true);
  fireEvent.click(proof.getByRole("radio", { name: "Quality 70, 70 KB, 70,000 bytes" }));
  expect(use(proof).textContent).toBe("Use quality 70");
  expect(w.download).not.toHaveBeenCalled();
  fireEvent.click(use(proof));
  expect(screen.queryByTestId("quality-proof")).toBeNull();
  expect(dialog.getByTestId("export-quality").textContent).toBe("Quality 70");
  expect(document.getElementById("export-summary")!.textContent).toContain("70 KB · WebP · Quality 70");
  fireEvent.click(primary(dialog));
  expect(props.onDownload).not.toHaveBeenCalled();
  expect((w.download as ReturnType<typeof vi.fn>).mock.calls[0][0].size).toBe(70_000);
  expect(encoded).toHaveLength(4);
});

it("Cancel keeps what was there: nothing, or the earlier pick", async () => {
  const { w } = wiring();
  const { dialog, props } = renderDialog({ sizeLimit: w });
  let proof = openProof(dialog);
  await allMeasured();
  // The quality in use (80) is marked first.
  expect(proof.getByRole("radio", { name: /^Quality 80/ }).getAttribute("aria-checked")).toBe("true");
  fireEvent.click(proof.getByRole("radio", { name: /^Quality 50/ }));
  fireEvent.click(proof.getByRole("button", { name: "Cancel" }));
  fireEvent.click(primary(dialog));
  expect(props.onDownload).toHaveBeenCalledTimes(1);
  proof = openProof(dialog);
  await allMeasured();
  fireEvent.click(proof.getByRole("radio", { name: /^Quality 50/ }));
  fireEvent.click(use(proof));
  proof = openProof(dialog);
  await allMeasured();
  fireEvent.click(proof.getByRole("radio", { name: /^Quality 90/ }));
  fireEvent.click(proof.getByRole("button", { name: "Cancel" }));
  expect(dialog.getByTestId("export-quality").textContent).toBe("Quality 50");
});

it("an edit, a photo, a size or a format retires the pick", async () => {
  const { w } = wiring();
  const { dialog, props, rerender } = renderDialog({ sizeLimit: w });
  const proof = openProof(dialog);
  await allMeasured();
  fireEvent.click(proof.getByRole("radio", { name: /^Quality 50/ }));
  fireEvent.click(use(proof));
  rerender(<DownloadDialog {...props} sizeLimit={{ ...w, docKey: "doc-2" }} />);
  expect(dialog.getByTestId("export-quality").textContent).toBe("Quality 80");
  fireEvent.click(primary(dialog));
  expect(props.onDownload).toHaveBeenCalledTimes(1);
  expect(w.download).not.toHaveBeenCalled();
});

it("a retired pick stays retired when its format comes back", async () => {
  const { w } = wiring();
  const { dialog, props, rerender } = renderDialog({ sizeLimit: w });
  const proof = openProof(dialog);
  await allMeasured();
  fireEvent.click(proof.getByRole("radio", { name: /^Quality 50/ }));
  fireEvent.click(use(proof));
  expect(dialog.getByTestId("export-quality").textContent).toBe("Quality 50");
  rerender(<DownloadDialog {...props} format="jpeg" ext=".jpg" sizeLimit={{ ...w, format: "jpeg" }} />);
  rerender(<DownloadDialog {...props} sizeLimit={w} />);
  expect(dialog.getByTestId("export-quality").textContent).toBe("Quality 80");
  fireEvent.click(primary(dialog));
  expect(props.onDownload).toHaveBeenCalledTimes(1);
  expect(w.download).not.toHaveBeenCalled();
});

it("two at a time, a tile is painted only while its own canvas holds the picture", async () => {
  // Too short for four tiles.
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(200);
  let hold: Promise<void> | null = null;
  let release = () => {};
  const pause = () => void (hold = new Promise<void>((r) => (release = r)));
  vi.stubGlobal("createImageBitmap", async () => (await hold, { width: 1, height: 1, close: () => {} }));
  const { dialog } = renderDialog({ sizeLimit: wiring({ maxQuality: 50 }).w });
  const proof = openProof(dialog);
  const painted = (q: number) => screen.queryByTestId(`quality-proof-${q}`)?.dataset.painted;
  const show = (pair: string) => fireEvent.click(proof.getByRole("radio", { name: pair }));
  await allMeasured();
  await waitFor(() => expect([painted(50), painted(70)]).toEqual(["true", "true"]));

  // Away and back before anything more is decoded: new, empty canvases.
  pause();
  show("80 · 90");
  show("50 · 70");
  expect([painted(50), painted(70)]).toEqual(["false", "false"]);
  await act(async () => release());
  await waitFor(() => expect([painted(50), painted(70)]).toEqual(["true", "true"]));

  // A decode that lands after its tiles have gone painted nothing.
  show("80 · 90");
  await waitFor(() => expect(painted(80)).toBe("true"));
  pause();
  show("50 · 70");
  show("80 · 90");
  const second = release;
  await act(async () => second());
  await waitFor(() => expect([painted(80), painted(90)]).toEqual(["true", "true"]));
  expect(painted(50)).toBeUndefined();
});

it("new inputs while it is open start over, and a late file never lands", async () => {
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  const { w } = wiring();
  const slow = { ...w, prepare: vi.fn(async () => ({ ...(await w.prepare("keep"))!, encode: async () => (await held, new Blob(["old"], { type: "image/webp" })) })) };
  const { dialog, props, rerender } = renderDialog({ sizeLimit: slow });
  openProof(dialog);
  await waitFor(() => expect(slow.prepare).toHaveBeenCalledTimes(1));
  rerender(<DownloadDialog {...props} sizeLimit={{ ...w, docKey: "doc-2" }} />);
  await act(async () => release());
  await allMeasured();
  for (const q of [50, 70, 80, 90]) expect(screen.getByTestId(`quality-proof-${q}`).textContent).toContain(`${q} KB`);
});

it("a failed quality can't be chosen, and comes back with Try again", async () => {
  failing.add(70);
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { w, encoded } = wiring();
  const { dialog } = renderDialog({ sizeLimit: w });
  const proof = openProof(dialog);
  await waitFor(() => expect(proof.getByText("Couldn't make quality 70.")).toBeTruthy());
  await allMeasured();
  expect(proof.queryByRole("radio", { name: /^Quality 70/ })).toBeNull();
  fireEvent.click(proof.getByRole("button", { name: "Try quality 70 again" }));
  await waitFor(() => expect(proof.getByRole("radio", { name: /^Quality 70, 70 KB/ })).toBeTruthy());
  expect(encoded).toEqual([50, 70, 80, 90, 70]);
});

it("another format's bytes are named, never offered", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { w } = wiring({}, "image/png");
  const { dialog } = renderDialog({ sizeLimit: w });
  const proof = openProof(dialog);
  await waitFor(() => expect(proof.getAllByText("This browser can't write WebP.")).toHaveLength(4));
  expect(use(proof).hasAttribute("disabled")).toBe(true);
});

it("is left out for PNG, an AVIF saved as PNG, every ZIP, a recipe, and Limit file size", () => {
  const offered = (d: ReturnType<typeof within>) => d.queryByRole("button", { name: "Compare qualities…" }) !== null;
  const cases: [Partial<ComponentProps<typeof DownloadDialog>>, boolean][] = [
    [{ sizeLimit: wiring().w }, true],
    [{ sizeLimit: wiring({ format: "jpeg" }).w, format: "jpeg", ext: ".jpg" }, true],
    [{ sizeLimit: wiring({ format: "avif" }).w, format: "avif", ext: ".avif" }, true],
    [{ sizeLimit: wiring({ format: "avif" }).w, format: "avif", ext: ".png" }, false],
    [{ sizeLimit: wiring({ format: "png" }).w, format: "png", ext: ".png" }, false],
    [{ sizeLimit: wiring().w, format: "ora", ext: ".ora" }, false],
  ];
  for (const [props, want] of cases) {
    const r = renderDialog(props);
    expect(offered(r.dialog)).toBe(want);
    r.unmount();
  }
  const { dialog } = renderDialog({ sizeLimit: wiring().w });
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  expect(offered(dialog)).toBe(false);
  fireEvent.click(dialog.getByRole("switch", { name: "Limit file size" }));
  fireEvent.click(dialog.getByRole("radio", { name: /^All images/ }));
  expect(offered(dialog)).toBe(false);
  fireEvent.click(dialog.getByRole("radio", { name: "Selected image" }));
  expect(offered(dialog)).toBe(true);
  act(() => useZipRecipeStore.getState().setRecipeId("builtin:email-small"));
  expect(offered(dialog)).toBe(false);
  act(() => useZipRecipeStore.getState().setRecipeId(null));
});
