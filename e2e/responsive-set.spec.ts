import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { installAnnotationProbe } from "./annotation-benchmark-harness";
import { composite, decode, documentState, download, open, openExport, samePixels, type Px } from "./export-limit-harness";

// Export › Responsive set with the real encoders: every file in the ZIP is
// what its name says, the HTML example opens from disk, and nothing in the
// editor moves.

const JSZip = createRequire(join(__dirname, "../app/package.json"))("jszip") as typeof import("jszip");
const TIFF = readFileSync(join(__dirname, "../tests/fixtures/exif/source_a.tiff"));

/** A file made in the page: a gradient with small type, or a clear hole. */
async function picture(page: Page, w: number, h: number, opts: { hole?: boolean; jpeg?: boolean } = {}): Promise<Buffer> {
  const b64 = await page.evaluate(
    async ({ w, h, hole, jpeg }) => {
      const c = new OffscreenCanvas(w, h);
      const x = c.getContext("2d")!;
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#1d4e89");
      g.addColorStop(1, "#f7b267");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#fff";
      x.font = `${Math.round(h / 20)}px sans-serif`;
      for (let y = 1; y < 12; y++) x.fillText("Small type that should stay readable", w * 0.05, (h * y) / 12);
      if (hole) x.clearRect(w / 4, h / 4, w / 2, h / 2);
      const blob = await c.convertToBlob({ type: jpeg ? "image/jpeg" : "image/png", quality: 0.95 });
      return await new Promise<string>((res) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(",")[1]);
        r.readAsDataURL(blob);
      });
    },
    { w, h, hole: !!opts.hole, jpeg: !!opts.jpeg },
  );
  return Buffer.from(b64, "base64");
}

/** The test TIFF (GPS, "TestCam") spliced in after SOI. */
function withExif(jpeg: Buffer): Buffer {
  const id = Buffer.from("Exif\0\0", "latin1");
  const len = 2 + id.length + TIFF.length;
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1, len >> 8, len & 0xff]), id, TIFF, jpeg.subarray(2)]);
}

async function put(page: Page, name: string, buffer: Buffer, width: number) {
  await page.locator('input[type="file"]').first().setInputFiles({ name, mimeType: name.endsWith("jpg") ? "image/jpeg" : "image/png", buffer });
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width"), { timeout: 30_000 }).toBe(String(width));
  await installAnnotationProbe(page);
}

async function openSet(page: Page, dialog: Locator) {
  await dialog.getByRole("button", { name: "Responsive set…" }).click();
  const set = page.getByTestId("responsive-set");
  await expect(set.getByTestId("responsive-set-source")).toBeVisible({ timeout: 20_000 });
  return set;
}
const status = (set: Locator) => set.getByTestId("responsive-set-status");
const go = (set: Locator) => set.getByRole("button", { name: /^(Download ZIP|Try again|Make the other)/ });

async function unzip(bytes: Buffer): Promise<Map<string, Buffer>> {
  const zip = await JSZip.loadAsync(bytes);
  return new Map(await Promise.all(Object.values(zip.files).map(async (f) => [f.name, await f.async("nodebuffer")] as const)));
}

/** What the bytes are, by their own signature. */
function typeOf(b: Buffer): string {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("latin1", 4, 12) === "ftypavif") return "image/avif";
  return b.toString("hex", 0, 8);
}
const TYPE: Record<string, string> = { jpg: "image/jpeg", webp: "image/webp", avif: "image/avif" };

/** name → "W×H", having checked each file's signature against its name. */
async function check(page: Page, files: Map<string, Buffer>): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [name, bytes] of files) {
    if (name === "index.html") continue;
    const type = TYPE[name.split(".").pop()!]!;
    expect(typeOf(bytes), name).toBe(type);
    const img = await decode(page, bytes, type);
    out[name] = `${img.w}×${img.h}`;
  }
  return out;
}
const at = (p: Px, x: number, y: number) => [...p.px.subarray((Math.round(y * p.h) * p.w + Math.round(x * p.w)) * 4).subarray(0, 4)];

