// @vitest-environment jsdom
//
// Choosing photos in the full-screen gallery (Night 3, 12-20-2026). The ticks
// are the dock's (one set, by photo ID): a tile's check ticks it without
// opening it, Shift adds a run, Selected (N) narrows what the grid, the arrows
// and the filmstrip walk, an untick there moves to the nearest survivor, the
// last one gone is back to All, and Export (N) hands the same IDs to the app's
// Export once the viewer has closed — or nothing at all if they changed.
// Batch's Exceptions and Compare's picks are not a selection: no controls.
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useToolStore } from "@/stores/useToolStore";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";
import type { PhotoEntry } from "./GalleryBar";

const reads = vi.hoisted(() => ({ keys: [] as string[] }));
vi.mock("@/lib/dexie/originalsAdapter", () => ({
  getOriginalAsBlobUrl: vi.fn((key: string) => {
    reads.keys.push(key);
    return new Promise<string | null>(() => {});
  }),
}));
vi.mock("@/components/ui/decoded-image", () => ({
  DecodedImage: ({ alt }: { alt: string }) => <span data-testid="thumb" data-alt={alt} />,
}));

import { GalleryViewer } from "./GalleryViewer";

const photo = (id: string): PhotoEntry => ({
  id,
  name: `${id}.jpg`,
  mimeType: "image/jpeg",
  byteSize: 1000,
  originalByteSize: 1000,
  origWidth: 400,
  origHeight: 300,
  workingWidth: 400,
  workingHeight: 300,
  thumbBlob: new Blob([new Uint8Array([1])], { type: "image/webp" }),
  originalKey: `key-${id}`,
});
const photos = ["a", "b", "c", "d", "e"].map(photo);

const probe: { sel: Set<string>; set: (s: Set<string>) => void; open: boolean } = {
  sel: new Set(),
  set: () => {},
  open: true,
};

function Harness({
  initial = [],
  onExport,
  onOpenInEditor = () => {},
}: {
  initial?: string[];
  onExport?: () => void;
  onOpenInEditor?: (p: PhotoEntry) => void;
}) {
  const [open, setOpen] = useState(true);
  const [sel, setSel] = useState(() => new Set(initial));
  probe.sel = sel;
  probe.set = setSel;
  probe.open = open;
  return (
    <GalleryViewer
      open={open}
      onOpenChange={setOpen}
      photos={photos}
      startId="c"
      onOpenInEditor={onOpenInEditor}
      selectedIds={sel}
      onToggleSelect={(id) =>
        setSel((prev) => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        })
      }
      onSelectRange={(ids) => setSel((prev) => new Set([...prev, ...ids]))}
      onClearSelection={() => setSel(new Set())}
      onExportSelected={onExport}
    />
  );
}

const check = (id: string) => screen.getByRole("checkbox", { name: `Select ${id}.jpg` });
const tileOpen = (id: string, n: number, of: number) => screen.getByRole("button", { name: `${id}.jpg, ${n} of ${of}` });
const ticked = () => [...probe.sel].sort();
const position = () => screen.getByTestId("gallery-viewer-position").textContent;
const title = () => screen.getByRole("dialog").querySelector("h2")?.textContent;
const showSelected = () => fireEvent.click(screen.getByRole("radio", { name: /^Selected/ }));

const initialTool = useToolStore.getState().activeTool;
afterEach(() => {
  useToolStore.setState({ activeTool: initialTool } as never);
  useScreenshotCompareStore.setState({ picking: false } as never);
});

