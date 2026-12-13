// @vitest-environment jsdom
//
// Escape in a Scale box restores BOTH sides (CodeRabbit on #607, PARKING_LOT
// 12-11-2026). The Scale box is the shared ScrubNumberField over a percent
// handler that sets width AND height from the original. With the lock off,
// 1000×1000 set to 500×700, typing 20 and pressing Escape used to put back the
// starting PERCENT (50) and so 500×500: the box restored a number, not the
// width and height it started with. Same in both places that draw the box,
// Edit › Canvas Size (CanvasResize) and Resize & Compress (ResizeSettings).
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CanvasResize } from "./CanvasResize";
import { ResizeSettings } from "@/features/tools/settings/ResizeSettings";

vi.mock("@/lib/encodeSupport", () => ({ canEncode: async () => false }));
vi.mock("@/lib/webPerf", () => ({ getImageWeight: async () => null, googleImageLimitBytes: () => 20_000 }));

afterEach(cleanup);

const OWNERS = {
  "Canvas Size": () =>
    render(<CanvasResize width={1000} height={1000} onApply={vi.fn()} onRemove={vi.fn()} canRemove={false} />, {
      wrapper: TooltipProvider,
    }),
  "Resize & Compress": () =>
    render(
      <ResizeSettings
        disabled={false}
        imageWidth={1000}
        imageHeight={1000}
        currentByteSize={4000}
        originalByteSize={4000}
        activePhotoId="A"
        quality={60}
        appliedQuality={75}
        onQualityChange={vi.fn()}
        onQualityCommit={vi.fn()}
        onResize={vi.fn()}
        onResizeOnly={vi.fn()}
        exportFormat="webp"
        onExportFormatChange={vi.fn()}
        compressProgress={{ completed: 0, total: 0 }}
      />,
      { wrapper: TooltipProvider },
    ),
};

const field = (name: RegExp) => screen.getByRole("spinbutton", { name }) as HTMLInputElement;
const width = () => field(/^width$/i);
const height = () => field(/^height$/i);
const scale = () => field(/^Scale value$/);
const dims = () => `${width().value}×${height().value}`;
const lock = () => screen.getByRole("button", { name: "Lock aspect ratio" });

/** Type into a W/H box the way a person does: focus, the text, Enter. */
function setSide(box: HTMLInputElement, v: string) {
  fireEvent.focus(box);
  fireEvent.change(box, { target: { value: v } });
  fireEvent.keyDown(box, { key: "Enter" });
  fireEvent.blur(box);
}

/** Lock off, 1000×1000 set to 500×700. */
function unlockedAt500x700() {
  if (lock().getAttribute("aria-pressed") === "true") fireEvent.click(lock());
  expect(lock().getAttribute("aria-pressed")).toBe("false");
  setSide(width(), "500");
  setSide(height(), "700");
  expect(dims()).toBe("500×700");
}

function typeScale(v: string) {
  fireEvent.focus(scale());
  fireEvent.change(scale(), { target: { value: v } });
}

describe.each(Object.entries(OWNERS))("%s: Escape in the Scale box", (_name, mount) => {
  it("lock off, 500×700: type 20, Escape → 500×700, not 500×500", async () => {
    mount();
    await act(async () => {});
    unlockedAt500x700();
    typeScale("20");
    expect(dims(), "the typed percent is live").toBe("200×200");
    fireEvent.keyDown(scale(), { key: "Escape" });
    expect(dims()).toBe("500×700");
  });

  it("lock off, 500×700: Escape mid-drag on the box → 500×700", async () => {
    mount();
    await act(async () => {});
    unlockedAt500x700();
    const box = scale().closest("[data-scrub-field]") as HTMLElement;
    fireEvent.pointerDown(box, { pointerId: 1, clientX: 100, button: 0 });
    fireEvent.pointerMove(box, { pointerId: 1, clientX: 40 });
    expect(dims(), "the drag is live").not.toBe("500×700");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(dims()).toBe("500×700");
    fireEvent.pointerUp(box, { pointerId: 1, clientX: 40 });
  });

  it("lock on: Escape restores as before", async () => {
    mount();
    await act(async () => {});
    expect(lock().getAttribute("aria-pressed")).toBe("true");
    setSide(width(), "500");
    expect(dims()).toBe("500×500");
    typeScale("20");
    expect(dims()).toBe("200×200");
    fireEvent.keyDown(scale(), { key: "Escape" });
    expect(dims()).toBe("500×500");
  });

  it("Enter commits, and an Escape after it does nothing more", async () => {
    mount();
    await act(async () => {});
    unlockedAt500x700();
    typeScale("20");
    fireEvent.keyDown(scale(), { key: "Enter" });
    expect(dims()).toBe("200×200");
    fireEvent.keyDown(scale(), { key: "Escape" });
    expect(dims()).toBe("200×200");
  });

  it("Tab (blur) commits; refocused, Escape keeps it", async () => {
    mount();
    await act(async () => {});
    unlockedAt500x700();
    typeScale("20");
    fireEvent.blur(scale());
    expect(dims()).toBe("200×200");
    fireEvent.focus(scale());
    fireEvent.keyDown(scale(), { key: "Escape" });
    expect(dims()).toBe("200×200");
  });
});