/** Write the ZIP out and open its page from disk, as a person would. */
async function openExample(page: Page, files: Map<string, Buffer>) {
  const dir = mkdtempSync(join(tmpdir(), "responsive-set-"));
  for (const [name, bytes] of files) writeFileSync(join(dir, name), bytes);
  const tab = await page.context().newPage();
  await tab.goto(pathToFileURL(join(dir, "index.html")).href);
  const r = await tab.evaluate(async () => {
    const img = document.querySelector("img")!;
    await img.decode();
    const names = [...document.querySelectorAll("source, img")].flatMap((el) =>
      (el.getAttribute("srcset") ?? "").split(", ").map((e) => decodeURIComponent(e.split(" ")[0])),
    );
    return {
      names: [...names, decodeURIComponent(img.getAttribute("src")!)],
      current: decodeURIComponent(img.currentSrc.split("/").pop()!),
      types: [...document.querySelectorAll("source")].map((s) => s.type),
      alt: img.alt,
      size: `${img.getAttribute("width")}×${img.getAttribute("height")}`,
      scripts: document.scripts.length,
    };
  });
  await tab.close();
  return r;
}

test("the sample: ten images from a 4000×3000 photo, right in type, size, name and camera info, and a page that works", async ({ page }) => {
  await open(page);
  await put(page, "naji.jpg", withExif(await picture(page, 4000, 3000, { jpeg: true })), 2048);
  const before = { doc: await documentState(page), px: await composite(page) };
  let dialog = await openExport(page, "WebP");
  await dialog.getByRole("button", { name: /^Privacy & Metadata/ }).click();
  await dialog.getByRole("radio", { name: "Remove location", exact: true }).click();
  const plain = await download(page, () => dialog.getByRole("button", { name: "Download WebP" }).click());

  dialog = await openExport(page, "WebP");
  const set = await openSet(page, dialog);
  await expect(status(set)).toHaveText("10 images to make.");
  const first = await unzip((await download(page, () => go(set).click())).bytes);
  const want = Object.fromEntries(
    [[480, 360], [768, 576], [1200, 900], [1920, 1440]].flatMap(([w, h]) =>
      ["webp", "avif", ...(w >= 1200 ? ["jpg"] : [])].map((e) => [`naji-${w}.${e}`, `${w}×${h}`]),
    ),
  );
  expect(await check(page, first)).toEqual(want);
  const total = [...first.values()].reduce((s, b) => s + b.length, 0);
  await expect(status(set)).toHaveText(`10 images · ${Math.ceil(total / 1000).toLocaleString("en-US")} KB in total.`);
  // Camera kept, place removed: in every format that can carry it.
  for (const [name, bytes] of first) {
    expect(bytes.includes("TestCam"), name).toBe(!name.endsWith("avif"));
    expect(bytes.includes(Buffer.from([0x25, 0, 0, 0, 1, 0, 0, 0, 0x2e, 0, 0, 0])), name).toBe(false);
  }

  // The page, from the same files: eleven entries, every name there.
  await set.getByRole("switch", { name: "Include HTML example" }).click();
  await set.getByLabel("Alt text").fill(`"Naji" <b>& co</b>`);
  await expect(status(set)).toContainText("Plus 1 HTML file.");
  const second = await unzip((await download(page, () => go(set).click())).bytes);
  expect(second.size).toBe(11);
  for (const [name, bytes] of first) expect(second.get(name)!.equals(bytes), name).toBe(true);
  const shown = await openExample(page, second);
  expect(shown.names.filter((n) => !second.has(n))).toEqual([]);
  expect(shown).toMatchObject({
    types: ["image/avif", "image/webp"],
    alt: `"Naji" <b>& co</b>`,
    size: "1920×1440",
    scripts: 0,
  });
  expect(shown.current).toMatch(/\.avif$/);

  // Nothing moved, and the plain download still writes what it did.
  await set.getByRole("button", { name: "Close", exact: true }).last().click();
  expect(await documentState(page)).toEqual(before.doc);
  expect(samePixels(await composite(page), before.px)).toBe(true);
  await expect(page.locator(".photo-thumb")).toHaveCount(1);
  const again = await download(page, () => dialog.getByRole("button", { name: "Download WebP" }).click());
  expect(again.dl.suggestedFilename()).toBe("naji-revised.webp");
  expect(again.bytes.equals(plain.bytes)).toBe(true);
});

