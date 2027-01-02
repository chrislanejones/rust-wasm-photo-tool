// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { cellId, defaultCells, responsiveHtml, setFileName, setRows, type SetFormat } from "./responsiveSet";

const sizes = (w: number, h: number) => setRows(w, h).filter((r) => r.height !== null).map((r) => `${r.width}x${r.height}`);

describe("the sizes", () => {
  it("a 4:3 photo gets all four, and ten files to start with", () => {
    expect(sizes(2048, 1536)).toEqual(["480x360", "768x576", "1200x900", "1920x1440"]);
    expect(defaultCells(setRows(2048, 1536)).map(cellId)).toEqual([
      "480.webp", "480.avif", "768.webp", "768.avif",
      "1200.webp", "1200.avif", "1200.jpeg", "1920.webp", "1920.avif", "1920.jpeg",
    ]);
  });
  it("never enlarges: wider sizes stay listed, without a height", () => {
    expect(sizes(900, 600)).toEqual(["480x320", "768x512"]);
    expect(setRows(900, 600).map((r) => r.width)).toEqual([480, 768, 1200, 1920]);
    expect(defaultCells(setRows(900, 600))).toHaveLength(4);
  });
  it("under 480 px offers the image's own width, once, in every format", () => {
    expect(sizes(320, 200)).toEqual(["320x200"]);
    expect(defaultCells(setRows(320, 200)).map(cellId)).toEqual(["320.webp", "320.avif", "320.jpeg"]);
    // Exactly a listed width is that size, not a second copy of it.
    expect(sizes(480, 300)).toEqual(["480x300"]);
  });
  it("a sliver keeps at least one pixel of height", () => expect(sizes(2000, 1)).toContain("480x1"));
});

it("names are the stem, the width and the format's extension, safe for a file system", () => {
  expect(setFileName("naji", { width: 480, format: "webp" }, 360)).toBe("naji-480.webp");
  expect(setFileName("naji", { width: 1200, format: "jpeg" }, 900)).toBe("naji-1200.jpg");
  expect(setFileName('a"b/{width}', { width: 480, format: "avif" }, 360)).toBe("ab{width}-480.avif");
});

describe("the HTML example", () => {
  const file = (width: number, format: SetFormat, stem = "naji") => ({
    width, format, height: (width * 3) / 4, name: setFileName(stem, { width, format }, 1),
  });
  const text = { lang: "en-US", title: "naji", alt: "", sizesNote: "a sample" };
  const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");

  it("lists AVIF, then WebP, then a JPEG <img>, with its real size", () => {
    const d = parse(responsiveHtml([file(480, "webp"), file(1200, "jpeg"), file(480, "avif"), file(1200, "webp")], text));
    expect([...d.querySelectorAll("source")].map((s) => [s.type, s.getAttribute("srcset")])).toEqual([
      ["image/avif", "naji-480.avif 480w"],
      ["image/webp", "naji-480.webp 480w, naji-1200.webp 1200w"],
    ]);
    const img = d.querySelector("picture > img")!;
    expect(["src", "srcset", "sizes", "width", "height"].map((a) => img.getAttribute(a))).toEqual([
      "naji-1200.jpg", "naji-1200.jpg 1200w", "100vw", "1200", "900",
    ]);
  });
  it("without a JPEG the next best format is the <img>, not listed twice", () => {
    const d = parse(responsiveHtml([file(480, "webp"), file(480, "avif")], text));
    expect(d.querySelectorAll("source")).toHaveLength(1);
    expect(d.querySelector("img")!.getAttribute("src")).toBe("naji-480.webp");
  });
  it("escapes what a person typed, and encodes names a srcset would split", () => {
    const alt = `"><script>alert('x')</script> & co`;
    const stem = "it's 50%, a & b";
    const html = responsiveHtml([file(480, "webp", stem), file(768, "webp", stem)], { ...text, title: stem, alt });
    const d = parse(html);
    expect(d.querySelector("script")).toBeNull();
    expect(d.querySelector("img")!.alt).toBe(alt);
    expect(d.title).toBe(stem);
    const entries = d.querySelector("img")!.srcset.split(", ");
    expect(entries.map((e) => decodeURIComponent(e.split(" ")[0]!))).toEqual([`${stem}-480.webp`, `${stem}-768.webp`]);
  });
});