describe("GalleryViewer — ticking on the grid", () => {
  it("a tile's check ticks it and leaves the grid; the photo itself opens", () => {
    render(<Harness onExport={vi.fn()} />);
    fireEvent.click(check("a"));
    expect(ticked()).toEqual(["a"]);
    expect(screen.getByRole("group", { name: "All photos" })).toBeTruthy();
    expect(check("a").getAttribute("aria-checked")).toBe("true");
    // The header now offers the set, Clear and Export.
    expect(screen.getByRole("radio", { name: "Selected (1)" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Clear selection" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Export (1)" })).toBeTruthy();
    // Total stays the gallery's.
    expect(position()).toBe("5 photos");
    fireEvent.click(tileOpen("b", 2, 5));
    expect(title()).toBe("b.jpg");
    // Opening is not ticking.
    expect(ticked()).toEqual(["a"]);
  });

  it("before the first tick: no set switch, Clear or Export", () => {
    render(<Harness />);
    expect(screen.queryByRole("radiogroup", { name: "Show" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Export/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Clear selection" })).toBeNull();
    // The canvas photo is marked Open.
    expect(tileOpen("c", 3, 5).getAttribute("aria-describedby")).toBeTruthy();
  });

  it("Shift adds the run from the last check, like the dock", () => {
    render(<Harness />);
    fireEvent.click(check("b"));
    fireEvent.click(check("d"), { shiftKey: true });
    expect(ticked()).toEqual(["b", "c", "d"]);
    // Additive: a Shift run never unticks.
    fireEvent.click(check("a"), { shiftKey: true });
    expect(ticked()).toEqual(["a", "b", "c", "d"]);
  });

  it("browsing never ticks: the current photo is not a selection", () => {
    render(<Harness />);
    fireEvent.click(tileOpen("a", 1, 5));
    const dialog = screen.getByRole("dialog");
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    fireEvent.keyDown(dialog, { key: "End" });
    expect(ticked()).toEqual([]);
  });

  it("reads no full-size original from the grid, at any preview size", () => {
    reads.keys.length = 0;
    render(<Harness initial={["a"]} />);
    fireEvent.click(screen.getByRole("radio", { name: "Large previews" }));
    fireEvent.click(screen.getByRole("radio", { name: "Small previews" }));
    showSelected();
    expect(reads.keys).toEqual([]);
  });

  it("a new preview size keeps the focused tile focused", () => {
    render(<Harness />);
    const before = check("d");
    before.focus();
    fireEvent.click(screen.getByRole("radio", { name: "Large previews" }));
    // The same element, still focused: nothing remounted under the keyboard.
    expect(check("d")).toBe(before);
    expect(document.activeElement).toBe(before);
    expect(screen.getByRole("group", { name: "All photos" }).getAttribute("data-density")).toBe("large");
  });
});

describe("GalleryViewer — Selected (N)", () => {
  it("shows only the ticked photos, in gallery order, and browses only them", () => {
    render(<Harness initial={["e", "b", "d"]} />);
    showSelected();
    const grid = screen.getByRole("group", { name: "Selected photos" });
    expect([...grid.querySelectorAll("[data-id]")].map((t) => t.getAttribute("data-id"))).toEqual(["b", "d", "e"]);
    expect(position()).toBe("5 photos");
    fireEvent.click(tileOpen("d", 2, 3));
    expect(position()).toMatch(/^2 of 3/);
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(title()).toBe("e.jpg");
    expect(screen.getByRole("button", { name: "Next photo" }).hasAttribute("disabled")).toBe(true);
    const strip = screen.getByRole("group", { name: "Photos" }).querySelectorAll("button");
    expect(strip).toHaveLength(3);
    // Back says where it goes, and lands on the filtered grid, focused.
    fireEvent.click(screen.getByRole("button", { name: "Selected Photos" }));
    expect(screen.getByRole("group", { name: "Selected photos" })).toBeTruthy();
    expect(document.activeElement).toBe(tileOpen("e", 3, 3));
  });

  it("an untick in the set moves focus to the nearest survivor's check", () => {
    render(<Harness initial={["b", "c", "d"]} />);
    showSelected();
    fireEvent.click(check("c"));
    expect(ticked()).toEqual(["b", "d"]);
    expect(document.activeElement).toBe(check("d"));
  });

  it("that focus request is used once: back from a photo, focus is on the photo you left", () => {
    render(<Harness initial={["b", "c", "d"]} />);
    showSelected();
    fireEvent.click(check("c"));
    fireEvent.click(tileOpen("d", 2, 2));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowLeft" });
    fireEvent.click(screen.getByRole("button", { name: "Selected Photos" }));
    expect(document.activeElement).toBe(tileOpen("b", 1, 2));
  });

  it("the last untick goes back to All, focused on that photo", () => {
    render(<Harness initial={["d"]} />);
    showSelected();
    fireEvent.click(check("d"));
    expect(ticked()).toEqual([]);
    expect(screen.getByRole("group", { name: "All photos" })).toBeTruthy();
    expect(document.activeElement).toBe(check("d"));
  });

  it("Clear selection unticks all and goes back to All", () => {
    render(<Harness initial={["a", "e"]} />);
    showSelected();
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(ticked()).toEqual([]);
    expect(screen.getByRole("group", { name: "All photos" })).toBeTruthy();
    expect(document.activeElement).toBe(tileOpen("e", 5, 5));
  });
});

describe("GalleryViewer — Select in the photo view", () => {
  it("ticks the viewed photo, and the filmstrip shows it", () => {
    render(<Harness />);
    fireEvent.click(tileOpen("b", 2, 5));
    const toggle = screen.getByRole("button", { name: "Select" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(ticked()).toEqual(["b"]);
    expect(screen.getByRole("button", { name: "Selected" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "b.jpg, 2 of 5, selected" })).toBeTruthy();
    // Still on b: ticking is not moving.
    expect(title()).toBe("b.jpg");
  });

  it("unticking the viewed photo inside Selected shows the nearest survivor", () => {
    render(<Harness initial={["b", "c", "d"]} />);
    showSelected();
    fireEvent.click(tileOpen("c", 2, 3));
    fireEvent.click(screen.getByRole("button", { name: "Selected" }));
    expect(ticked()).toEqual(["b", "d"]);
    expect(title()).toBe("d.jpg");
    expect(position()).toMatch(/^2 of 2/);
  });

  it("the last untick there keeps the photo and widens to All", () => {
    render(<Harness initial={["c"]} />);
    showSelected();
    fireEvent.click(tileOpen("c", 1, 1));
    fireEvent.click(screen.getByRole("button", { name: "Selected" }));
    expect(title()).toBe("c.jpg");
    expect(position()).toMatch(/^3 of 5/);
    expect(screen.getByRole("button", { name: "All Photos" })).toBeTruthy();
  });
});

describe("GalleryViewer — Export (N)", () => {
  it("closes the viewer, then hands the same ticks to Export once", async () => {
    const onExport = vi.fn();
    render(<Harness initial={["a", "d"]} onExport={onExport} />);
    fireEvent.click(screen.getByRole("button", { name: "Export (2)" }));
    expect(probe.open).toBe(false);
    await waitFor(() => expect(onExport).toHaveBeenCalledTimes(1));
    // Closing kept the ticks for the dock.
    expect(ticked()).toEqual(["a", "d"]);
  });

  it("hands nothing over if the ticks emptied on the way", async () => {
    const onExport = vi.fn();
    render(<Harness initial={["a"]} onExport={onExport} />);
    fireEvent.click(screen.getByRole("button", { name: "Export (1)" }));
    act(() => probe.set(new Set()));
    await new Promise((r) => setTimeout(r, 20));
    expect(onExport).not.toHaveBeenCalled();
  });

  it("hands nothing over if the ticks changed on the way", async () => {
    const onExport = vi.fn();
    render(<Harness initial={["a", "b"]} onExport={onExport} />);
    fireEvent.click(screen.getByRole("button", { name: "Export (2)" }));
    act(() => probe.set(new Set(["a", "c"])));
    await new Promise((r) => setTimeout(r, 20));
    expect(onExport).not.toHaveBeenCalled();
  });

  it("✕ puts focus back on what opened the viewer", async () => {
    function Opener() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Full Screen</button>
          <GalleryViewer open={open} onOpenChange={setOpen} photos={photos} startId="c" onOpenInEditor={() => {}} />
        </>
      );
    }
    render(<Opener />);
    const opener = screen.getByRole("button", { name: "Full Screen" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(screen.getByRole("button", { name: "Close full-screen gallery" }));
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it("✕ is not an export", async () => {
    const onExport = vi.fn();
    render(<Harness initial={["a"]} onExport={onExport} />);
    fireEvent.click(screen.getByRole("button", { name: "Close full-screen gallery" }));
    await new Promise((r) => setTimeout(r, 20));
    expect(onExport).not.toHaveBeenCalled();
    expect(ticked()).toEqual(["a"]);
  });
});

describe("GalleryViewer — Batch and Compare keep their own ticks", () => {
  it.each([
    ["Batch", () => useToolStore.setState({ activeTool: "emoji" } as never)],
    ["Compare picking", () => useScreenshotCompareStore.setState({ picking: true } as never)],
  ])("%s: viewing works, selection controls are not drawn", (_name, enter) => {
    enter();
    render(<Harness initial={["a", "b"]} onExport={vi.fn()} />);
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryByRole("radiogroup", { name: "Show" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Export/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Clear selection" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Select by" })).toBeNull();
    fireEvent.click(tileOpen("b", 2, 5));
    expect(screen.queryByRole("button", { name: "Selected" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(title()).toBe("c.jpg");
    expect(ticked()).toEqual(["a", "b"]);
  });

  it("rechecks at the click: Batch opened under an open grid ticks nothing", () => {
    render(<Harness />);
    const box = check("a");
    useToolStore.setState({ activeTool: "emoji" } as never);
    fireEvent.click(box);
    expect(ticked()).toEqual([]);
  });
});