test("a 900 px photo with a quote in its name: two sizes, and its page still finds them", async ({ page }) => {
  await open(page);
  await put(page, `it's 50%, "a" & b.png`, await picture(page, 900, 600), 900);
  const set = await openSet(page, await openExport(page, "JPEG"));
  await expect(status(set)).toHaveText("4 images to make.");
  await expect(set.getByText("Wider than the image")).toHaveCount(2);
  await expect(set.getByRole("checkbox", { name: "1200 px WebP" })).toBeDisabled();
  // Each click unticks the first one left.
  for (let left = 4; left > 0; left--) await set.getByRole("checkbox", { checked: true }).first().click();
  await expect(status(set)).toHaveText("Tick at least one size.");
  await expect(go(set)).toBeDisabled();
  for (const name of ["480 px WebP", "768 px WebP"]) await set.getByRole("checkbox", { name }).click();
  await set.getByRole("switch", { name: "Include HTML example" }).click();
  const files = await unzip((await download(page, () => go(set).click())).bytes);
  expect(await check(page, files)).toEqual({ "it's 50%, a & b-480.webp": "480×320", "it's 50%, a & b-768.webp": "768×512" });
  const shown = await openExample(page, files);
  expect(shown.names.filter((n) => !files.has(n))).toEqual([]);
  expect(shown.size).toBe("768×512");
});

test("a 320 px photo with a clear hole: its own size, WebP and AVIF clear, JPEG white", async ({ page }) => {
  await open(page);
  await put(page, "small.png", await picture(page, 320, 240, { hole: true }), 320);
  const set = await openSet(page, await openExport(page, "PNG"));
  await expect(set.getByText("The image's own size")).toBeVisible();
  await expect(set.getByText("JPEG has no transparency: clear areas become white.")).toBeVisible();
  const files = await unzip((await download(page, () => go(set).click())).bytes);
  expect(await check(page, files)).toEqual({ "small-320.webp": "320×240", "small-320.avif": "320×240", "small-320.jpg": "320×240" });
  for (const ext of ["webp", "avif"]) expect(at(await decode(page, files.get(`small-320.${ext}`)!, TYPE[ext]!), 0.5, 0.5)[3], ext).toBe(0);
  const white = at(await decode(page, files.get("small-320.jpg")!, "image/jpeg"), 0.5, 0.5);
  for (const v of white) expect(v).toBeGreaterThan(250);
});

test("an AVIF encoder that won't load: those files are named, none is a PNG in disguise, the rest can be had", async ({ page }) => {
  await open(page);
  await page.route(/avif.*\.wasm/i, (r) => r.abort());
  await put(page, "naji.png", await picture(page, 900, 600), 900);
  const set = await openSet(page, await openExport(page, "WebP"));
  let downloads = 0;
  page.on("download", () => downloads++);
  await go(set).click();
  await expect(status(set)).toContainText("Couldn't make naji-480.avif, naji-768.avif.", { timeout: 30_000 });
  await expect(status(set)).toContainText("2 of 4 images are ready.");
  expect(downloads).toBe(0);
  const files = await unzip((await download(page, () => set.getByRole("button", { name: "Download finished (2)" }).click())).bytes);
  expect(Object.keys(await check(page, files))).toEqual(["naji-480.webp", "naji-768.webp"]);
});

