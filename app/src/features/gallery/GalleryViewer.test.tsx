// @vitest-environment jsdom
//
// The full-screen gallery: opens on the canvas photo, flips by arrow button,
// arrow key, Home / End and filmstrip, stops at the ends, and "Open in Editor"
// hands the photo to the canvas and closes. The original's loading itself is
// useViewerOriginal's (its own test); here it never resolves, so the stage
// shows the thumbnail stand-in.
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { PhotoEntry } from "./GalleryBar";

vi.mock("@/lib/dexie/originalsAdapter", () => ({
  getOriginalAsBlobUrl: vi.fn(() => new Promise<string | null>(() => {})),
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

function open(startId: string | null = "b") {
  const onOpenChange = vi.fn();
  const onOpenInEditor = vi.fn();
  render(
    <GalleryViewer
      open
      onOpenChange={onOpenChange}
      photos={photos}
      startId={startId}
      onOpenInEditor={onOpenInEditor}
    />,
  );
  return { onOpenChange, onOpenInEditor };
}

const position = () => screen.getByTestId("gallery-viewer-position").textContent;
const title = () => screen.getByRole("dialog").querySelector("h2")?.textContent;

describe("GalleryViewer", () => {
  it("opens on the canvas photo, named, with its place in the gallery", () => {
    open("b");
    expect(screen.getByRole("dialog", { name: "b" })).toBeTruthy();
    expect(position()).toMatch(/^2 of 3/);
    // The original is still loading: the thumbnail stands in.
    expect(screen.getAllByTestId("thumb").length).toBeGreaterThan(0);
    expect(screen.getByRole("status").textContent).toBe("Loading b");
  });

  it("falls back to the first photo when the start one is not in the gallery", () => {
    open("gone");
    expect(position()).toMatch(/^1 of 3/);
  });

  it("flips with the arrow buttons and stops at the ends", () => {
    open("b");
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(title()).toBe("c");
    expect((screen.getByRole("button", { name: "Next photo" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(title()).toBe("a");
    expect((screen.getByRole("button", { name: "Previous photo" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("flips with ← → Home End on the dialog", () => {
    open("a");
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

  it("leaves modified arrows to the app (Alt+← is not a flip)", () => {
    open("a");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight", altKey: true });
    expect(title()).toBe("a");
  });

  it("jumps from the filmstrip, which marks the current photo", () => {
    open("a");
    const strip = screen.getByRole("group", { name: "Photos" });
    const tiles = strip.querySelectorAll("button");
    expect(tiles).toHaveLength(3);
    expect(tiles[0]!.getAttribute("aria-current")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "c, 3 of 3" }));
    expect(title()).toBe("c");
    expect(screen.getByRole("button", { name: "c, 3 of 3" }).getAttribute("aria-current")).toBe("true");
  });

  it("Open in Editor hands the current photo to the canvas and closes", () => {
    const { onOpenInEditor, onOpenChange } = open("b");
    fireEvent.click(screen.getByRole("button", { name: "Open in Editor" }));
    expect(onOpenInEditor).toHaveBeenCalledWith(photos[1]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes from its close button", () => {
    const { onOpenChange } = open("b");
    fireEvent.click(screen.getByRole("button", { name: "Close full-screen gallery" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("draws no arrows or filmstrip for a single photo", () => {
    render(
      <GalleryViewer open onOpenChange={() => {}} photos={[photo("solo")]} startId="solo" onOpenInEditor={() => {}} />,
    );
    expect(position()).toMatch(/^1 of 1/);
    expect(screen.queryByRole("group", { name: "Photos" })).toBeNull();
    expect(screen.getByRole("button", { name: "Next photo", hidden: true }).className).toContain("invisible");
  });
});

describe("GalleryViewer when the gallery changes under it", () => {
  it("shows the photo that took the deleted one's place", () => {
    const props = { open: true, onOpenChange: () => {}, startId: "b", onOpenInEditor: () => {} };
    const { rerender } = render(<GalleryViewer {...props} photos={photos} />);
    expect(title()).toBe("b");
    rerender(<GalleryViewer {...props} photos={[photos[0]!, photos[2]!]} />);
    expect(title()).toBe("c");
    expect(position()).toMatch(/^2 of 2/);
  });
});
