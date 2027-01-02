import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { alphaAt, documentSize, exportPng, exposeEngine, ICON, localOnly, photoSize, pick, pngWithMargins, resume, savedSteps, stroke, undoCount } from "./frame-harness";
import { dropFilesOnWindow } from "./fileDrops";

// ADR-127: a file that was OPENED keeps its own size, clear margins and all; a
// picture added to an open document is still trimmed (that half is
// pasted-picture-size.spec.ts). Before it, an 800×600 PNG with a 240×360
// picture in it opened as 260×380 and exported 240×360.
// The engine's half, every turn, crop and undo, is tests/file_frame.rs.

async function open(page: Page, ...others: (typeof ICON)[]) {
  await localOnly(page);
  await page.setViewportSize({ width: 1600, height: 1100 });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles([ICON, ...others]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
}

/** The size on screen, in the document and in the file: one answer. */
async function expectWhole(page: Page, when: string) {
  await expect.poll(() => photoSize(page), { message: `status bar, ${when}` }).toBe("800×600");
  expect(await documentSize(page), `document, ${when}`).toBe("820×620");
  const file = await exportPng(page);
  expect(file.size, `export, ${when}`).toBe("800×600");
  expect(await alphaAt(page, file.bytes, 0, 0), `the corner is clear, ${when}`).toBe(0);
  expect(await alphaAt(page, file.bytes, 799, 599), `and the far one, ${when}`).toBe(0);
  expect(await alphaAt(page, file.bytes, 200, 200), `the picture is where it was, ${when}`).toBe(255);
}

test("an opened PNG keeps its clear margins, before a save and after it", async ({ page }) => {
  await open(page);
  await expectWhole(page, "opened");
  await pick(page, "Brush", 24);
  await stroke(page, [180, 200], [260, 260]);
  await expect.poll(() => savedSteps(page), { message: "the edit is saved", timeout: 30_000 }).toBe(1);
  await resume(page);
  await expectWhole(page, "reopened");
  await page.keyboard.press("Control+z");
  await expect.poll(() => undoCount(page)).toBe(0);
  await expectWhole(page, "undone after the reload");
});

test("the saved edit alone, with no op log, keeps them too", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ih_oplog_persist", "0"));
  await open(page);
  await pick(page, "Brush", 24);
  await stroke(page, [180, 200], [260, 260]);
  await stroke(page, [180, 300], [260, 330]);
  await expect.poll(() => savedSteps(page), { message: "the edit is saved", timeout: 30_000 }).toBe(2);
  await resume(page);
  await expectWhole(page, "reopened");
  await page.keyboard.press("Control+z");
  await expect.poll(() => undoCount(page)).toBe(1);
  await expectWhole(page, "a saved step");
});

test("a picture dropped onto the opened file does not trim it", async ({ page }) => {
  await open(page);
  const sticker = pngWithMargins(311, 200, { x: 0, y: 0, w: 311, h: 200 });
  await dropFilesOnWindow(page, [{ name: "sticker.png", bytes: sticker, type: "image/png" }]);
  const add = page.getByRole("dialog", { name: "Add this image" });
  await add.getByRole("button", { name: /Add to Layer/ }).click();
  await expect(add).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect.poll(() => undoCount(page)).toBeGreaterThan(0);
  await expectWhole(page, "with a picture on it");
});

test("a new canvas drawn on, emptied, saved and reopened is its own size", async ({ page }) => {
  await localOnly(page);
  await page.setViewportSize({ width: 1600, height: 1100 });
  await page.goto("/");
  await page.getByRole("button", { name: /Blank|New Canvas|Canvas/i }).first().click();
  await page.getByLabel(/width/i).last().fill("500");
  await page.getByLabel(/height/i).last().fill("400");
  const clear = page.getByRole("switch", { name: /Transparent background/i });
  if ((await clear.getAttribute("aria-checked")) !== "true") await clear.click();
  await page.getByRole("button", { name: "Create Canvas" }).click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect.poll(() => photoSize(page), { timeout: 30_000 }).toBe("500×400");
  await expect(page.getByRole("button", { name: "Create Canvas" })).toHaveCount(0);
  await exposeEngine(page);

  await pick(page, "Brush", 20);
  await stroke(page, [200, 200], [260, 200]);
  await expect.poll(() => photoSize(page), { message: "drawn on: the drawing's size" }).not.toBe("500×400");
  await pick(page, "Eraser", 100);
  await stroke(page, [170, 200], [290, 200]);
  await expect.poll(() => photoSize(page), { message: "emptied" }).toBe("500×400");
  await expect.poll(() => savedSteps(page), { message: "the edit is saved", timeout: 30_000 }).toBe(2);
  await resume(page);
  await expect.poll(() => photoSize(page), { message: "reopened, not 520×420" }).toBe("500×400");
});

test("a project file carries the size to the photo it opens as", async ({ page }, info) => {
  // No file picker: Save project is then a download, which a test can read.
  await page.addInitScript(() => Object.defineProperty(window, "showSaveFilePicker", { configurable: true, value: undefined }));
  await open(page);
  await page.getByRole("button", { name: /^Settings/ }).first().click();
  const settings = page.getByRole("dialog");
  await settings.getByRole("tab", { name: "Import / Export", exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    settings.getByRole("button", { name: "Save project" }).click(),
  ]);
  const file = info.outputPath("icon.ihorse");
  await download.saveAs(file);
  await settings.locator('input[type="file"][accept=".ihorse"]').setInputFiles(file);
  await expect(settings.getByText(/Opened as a new photo/)).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
  await exposeEngine(page);
  await expectWhole(page, "opened from the project");
});

// Applying again loads the photo's own picture over itself, and the engine
// forgets the file's box on a load. Only with no canvas around the photo: with
// one, the sizes differ and that load is refused.
for (const what of ["Logo", "Text"] as const) {
  test(`Batch ${what}, applied twice, keeps the file's size`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
    // Batch wants two photos. The one on screen is the one applied to live.
    await open(page, { ...ICON, name: "second.png" });
    expect(await documentSize(page), "no canvas around it").toBe("800×600");
    await page.getByRole("button", { name: "Batch", exact: true }).first().click();
    await page.getByRole("toolbar", { name: "Batch sub-tools" }).getByRole("button", { name: what, exact: true }).click();
    if (what === "Logo") {
      const chooser = page.waitForEvent("filechooser");
      await page.getByRole("button", { name: "Pick a logo image" }).click();
      await (await chooser).setFiles({ name: "logo.png", mimeType: "image/png", buffer: pngWithMargins(40, 40, { x: 0, y: 0, w: 40, h: 40 }) });
    } else {
      await page.getByRole("textbox", { name: "Overlay text" }).fill("horse");
    }
    const apply = page.getByRole("button", { name: new RegExp(`^Apply ${what} to `) });
    const done = page.getByText("✓ Applied to 2 images");
    for (const round of ["once", "twice"]) {
      await expect(done).toHaveCount(0);
      await apply.click();
      await expect(done, `applied ${round}`).toBeVisible({ timeout: 30_000 });
      expect((await exportPng(page)).size, `export, applied ${round}`).toBe("800×600");
    }
  });
}