test("Stop between files: nothing downloads, and the rest can be made", async ({ page }) => {
  await open(page);
  await put(page, "naji.png", await picture(page, 2048, 1536), 2048);
  const set = await openSet(page, await openExport(page, "WebP"));
  let downloads = 0;
  page.on("download", () => downloads++);
  await go(set).click();
  await set.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(status(set)).toHaveText(/^\d of 10 images are ready\.$/, { timeout: 30_000 });
  expect(downloads).toBe(0);
  const files = await unzip((await download(page, () => set.getByRole("button", { name: /^Make the other/ }).click())).bytes);
  expect(files.size).toBe(10);
});

test("the three days together: resize once, pick a quality by eye, make the set from the edited photo", async ({ page }) => {
  await open(page, { width: 1600, height: 1200 });
  await put(page, "naji.jpg", await picture(page, 4000, 3000, { jpeg: true }), 2048);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Resize & Compress", exact: true }).first().click();
  const opts = page.getByRole("region", { name: "Tool options" });
  await opts.getByRole("radio", { name: "Grid" }).click();
  await opts.getByRole("gridcell", { name: /^50 percent scale, quality 80,/ }).click();
  await opts.getByRole("button", { name: /^Apply/ }).click();
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width"), { timeout: 30_000 }).toBe("1024");
  const after = await documentState(page);
  expect([after.w, after.h]).toEqual([1024, 768]);

  const dialog = await openExport(page, "WebP");
  await dialog.getByRole("button", { name: "Compare qualities…" }).click();
  const proof = page.getByTestId("quality-proof");
  await proof.getByRole("radio", { name: /^Quality 70,/ }).click({ timeout: 30_000 });
  await proof.getByRole("button", { name: "Use quality 70" }).click();

  const set = await openSet(page, dialog);
  await expect(set.getByTestId("responsive-set-source")).toContainText("From 1,024 × 768 · Quality 70");
  const files = await unzip((await download(page, () => go(set).click())).bytes);
  expect(await check(page, files)).toEqual({
    "naji-480.webp": "480×360", "naji-480.avif": "480×360", "naji-768.webp": "768×576", "naji-768.avif": "768×576",
  });
  // One resize in History, and the set added none.
  expect(await documentState(page)).toEqual(after);
});

for (const [name, width, height] of [["wide", 1600, 1200], ["laptop", 1366, 768], ["short", 1024, 600], ["docked", 640, 400]] as const) {
  for (const locale of ["en-US", "en-GB", "es-ES", "fr-FR"]) {
    test.describe(`${name} ${locale}`, () => {
      test.use({ locale });
      test(`${width}×${height} ${locale}: everything reachable, nothing sideways`, async ({ page }) => {
        await open(page);
        await put(page, "naji.png", await picture(page, 900, 600), 900);
        await page.getByRole("button", { name: /^(Export|Exportar|Exporter)$/ }).first().click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await page.setViewportSize({ width, height });
        // A dock-width window greets once with a notice, over the dialog.
        if (width <= 1275) {
          const dialogs = page.locator('[role="dialog"]');
          await expect(dialogs).toHaveCount(2);
          await dialogs.last().getByRole("button").last().click();
          await expect(dialogs).toHaveCount(1);
        }
        await dialog.getByTestId("responsive-set-open").click();
        const set = page.getByTestId("responsive-set");
        await set.getByRole("switch").click({ timeout: 20_000 });
        await page.screenshot({ path: test.info().outputPath(`set-${name}-${locale}.png`) });
        for (const el of await set.locator("button:enabled, input").all()) {
          await el.scrollIntoViewIfNeeded();
          await expect(el).toBeInViewport({ ratio: 0.95 });
        }
        const bad = await set.evaluate((root) => {
          const box = root.getBoundingClientRect();
          return [...root.querySelectorAll<HTMLElement>("button, p, label, span, input")]
            .filter((n) => !n.closest(".sr-only"))
            .filter((n) => {
              const r = n.getBoundingClientRect();
              return r.width > 1 && (r.right > box.right + 1 || r.left < box.left - 1 || (n.tagName === "BUTTON" && n.scrollWidth > n.clientWidth + 1));
            })
            .map((n) => n.textContent);
        });
        expect(bad).toEqual([]);
      });
    });
  }
}
