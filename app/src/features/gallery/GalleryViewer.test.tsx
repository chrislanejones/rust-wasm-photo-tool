// @vitest-environment jsdom
//
// The full-screen gallery opens as a GRID of every photo, the canvas photo
// marked. Clicking one opens the PHOTO view, which flips by arrow button,
// arrow key, Home / End and filmstrip and stops at the ends. Esc goes back a
// step (photo → grid → closed), "All Photos" goes back to the grid, and
// "Open in Editor" hands the photo to the canvas and closes. The original's
// loading itself is useViewerOriginal's (its own test); here it never
// resolves, so the photo view shows the thumbnail stand-in.
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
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
  name: id,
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
const photos = ["a", "b", "c"].map(photo);

function open(startId: string | null = "b", list = photos) {
  const onOpenChange = vi.fn();
  const onOpenInEditor = vi.fn();
  const props = { open: true, onOpenChange, startId, onOpenInEditor };
  const view = render(<GalleryViewer {...props} photos={list} />);
  return { onOpenChange, onOpenInEditor, rerender: (next: PhotoEntry[]) => view.rerender(<GalleryViewer {...props} photos={next} />) };
}

const position = () => screen.getByTestId("gallery-viewer-position").textContent;
const title = () => screen.getByRole("dialog").querySelector("h2")?.textContent;
const grid = () => screen.queryByRole("group", { name: "All photos" });
/** Click a photo in the grid, by its 1-based place. */
const openPhoto = (name: string, n: number, of = photos.length) =>
  fireEvent.click(screen.getByRole("button", { name: `${name}, ${n} of ${of}` }));
const escape = () => fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });

