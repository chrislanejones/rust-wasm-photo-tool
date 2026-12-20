// @vitest-environment jsdom
// The status bar's file size and the Resize & Compress panel's Image weight
// are one number while the panel is open (12-18-2026: 15 KB against 96 KB).
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ResizeSettings } from "@/features/tools/settings/ResizeSettings";
import type { CloneStampState } from "@/hooks/useCloneStamp";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { StatusBar } from "./StatusBar";

vi.mock("@/lib/encodeSupport", () => ({ canEncode: async () => true }));
const WEIGHT = { projectedBytes: 90_000, limitBytes: 28_000, pass: false, gainPercent: 0 };
const weigh = vi.hoisted(() => vi.fn());
vi.mock("@/lib/webPerf", () => ({
  getImageWeight: weigh,
  googleImageLimitBytes: () => 28_000,
}));
vi.mock("@/hooks/useLoadedDocument", () => ({ useLoadedDocument: () => ({ width: 311, height: 452 }) }));
vi.mock("@/hooks/useUploadDimensions", () => ({ useUploadDimensions: () => null }));

const STORED = 15_000;
type Format = "png" | "webp" | "jpeg";
type Measure = (r: { exportFormat: string }) => Promise<{ bytes: number; kept: boolean } | null>;

function App({ panel, format = "png", measure, photo = "A" }: { panel: boolean; format?: Format; measure: Measure; photo?: string }) {
  return (
    <TooltipProvider>
      {panel && (
        <ResizeSettings
          disabled={false} imageWidth={311} imageHeight={452} currentByteSize={STORED} originalByteSize={1_400_000}
          activePhotoId={photo} quality={32} appliedQuality={75} onQualityChange={vi.fn()} onQualityCommit={vi.fn()}
          onResize={vi.fn()} onResizeOnly={vi.fn()} exportFormat={format} onExportFormatChange={vi.fn()}
          compressProgress={{ completed: 0, total: 0 }} measureApply={measure}
        />
      )}
      <StatusBar state={{ width: 311, height: 452 } as CloneStampState} fileSize={STORED} />
    </TooltipProvider>
  );
}

const bar = () => screen.getByTestId("status-file-size").textContent;
const panelSize = () => screen.getByTestId("weight-meter-limit").textContent!.match(/^Image weight(.*?) \/ /)?.[1];
const settle = (ms = 400) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  weigh.mockReset().mockResolvedValue(WEIGHT);
  useGalleryStore.setState({ activePhotoId: "A" });
});
afterEach(() => vi.useRealTimers());

it("shows the panel's size while the panel is open, in every format, and the stored size after", async () => {
  const measure: Measure = async (r) => ({ bytes: r.exportFormat === "png" ? 96_000 : 22_000, kept: false });
  const h = render(<App panel={false} measure={measure} />);
  expect(bar()).toBe("15 KB");

  h.rerender(<App panel measure={measure} />);
  await settle();
  expect(panelSize()).toBe("96 KB");
  expect(bar()).toBe(panelSize());

  // Before the WebP measurement lands both show the same estimate, then the
  // same measured size.
  h.rerender(<App panel format="webp" measure={measure} />);
  await settle(0);
  expect(panelSize()).toMatch(/^≈ /);
  expect(bar()).toBe(panelSize());
  await settle();
  expect(panelSize()).toBe("22 KB");
  expect(bar()).toBe(panelSize());

  h.rerender(<App panel={false} measure={measure} />);
  expect(bar()).toBe("15 KB");
});

it("never shows the stored size beside a panel that is still measuring", async () => {
  render(<App panel measure={() => new Promise(() => {})} />);
  await settle();
  expect(bar()).toBe("… KB");
});

it("ignores a size published for another photo", async () => {
  render(<App panel photo="B" measure={async () => ({ bytes: 96_000, kept: false })} />);
  await settle();
  expect(bar()).toBe("15 KB");
});

it("waits with the panel before the first weight is in", async () => {
  weigh.mockReturnValue(new Promise(() => {}));
  render(<App panel format="webp" measure={() => new Promise(() => {})} />);
  await settle();
  expect(bar()).toBe("… KB");
});

it("drops the last photo's weight when the open photo changes", async () => {
  const measure: Measure = () => new Promise(() => {});
  const h = render(<App panel format="webp" measure={measure} />);
  await settle();
  expect(bar()).toMatch(/^≈ /);

  // Photo B opens, and its own weight has not landed yet.
  weigh.mockReturnValue(new Promise(() => {}));
  act(() => useGalleryStore.setState({ activePhotoId: "B" }));
  h.rerender(<App panel format="webp" measure={measure} photo="B" />);
  await settle();
  expect(bar()).toBe("… KB");
});
