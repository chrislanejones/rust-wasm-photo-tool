// @vitest-environment jsdom
//
// Export › Compare Edited and Export, opened from the "Under N KB" result.
// jsdom has no canvas or image decoder, so both are fakes that record what
// they were given: Edited is the search's capture (matted for JPEG), Export
// is the measured blob itself, decoded; a decode for a replaced outcome is
// dropped and closed; every ImageBitmap is closed across repeated opens; the
// divider moves by keyboard; Escape closes Compare, not Export.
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
import type { DownloadFormatOption } from "@/app/session/useDownloadFormat";

const FORMATS: DownloadFormatOption[] = [
  { value: "jpeg", label: "JPEG", hint: "Small · no transparency" },
  { value: "webp", label: "WebP", hint: "Small · transparency" },
];

// ── Fakes: a canvas context, ImageData, an image decoder, a sized viewport ──
interface Drawn {
  put: Uint8ClampedArray[];
  images: unknown[];
}
const drawn = new Map<string, Drawn>();
interface FakeBitmap {
  width: number;
  height: number;
  blob: Blob;
  close: ReturnType<typeof vi.fn>;
}
let bitmaps: FakeBitmap[] = [];
let pending: { blob: Blob; resolve: () => void }[] = [];
let decodeSize = { width: 10, height: 10 };

class FakeImageData {
  constructor(
    public data: Uint8ClampedArray,
    public width: number,
    public height: number,
  ) {}
}

const realGetContext = HTMLCanvasElement.prototype.getContext;
const realClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
const realClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");