describe("GalleryViewer — the grid it opens on", () => {
  it("shows every photo as a tile, the canvas photo marked and focused", () => {
    open("b");
    expect(screen.getByRole("dialog", { name: "Gallery" })).toBeTruthy();
    expect(position()).toBe("3 photos");
    const tiles = grid()!.querySelectorAll("button");
    expect(tiles).toHaveLength(3);
    expect(tiles[1]!.getAttribute("aria-current")).toBe("true");
    expect(document.activeElement).toBe(tiles[1]);
  });

  it("reads no full-size original until a photo is opened", () => {
    reads.keys.length = 0;
    open("b");
    expect(reads.keys).toEqual([]);
    openPhoto("c", 3);
    expect(reads.keys).toEqual(["key-c"]);
  });

  it("opens the photo you click, not the canvas photo", () => {
    open("b");
    openPhoto("c", 3);
    expect(grid()).toBeNull();
    expect(screen.getByRole("dialog", { name: "c" })).toBeTruthy();
    expect(position()).toMatch(/^3 of 3/);
    // The original is still loading: the thumbnail stands in.
    expect(screen.getByRole("status").textContent).toBe("Loading c");
  });

  it("says '1 photo' for one", () => {
    open("solo", [photo("solo")]);
    expect(position()).toBe("1 photo");
  });

  it("Esc on the grid closes the viewer", () => {
    const { onOpenChange } = open("b");
    escape();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("GalleryViewer — the photo view", () => {
  it("flips with the arrow buttons and stops at the ends", () => {
    open("b");
    openPhoto("b", 2);
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(title()).toBe("c");
    expect((screen.getByRole("button", { name: "Next photo" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(title()).toBe("a");
    expect((screen.getByRole("button", { name: "Previous photo" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("flips with ← → Home End, even with focus on the dialog itself", () => {
    open("a");
    openPhoto("a", 1);
    const dialog = screen.getByRole("dialog");
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    expect(title()).toBe("b");
    fireEvent.keyDown(dialog, { key: "End" });
    expect(title()).toBe("c");
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    expect(title()).toBe("c");
    fireEvent.keyDown(dialog, { key: "Home" });
    expect(title()).toBe("a");
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    expect(title()).toBe("a");
  });

  it("a modified arrow is not a flip (Alt+←)", () => {
    open("a");
    openPhoto("a", 1);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight", altKey: true });
    expect(title()).toBe("a");
  });

  it("does not flip from the grid: arrows there are not the photo view's", () => {
    open("a");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });
    expect(grid()).not.toBeNull();
    expect(title()).toBe("Gallery");
  });

  it("jumps from the filmstrip, which marks the current photo", () => {
    open("a");
    openPhoto("a", 1);
    const tiles = screen.getByRole("group", { name: "Photos" }).querySelectorAll("button");
    expect(tiles).toHaveLength(3);
    expect(tiles[0]!.getAttribute("aria-current")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "c, 3 of 3" }));
    expect(title()).toBe("c");
    expect(screen.getByRole("button", { name: "c, 3 of 3" }).getAttribute("aria-current")).toBe("true");
  });

  it("moves focus to All Photos, so Esc and Tab start inside the dialog", () => {
    open("a");
    openPhoto("b", 2);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "All Photos" }));
  });

  it("All Photos goes back to the grid, marking and focusing the photo you were on", () => {
    open("a");
    openPhoto("a", 1);
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    fireEvent.click(screen.getByRole("button", { name: "All Photos" }));
    const tiles = grid()!.querySelectorAll("button");
    expect(tiles[1]!.getAttribute("aria-current")).toBe("true");
    expect(document.activeElement).toBe(tiles[1]);
  });

  it("Esc goes back to the grid instead of closing; a second Esc closes", () => {
    const { onOpenChange } = open("b");
    openPhoto("c", 3);
    escape();
    expect(grid()).not.toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
    escape();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("Open in Editor hands the current photo to the canvas and closes", () => {
    const { onOpenInEditor, onOpenChange } = open("a");
    openPhoto("b", 2);
    fireEvent.click(screen.getByRole("button", { name: "Open in Editor" }));
    expect(onOpenInEditor).toHaveBeenCalledWith(photos[1]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("✕ closes from the photo view, not just back to the grid", () => {
    const { onOpenChange } = open("b");
    openPhoto("b", 2);
    fireEvent.click(screen.getByRole("button", { name: "Close full-screen gallery" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("draws no arrows or filmstrip for a single photo", () => {
    open("solo", [photo("solo")]);
    openPhoto("solo", 1, 1);
    expect(position()).toMatch(/^1 of 1/);
    expect(screen.queryByRole("group", { name: "Photos" })).toBeNull();
    expect(screen.getByRole("button", { name: "Next photo", hidden: true }).className).toContain("invisible");
  });

  it("shows the photo that took the deleted one's place", () => {
    const { rerender } = open("a");
    openPhoto("b", 2);
    rerender([photos[0]!, photos[2]!]);
    expect(title()).toBe("c");
    expect(position()).toMatch(/^2 of 2/);
  });
});

describe("GalleryViewer — its keys stay in it", () => {
  // The editor's shortcuts listen on the window. Focus is on the dialog itself
  // once a grid tile has opened a photo, so Enter would apply a crop you can't
  // see, and Ctrl+Z would undo on the canvas behind.
  it.each([
    ["Enter", {}],
    ["z", { ctrlKey: true }],
    ["Delete", {}],
    [" ", {}],
    ["f", { altKey: true }],
  ])("%s never reaches the editor behind it", (key, mods) => {
    const editor = vi.fn();
    window.addEventListener("keydown", editor);
    try {
      open("b");
      fireEvent.keyDown(screen.getByRole("dialog"), { key, ...mods });
      openPhoto("b", 2);
      fireEvent.keyDown(screen.getByRole("dialog"), { key, ...mods });
      expect(editor).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("keydown", editor);
    }
  });

  it("still flips, goes back and closes by key", () => {
    const { onOpenChange } = open("a");
    openPhoto("a", 1);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });
    expect(title()).toBe("b");
    escape();
    expect(grid()).not.toBeNull();
    escape();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
