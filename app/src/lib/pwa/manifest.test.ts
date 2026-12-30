import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { IHORSE_EXTENSION, IHORSE_MIMETYPE } from "@/lib/ihorse/format";

// The install manifest (ADR-123, question 1 (a): manifest only). It is a
// static file nothing imports, so only a test says when it stops matching the
// app: a renamed icon, a new background, a service worker nobody asked for.
const APP = join(__dirname, "..", "..", "..");
const PUBLIC = join(APP, "public");
const html = readFileSync(join(APP, "index.html"), "utf8");
const css = readFileSync(join(APP, "src", "styles.css"), "utf8");

interface Icon { src: string; sizes: string; type: string; purpose?: string }
interface Manifest { [k: string]: unknown; icons: Icon[] }
const manifest = (): Manifest => JSON.parse(readFileSync(join(PUBLIC, "manifest.webmanifest"), "utf8")) as Manifest;

/** A PNG's own width and height, from its header. */
function pngSize(file: string): string {
  const b = readFileSync(file);
  expect(b.subarray(1, 4).toString(), `${file} is a PNG`).toBe("PNG");
  return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
}

/** --bg-primary, light (:root) then dark (.dark). */
const [LIGHT, DARK] = [...css.matchAll(/--bg-primary:\s*(#[0-9a-f]{6})/gi)].map((m) => m[1].toLowerCase());

describe("the install manifest", () => {
  it("is linked, and opens the editor in its own window", () => {
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(manifest()).toMatchObject({
      id: "/", name: "Image Horse", short_name: "Image Horse",
      start_url: "/", scope: "/", display: "standalone",
    });
  });

  it("has every icon it names, at the size it says, with one of its own for round masks", () => {
    const { icons } = manifest();
    for (const i of icons) expect(pngSize(join(PUBLIC, i.src)), i.src).toBe(i.sizes);
    expect(icons.filter((i) => !i.purpose).map((i) => i.sizes)).toEqual(["192x192", "512x512"]);
    const [maskable] = icons.filter((i) => i.purpose === "maskable");
    expect(maskable?.sizes).toBe("512x512");
    expect(icons.filter((i) => i.src === maskable.src), "a file of its own").toHaveLength(1);
  });

  it("gives iOS its icon in the page", () => {
    expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" />');
    expect(pngSize(join(PUBLIC, "apple-touch-icon.png"))).toBe("180x180");
  });

  it("wears the editor's own colors: the dark theme here, light from the page's theme-color", () => {
    const m = manifest();
    expect(m.background_color).toBe(DARK);
    expect(m.theme_color).toBe(DARK);
    expect(html, "the theme guard sets both").toContain(`dark ? "${DARK}" : "${LIGHT}"`);
  });

  it("opens a .ihorse from the desktop in the window that is already open (ADR-117 §6)", () => {
    const m = manifest();
    expect(m.file_handlers).toEqual([
      { action: "/", accept: { [IHORSE_MIMETYPE]: [IHORSE_EXTENSION] } },
    ]);
    // focus-existing hands the file to the open window's launchQueue instead
    // of starting a second editor beside it; "auto" where that isn't known.
    expect(m.launch_handler).toEqual({ client_mode: ["focus-existing", "auto"] });
  });

  it("asks for no service worker: nothing in it needs one", () => {
    const m = manifest();
    expect(m.serviceworker).toBeUndefined();
    expect(m.share_target).toBeUndefined();
    expect(existsSync(join(PUBLIC, "sw.js"))).toBe(false);
  });
});