beforeEach(() => {
  drawn.clear();
  bitmaps = [];
  pending = [];
  decodeSize = { width: 10, height: 10 };
  vi.stubGlobal("ImageData", FakeImageData);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(
      (blob: Blob) =>
        new Promise<FakeBitmap>((resolve) => {
          const bmp: FakeBitmap = { ...decodeSize, blob, close: vi.fn() };
          bitmaps.push(bmp);
          pending.push({ blob, resolve: () => resolve(bmp) });
        }),
    ),
  );
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    const id = this.dataset.testid ?? "";
    const rec = drawn.get(id) ?? { put: [], images: [] };
    drawn.set(id, rec);
    return {
      putImageData: (img: FakeImageData) => rec.put.push(img.data),
      clearRect: () => {},
      drawImage: (img: unknown) => rec.images.push(img),
      getImageData: (_x: number, _y: number, w: number, h: number) => new FakeImageData(new Uint8ClampedArray(w * h * 4), w, h),
    } as unknown as CanvasRenderingContext2D;
  } as typeof HTMLCanvasElement.prototype.getContext;
  const size = (n: number) => ({
    configurable: true,
    get(this: HTMLElement) {
      return this.dataset?.testid === "export-compare-viewport" ? n : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", size(800));
  Object.defineProperty(HTMLElement.prototype, "clientHeight", size(600));
});

afterEach(() => {
  useExportLimitStore.setState({ enabled: false, text: "150", status: "idle", outcome: null, render: null });
  vi.unstubAllGlobals();
  HTMLCanvasElement.prototype.getContext = realGetContext;
  if (realClientWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", realClientWidth);
  if (realClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", realClientHeight);
});

/** Settle every decode asked for so far, oldest first. */
async function decodeAll() {
  await act(async () => {
    for (const p of pending.splice(0)) p.resolve();
  });
}

function wiring(format: "webp" | "jpeg" = "webp") {
  const mime = `image/${format}`;
  const w: ExportSizeLimitWiring = {
    format,
    maxQuality: 80,
    docKey: "doc-1",
    // A clear 10 × 10 capture: transparent black everywhere.
    prepare: vi.fn(async () => ({
      width: 10,
      height: 10,
      rgba: new Uint8Array(400),
      encode: async (q: number) => new Blob([new Uint8Array(q * 1000)], { type: mime }),
      finalize: async (b: Blob) => b,
    })),
    onResize: vi.fn(),
    download: vi.fn(),
  };
  return w;
}

function renderDialog(w: ExportSizeLimitWiring) {
  const props: ComponentProps<typeof DownloadDialog> = {
    open: true,
    onOpenChange: vi.fn(),
    photoCount: 1,
    formats: FORMATS,
    pluginFormats: [],
    format: w.format,
    onFormatChange: vi.fn(),
    fileName: { value: "", defaultStem: "photo-revised", onChange: vi.fn() },
    ext: `.${w.format}`,
    downloadLabel: "Download",
    onDownload: vi.fn(),
    shareAction: <button type="button">Share link</button>,
    onCopy: vi.fn(),
    onDownloadZip: vi.fn(),
    zipFormat: "webp",
    zipLabel: "WebP",
    svg: { selected: false, all: 0 },
    sizeLimit: w,
  };
  render(<DownloadDialog {...props} />, { wrapper: TooltipProvider });
  return within(screen.getByRole("dialog"));
}

async function openCompare(exportDialog: ReturnType<typeof within>) {
  fireEvent.click(exportDialog.getByRole("button", { name: "Compare…" }));
  return within(await screen.findByTestId("export-compare"));
}

async function measured(exportDialog: ReturnType<typeof within>, text = "80 KB") {
  fireEvent.click(exportDialog.getByRole("switch", { name: "Limit file size" }));
  await waitFor(() => expect(exportDialog.getByTestId("export-limit-result").textContent).toContain(text));
}

it("shows the measured blob, decoded, against the pixels it was encoded from", async () => {
  const exportDialog = renderDialog(wiring());
  await measured(exportDialog);
  const cmp = await openCompare(exportDialog);
  expect(cmp.getByRole("heading", { name: "Compare Edited and Export" })).toBeTruthy();
  expect(cmp.getByText(/decoded: 80 KB · WebP · Quality 80\./)).toBeTruthy();

  // Edited: the capture itself, transparency kept for WebP.
  expect(drawn.get("export-compare-edited")?.put).toHaveLength(1);
  expect(Array.from(drawn.get("export-compare-edited")!.put[0]!.slice(0, 4))).toEqual([0, 0, 0, 0]);
  // Export: the very blob Download writes.
  expect(bitmaps).toHaveLength(1);
  expect(bitmaps[0]!.blob).toBe(useExportLimitStore.getState().outcome!.blob);
  expect(cmp.getByTestId("export-compare-stage").dataset.ready).toBe("false");
  expect(cmp.getByTestId("export-compare-status").textContent).toContain("Decoding the export");

  await decodeAll();
  expect(drawn.get("export-compare-export")?.images).toEqual([bitmaps[0]]);
  expect(bitmaps[0]!.close).toHaveBeenCalledTimes(1);
  const stage = cmp.getByTestId("export-compare-stage");
  expect(stage.dataset.ready).toBe("true");
  expect(stage.dataset.bytes).toBe("80000");
  const overlay = within(cmp.getByTestId("export-compare-overlay"));
  expect(overlay.getByText("Edited")).toBeTruthy();
  expect(overlay.getByText("Export")).toBeTruthy();
});

it("mattes the Edited half for JPEG the way the encoder did", async () => {
  const exportDialog = renderDialog(wiring("jpeg"));
  await measured(exportDialog);
  await openCompare(exportDialog);
  expect(Array.from(drawn.get("export-compare-edited")!.put[0]!.slice(0, 4))).toEqual([255, 255, 255, 255]);
});

it("the divider moves by keyboard", async () => {
  const exportDialog = renderDialog(wiring());
  await measured(exportDialog);
  const cmp = await openCompare(exportDialog);
  await decodeAll();
  const divider = cmp.getByRole("slider", { name: "Divider between Edited and Export" });
  expect(divider.getAttribute("aria-valuenow")).toBe("50");
  fireEvent.keyDown(divider, { key: "ArrowRight" });
  expect(divider.getAttribute("aria-valuenow")).toBe("51");
  fireEvent.keyDown(divider, { key: "ArrowLeft", shiftKey: true });
  expect(divider.getAttribute("aria-valuenow")).toBe("41");
  fireEvent.keyDown(divider, { key: "Home" });
  expect(divider.getAttribute("aria-valuetext")).toBe("Edited 0%, Export 100%");
});

it("never shows a stale export: a decode for a replaced outcome is dropped and closed", async () => {
  const exportDialog = renderDialog(wiring());
  await measured(exportDialog);
  const cmp = await openCompare(exportDialog);
  expect(bitmaps).toHaveLength(1);

  // A new search while Compare is open (here a new limit; in the app an undo).
  fireEvent.change(exportDialog.getByLabelText("Under"), { target: { value: "45" } });
  await waitFor(() => expect(cmp.getByTestId("export-compare-status").textContent).toContain("Measuring the export"));
  expect(cmp.getByTestId("export-compare-stage").dataset.ready).toBe("false");
  await waitFor(() => expect(bitmaps).toHaveLength(2));
  const [old, fresh] = bitmaps;
  expect(fresh!.blob.size).toBe(45_000);

  // The old decode lands last of all: closed, never drawn.
  await act(async () => {
    pending[1]!.resolve();
  });
  await act(async () => {
    pending[0]!.resolve();
  });
  pending = [];
  expect(drawn.get("export-compare-export")?.images).toEqual([fresh]);
  expect(old!.close).toHaveBeenCalledTimes(1);
  expect(cmp.getByTestId("export-compare-stage").dataset.bytes).toBe("45000");
  expect(cmp.getByText(/decoded: 45 KB · WebP · Quality 45\./)).toBeTruthy();
});

it("says so when the file decodes at another size", async () => {
  const exportDialog = renderDialog(wiring());
  await measured(exportDialog);
  decodeSize = { width: 12, height: 10 };
  const cmp = await openCompare(exportDialog);
  await decodeAll();
  expect(cmp.getByTestId("export-compare-status").textContent).toBe("The file decodes at 12 × 10; the edit is 10 × 10.");
  expect(cmp.getByTestId("export-compare-stage").dataset.ready).toBe("false");
  expect(cmp.queryByRole("slider")).toBeNull();
  expect(bitmaps[0]!.close).toHaveBeenCalledTimes(1);
});

it("cleans up after repeated opens; Escape closes Compare and leaves Export open", async () => {
  const exportDialog = renderDialog(wiring());
  await measured(exportDialog);
  for (let i = 0; i < 3; i++) {
    const cmp = await openCompare(exportDialog);
    // Closed before its decode lands, on every other open.
    if (i % 2 === 0) await decodeAll();
    fireEvent.click(cmp.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByTestId("export-compare")).toBeNull());
  }
  await decodeAll();
  expect(bitmaps).toHaveLength(3);
  for (const b of bitmaps) expect(b.close).toHaveBeenCalledTimes(1);
  // Only the decodes that landed while open were drawn.
  expect(drawn.get("export-compare-export")?.images).toEqual([bitmaps[0], bitmaps[2]]);

  const cmp = await openCompare(exportDialog);
  fireEvent.keyDown(cmp.getByRole("heading", { name: "Compare Edited and Export" }), { key: "Escape" });
  await waitFor(() => expect(screen.queryByTestId("export-compare")).toBeNull());
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(useExportLimitStore.getState().outcome, "the measurement survives Compare").not.toBeNull();
  await decodeAll();
});

it("closing Export clears the measurement and the render it was encoded from", async () => {
  const w = wiring();
  const exportDialog = renderDialog(w);
  await measured(exportDialog);
  expect(useExportLimitStore.getState().render?.width).toBe(10);
  fireEvent.click(exportDialog.getByRole("switch", { name: "Limit file size" }));
  expect(useExportLimitStore.getState().render).toBeNull();
  expect(useExportLimitStore.getState().outcome).toBeNull();
});

it("Split shows each image on its own side: Export is clipped to the right of the divider, Edited to the left", async () => {
  const exportDialog = renderDialog(wiring());
  await measured(exportDialog);
  const cmp = await openCompare(exportDialog);
  await decodeAll();
  const inset = (id: string) => (cmp.getByTestId(id) as HTMLCanvasElement).style.clipPath;
  const px = (s: string) => s.match(/[\d.]+(?=px)/g)!.map(Number);
  const stageWidth = parseFloat(cmp.getByTestId("export-compare-stage").style.width);
  // Edited keeps the left of the divider, Export the right; together they
  // cover the stage once, so a partly transparent pixel is never drawn twice.
  const editedRight = px(inset("export-compare-edited"))[1]; // inset(top right bottom left)
  const exportLeft = px(inset("export-compare-export"))[3];
  expect(exportLeft).toBeGreaterThan(0);
  expect(exportLeft + editedRight).toBeCloseTo(stageWidth);
  // Export alone and Difference show the whole file.
  fireEvent.click(cmp.getByRole("radio", { name: "Export" }));
  expect(inset("export-compare-export")).toBe("");
  fireEvent.click(cmp.getByRole("radio", { name: "Difference" }));
  expect(inset("export-compare-export")).toBe("");
});
