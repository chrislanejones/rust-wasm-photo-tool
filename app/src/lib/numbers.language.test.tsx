// @vitest-environment jsdom
//
// File sizes and decimals in the app's language: "1,5 Mo" in French, "1,5 MB"
// in Spanish, and English as it was. KB and MB stay 1,000-based in all of them
// (sizeUnits.test.ts).
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SizeSlider } from "@/components/ui/size-slider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StatusBar } from "@/components/StatusBar/StatusBar";
import { ImageMetaPanel } from "@/components/ImageMetaPanel";
import { SelectByMenu } from "@/features/gallery/SelectByMenu";
import type { CloneStampState } from "@/hooks/useCloneStamp";
import { decimalKb } from "./exportUnderLimit";
import { decimalSize } from "./fileSavings";
import { formatBytes } from "./format";
import { showLanguage } from "./i18n";
import { formatStorage } from "./quota";
import { parseSize } from "./selectBy";

vi.mock("@/hooks/useUploadDimensions", () => ({ useUploadDimensions: () => null }));
vi.mock("@/lib/dexie/originalsAdapter", () => ({
  getOriginal: async () => ({ bytes: new ArrayBuffer(4), mimeType: "image/jpeg" }),
}));
vi.mock("@/lib/exif", () => ({ parseExifFromImage: () => ({ exposure: "1.3s", fNumber: "f/2.8", iso: 100 }) }));

type Language = "en-US" | "es" | "fr";
/** French puts a no-break space before the unit. */
const plain = (s: string | null) => s?.replace(/\s/g, " ");
const inLanguage = (l: Language) => act(async () => { await showLanguage(l); });

beforeEach(() => inLanguage("en-US"));
afterEach(async () => {
  cleanup();
  await inLanguage("en-US");
});

describe.each([
  ["en-US", "1.5 MB", "1,500 KB", "… KB"],
  ["es", "1,5 MB", "1500 KB", "… KB"],
  ["fr", "1,5 Mo", "1 500 Ko", "… Ko"],
] as const)("a file of 1,500,000 bytes in %s", (language, mb, kb, none) => {
  beforeEach(() => inLanguage(language));

  it("reads the same in Resize & Compress, the galleries, Storage and Export", () => {
    expect(plain(formatBytes(1_500_000))).toBe(mb);
    expect(plain(decimalSize(1_500_000))).toBe(mb);
    expect(plain(formatStorage(1_500_000))).toBe(mb);
    expect(plain(decimalKb(1_500_000))).toBe(kb);
  });

  it("the status bar's size has the language's unit before there is a file", () => {
    render(<TooltipProvider><StatusBar state={{ width: 3, height: 2 } as CloneStampState} fileSize={null} /></TooltipProvider>);
    expect(plain(screen.getByTestId("status-file-size").textContent)).toBe(none.replace("…", "—"));
  });
});

describe("decimals outside file sizes", () => {
  it.each([["en-US", "1.15"], ["es", "1,15"], ["fr", "1,15"]] as const)("a slider says its value in %s", async (language, said) => {
    await inLanguage(language);
    render(<TooltipProvider><SizeSlider label="Gamma" value={115} onChange={() => {}} min={10} max={500} valueScale={100} /></TooltipProvider>);
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe(said);
  });

  it.each([["en-US", "1.3s · f/2.8 · ISO 100"], ["fr", "1,3s · f/2,8 · ISO 100"]] as const)("the camera's exposure in %s", async (language, line) => {
    await inLanguage(language);
    render(<ImageMetaPanel active meta={{ photoId: "p", name: "a", mimeType: "image/jpeg", uploadKey: "k" }} />);
    expect(await screen.findByText(line)).toBeTruthy();
  });
});

describe("a size typed into Select by › Larger than", () => {
  it("is read the way the language writes it", async () => {
    // In English a comma is not a decimal point, and never was one here.
    expect(parseSize("1,5 MB")).toBeNull();
    await inLanguage("fr");
    expect(parseSize("1,5 Mo")).toBe(1_500_000);
    expect(parseSize("300 Ko")).toBe(300_000);
    expect(parseSize("900 o")).toBe(900);
    expect(parseSize("1.5 MB")).toBe(1_500_000);
    await inLanguage("es");
    expect(parseSize("1,5 MB")).toBe(1_500_000);
  });

  it.each([["en-US", "500 KB"], ["fr", "500 Ko"]] as const)("starts at half a megabyte in %s", async (language, start) => {
    await inLanguage(language);
    const { container } = render(<TooltipProvider><SelectByMenu /></TooltipProvider>);
    fireEvent.click(container.querySelector("button")!);
    fireEvent.click(screen.getAllByRole("menuitem").find((b) => /arger|lus (lourd|grand)|upérieur|…/.test(b.textContent!))!);
    expect((screen.getByRole("textbox") as HTMLInputElement).value.replace(/\s/g, " ")).toBe(start);
    expect((screen.getByRole("textbox").closest("form")!.querySelector("button") as HTMLButtonElement).disabled).toBe(false);
  });
});
