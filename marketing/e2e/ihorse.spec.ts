import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// /ihorse (the .ihorse project file, Night 3). Run against the production build:
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test e2e/ihorse.spec.ts
// SHOTS=<dir> also writes screenshots at 1440 and 390 wide.

// The sample is "Naji in the Snow": the scene's 15 layers, as the
// home page's .psd has them, plus what `pnpm sample:ihorse naji` adds.
const SCENE_TOP_FIRST = [
  "Falling snow",
  "Fresh drift",
  "Warm breath",
  "Snow on his mane",
  "Naji",
  "Hoofprints in the snow",
  "Blue evening shadows",
  "Snowy pines",
  "Paddock fence",
  "Red barn, lamps lit",
  "Snowfield",
  "Far pines",
  "Blue hills",
  "Last light",
];
const LAYERS_TOP_FIRST = [
  "Private notes",
  "Notes",
  ...SCENE_TOP_FIRST,
  "Warm tone",
  "Winter dusk sky",
];
const META = "1536 × 1024 · 18 layers · 6 objects";

async function open(page: Page) {
  await page.goto("/ihorse");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "A photo you can keep editing.",
    }),
  ).toBeVisible();
  // The sample opens on its own.
  await expect(page.locator(".ihv-meta")).toHaveText(META, { timeout: 30_000 });
}

const layerNames = (page: Page) =>
  page.locator(".ihv-lrow .ihv-name").allTextContents();

/** The canvas's pixels as one short digest. The picture is 6 million numbers:
 *  handing them to the test took 24 s a time, so they stay in the page. */
const fingerprint = (page: Page) =>
  page
    .locator("canvas.ihv-canvas")
    .evaluate(async (c: HTMLCanvasElement) => {
      const { data } = c
        .getContext("2d")!
        .getImageData(0, 0, c.width, c.height);
      const sum = await crypto.subtle.digest("SHA-256", data);
      return `${c.width}x${c.height} ${Array.from(new Uint8Array(sum), (n) => n.toString(16).padStart(2, "0")).join("")}`;
    });

test("direct load opens the sample, with every part of a project to look at", async ({
  page,
}) => {
  await open(page);
  expect(await page.title()).toContain(".ihorse");
  expect(await layerNames(page)).toEqual(LAYERS_TOP_FIRST);
  await expect(
    page.getByRole("button", { name: "Show Private notes" }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("1 hidden layer, saved in full")).toBeVisible();
  await expect(
    page.getByText(/1 mask: the pixels a mask hides are still in the file/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Download the sample" }),
  ).toHaveAttribute("href", "/samples/naji-in-the-snow.ihorse");
  // The first object is picked, so the panel shows one.
  await expect(page.getByTestId("ih-object")).toContainText(
    "Every word here stays editable",
  );
  await expect(page.getByTestId("ih-object")).toContainText("#ffffff");
  const jsonLd = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  expect(jsonLd.join("\n")).toContain(
    "What's the difference between .ihorse and .ora?",
  );
});

test("the layers panel hides, fades and reorders, and the privacy note follows", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Show Private notes" }).click();
  await expect(
    page.getByRole("button", { name: "Hide Private notes" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 hidden layer, saved in full")).toHaveCount(0);

  // Opacity and order are set on the selected layer. Selecting one lets go of
  // the picked object, whose outline goes too, so "before" is after that.
  await page.getByRole("button", { name: /^Warm tone/ }).click();
  const opacity = page.getByRole("slider", { name: "Opacity of Warm tone" });
  await expect(opacity).toBeVisible();
  const before = await fingerprint(page);
  await opacity.fill("0");
  await expect(page.locator(".ihv-detail .ihv-opacity-value")).toHaveText("0%");
  await expect(page.getByText("1 layer at 0% opacity")).toBeVisible();
  await expect
    .poll(() => fingerprint(page), {
      message: "fading a layer redraws the picture",
    })
    .not.toBe(before);

  await page.getByRole("button", { name: /^Notes/ }).click();
  await page.getByRole("button", { name: "Move Notes down" }).click();
  expect(await layerNames(page)).toEqual([
    "Private notes",
    SCENE_TOP_FIRST[0],
    "Notes",
    ...SCENE_TOP_FIRST.slice(1),
    "Warm tone",
    "Winter dusk sky",
  ]);
  await page.getByRole("button", { name: /^Private notes/ }).click();
  await expect(
    page.getByRole("button", { name: "Move Private notes up" }),
  ).toBeDisabled();
});

test("a mask can be inspected, and an object picked out", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Warm tone/ }).click();
  await page
    .getByRole("button", { name: /^Inspect mask · hides \d+%$/ })
    .click();
  await expect(
    page.getByRole("button", { name: "Mask", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("ih-note")).toContainText(
    "hidden, not deleted",
  );
  // The sample's mask keeps the warmth on Naji's side: white on the
  // left, black over the barn, with a soft edge between.
  const [left, right] = await page
    .locator("canvas.ihv-canvas")
    .evaluate((c: HTMLCanvasElement) => {
      const g = c.getContext("2d")!;
      return [
        g.getImageData(100, 500, 1, 1).data[0],
        g.getImageData(1300, 500, 1, 1).data[0],
      ];
    });
  expect(left).toBe(255);
  expect(right).toBeLessThanOrEqual(5);

  await page.getByRole("button", { name: /^Notes/ }).click();
  await page.getByRole("button", { name: "This is Naji", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Layers", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const facts = page.getByTestId("ih-object");
  await expect(facts).toContainText("This is Naji");
  await expect(facts).toContainText("32 px, bold");
  await expect(facts).toContainText("turned -4°");
  await page.getByRole("button", { name: "Pin 2" }).click();
  await expect(facts).toContainText("Pin 2");
});

test("the layers drawn here match the picture the editor saved", async ({
  page,
}) => {
  await open(page);
  // Let go of the picked object, so no outline is drawn.
  await page
    .getByRole("button", { name: "Every word here stays editable" })
    .click();
  await expect(page.getByTestId("ih-object")).toHaveCount(0);
  const canvas = page.locator("canvas.ihv-canvas");
  // Keep the drawn pixels in the page, and compare them there.
  const drawn = await canvas.evaluateHandle((c: HTMLCanvasElement) =>
    c.getContext("2d")!.getImageData(0, 0, c.width, c.height),
  );
  const drawnIs = await fingerprint(page);
  await page.getByRole("button", { name: "As saved" }).click();
  await expect
    .poll(() => fingerprint(page), { message: "the saved picture is shown" })
    .not.toBe(drawnIs);
  // Pixels, overlay, mask and opacity are the engine's own math: away from
  // the text and shapes (drawn by this page, close but not exact), the two
  // agree to within rounding. Rows 780–900 are snow, with no objects.
  const { sameSize, worst, snow, whole } = await canvas.evaluate(
    (c: HTMLCanvasElement, before) => {
      const saved = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
      const W = saved.width;
      const off = (i: number) => Math.abs(before.data[i] - saved.data[i]);
      let worst = 0;
      let total = 0;
      let n = 0;
      for (let y = 780; y < 900; y++)
        for (let x = 20; x < 1516; x++)
          for (let k = 0; k < 3; k++) {
            const d = off((y * W + x) * 4 + k);
            worst = Math.max(worst, d);
            total += d;
            n++;
          }
      let all = 0;
      for (let i = 0; i < saved.data.length; i += 4)
        for (let k = 0; k < 3; k++) all += off(i + k);
      return {
        sameSize: before.width === W && before.height === saved.height,
        worst,
        snow: total / n,
        whole: all / ((saved.data.length / 4) * 3),
      };
    },
    drawn,
  );
  expect(sameSize).toBe(true);
  // Each layer drawn rounds once, and the scene stacks up to 18 of them
  // here, so rounding can add up to 3 (it was 2 with the old 5-layer sample;
  // measured 12-21-2026: 289 of 535,680 values off by 3, none by more).
  expect(worst, "no pixel off by more than rounding").toBeLessThanOrEqual(3);
  // Over the whole picture, objects included, the mean stays small.
  expect(whole, "mean difference over the whole picture").toBeLessThan(4);
  expect(snow).toBeLessThan(0.5);
});

test("on a wide screen the picture stays in view while the layer list scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const canvasY = async () =>
    (await page.locator("canvas.ihv-canvas").boundingBox())!.y;
  const listY = async () => (await page.locator(".ihv-list").boundingBox())!.y;
  // Bring the panel's top to the top of the window, then scroll on through
  // the layer list: the list moves, the picture does not.
  await page.evaluate(() =>
    window.scrollBy(
      0,
      document.querySelector("#viewer")!.getBoundingClientRect().top,
    ),
  );
  await page.evaluate(() => window.scrollBy(0, 150));
  const [c0, l0] = [await canvasY(), await listY()];
  await page.evaluate(() => window.scrollBy(0, 300));
  expect(await listY()).toBeCloseTo(l0 - 300, 0);
  expect(await canvasY(), "the picture stuck").toBeCloseTo(c0, 0);
  expect(c0).toBeGreaterThan(0);
});

test("the layers pull apart, and the project converts to .ora, PSD and PNG", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Pulled apart" }).click();
  await expect(
    page.getByRole("button", { name: "Pulled apart" }),
  ).toHaveAttribute("aria-pressed", "true");
  // One canvas per layer; the hidden one is drawn faint.
  await expect(page.locator(".ihv-layer canvas")).toHaveCount(18);
  await expect(page.locator(".ihv-layer.is-off")).toHaveCount(1);

  const convert = page.getByRole("group", { name: "Convert to" });
  for (const [label, file, magic] of [
    [".ora", "Naji-in-the-Snow.ora", "PK"],
    [".psd", "Naji-in-the-Snow.psd", "8BPS"],
    ["PNG", "Naji-in-the-Snow-view.png", "\x89PNG"],
  ] as const) {
    await convert.getByRole("button", { name: label, exact: true }).click();
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: `Save as ${label}` }).click(),
    ]);
    expect(dl.suggestedFilename()).toBe(file);
    const path = await dl.path();
    const head = readFileSync(path!)
      .subarray(0, magic.length)
      .toString("latin1");
    expect(head).toBe(magic);
    await expect(page.locator(".ihv-saved")).toContainText(`Wrote ${file}`);
  }
});

test("the stage says Loading until the sample is in, from the first paint", async ({ page, request }) => {
  // The prerendered HTML already has the bar, before any script runs.
  const html = await (await request.get("/ihorse")).text();
  expect(html).toContain('<p class="vl__word">Loading</p>');
  // Hold the sample back, so the bar is on screen long enough to read.
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route("**/samples/naji-in-the-snow.ihorse", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/ihorse");
  const bar = page.locator(".ihv-stick").getByRole("status");
  await expect(bar).toContainText("Loading");
  await expect(bar).toContainText("Fetching the sample");
  release();
  await expect(page.locator(".ihv-meta")).toHaveText(META, { timeout: 30_000 });
  await page.locator(".ihv-stick").scrollIntoViewIfNeeded();
  await expect(bar).toHaveCount(0, { timeout: 10_000 });
});

test("whoever scrolls to a viewer sees its loader run for 3 seconds, however fast the sample came", async ({ page }) => {
  for (const [path, stage, ready] of [
    ["/ihorse", ".ihv-stick", ".ihv-meta"],
    ["/openraster", ".lf-stagewrap", ".lf-viewnote"],
  ] as const) {
    // A short window, so the viewer starts below the fold.
    await page.setViewportSize({ width: 1440, height: 420 });
    await page.goto(path);
    // The sample is in long before the visitor gets there, and the loader
    // waits for them, its bar not yet filling.
    await expect(page.locator(ready).first()).toBeAttached({ timeout: 30_000 });
    const bar = page.locator(stage).getByRole("status");
    await expect(bar).toHaveCount(1);
    await expect(bar).not.toHaveClass(/vl--fill/);
    await page.locator(stage).evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 80));
    const seen = Date.now();
    await expect(bar, `${path}: the loader plays once the viewer is on screen`).toHaveClass(/vl--fill/);
    await page.waitForTimeout(2000);
    await expect(bar, `${path}: still loading 2 s in`).toHaveCount(1);
    await expect(bar).toHaveCount(0, { timeout: 5_000 });
    expect(Date.now() - seen, `${path}: the loader ran its 3 s`).toBeGreaterThanOrEqual(2900);
  }
});

test("the viewers fetch their sample only after the page has loaded", async ({ page }) => {
  // The samples are megabytes each: they must never compete with the page's own
  // files. Every viewer page waits for the load event, then a quiet moment.
  for (const [path, file] of [
    ["/ihorse", "naji-in-the-snow.ihorse"],
    ["/openraster", "naji-in-the-snow.ora"],
    ["/psd-viewer", "naji-in-the-snow.psd"],
  ] as const) {
    await page.goto(path);
    const timing = await page.waitForFunction((f) => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const sample = performance.getEntriesByType("resource").find((r) => r.name.endsWith(`/samples/${f}`));
      return nav && nav.loadEventEnd > 0 && sample ? { load: nav.loadEventEnd, sample: sample.startTime } : null;
    }, file, { timeout: 30_000 });
    const { load, sample } = (await timing.jsonValue())!;
    expect(sample, `${path} asked for ${file} before the page finished loading`).toBeGreaterThanOrEqual(load);
  }
});

test("a file that is not a project says so", async ({ page }) => {
  await open(page);
  const dir = join(tmpdir(), `ih-site-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  const bad = join(dir, "broken.ihorse");
  writeFileSync(bad, "this is not a zip");
  await page.locator('input[type="file"][accept=".ihorse"]').setInputFiles(bad);
  await expect(page.getByRole("alert")).toHaveText(
    "This isn't a ZIP archive, so it can't be a .ihorse project.",
  );
});

test("the home panel's tabs open the sample in each format, .ihorse included", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const panel = page.locator(".pf-panel");
  await panel.scrollIntoViewIfNeeded();
  const name = panel.locator(".pf-panel__name");
  const count = panel.locator(".pf-layers .pf-label");
  await expect(name).toHaveText("Naji-in-the-Snow.psd", { timeout: 60_000 });
  await expect(count).toContainText("15 of 15 showing");
  // A layer list is not a picture: each format must draw one. The middle of the
  // scene is solid, so a blank stage is the only way to read no alpha there.
  const drawn = () =>
    expect
      .poll(() =>
        panel
          .locator("canvas")
          .first()
          .evaluate((c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3]),
      )
      .toBe(255);
  await drawn();
  const tab = (f: string) => panel.locator(".pf-panel__head").getByRole("button", { name: f, exact: true });
  await tab(".ihorse").click();
  await expect(name).toHaveText("Naji-in-the-Snow.ihorse", { timeout: 60_000 });
  // The project's own layers: Notes on top, Private notes hidden.
  await expect(count).toContainText("17 of 18 showing");
  await drawn();
  await expect(panel.getByText("Private notes")).toBeVisible();
  await tab(".ora").click();
  await expect(name).toHaveText("Naji-in-the-Snow.ora", { timeout: 60_000 });
  await expect(count).toContainText("15 of 15 showing");
  await drawn();
});

test("the Learn menu and the footer both lead to the page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // The panel fades in over 160 ms; a click that lands inside that window can
  // miss the lower rows. Not what this test is about, so turn the motion off.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await page.locator("#ih-panel").getByRole("link", { name: /Project file \(\.ihorse\)/ }).click();
  await expect(page).toHaveURL(/\/ihorse$/);

  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: "Project file (.ihorse)" }).click();
  await expect(page).toHaveURL(/\/ihorse$/);
});

test("⌘K search finds the page, from the button and from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: /Search this site/ }).click();
  const input = page.getByPlaceholder("Search pages, tools, posts, features…");
  await expect(input).toBeFocused();
  await input.fill("ihorse");
  await expect(page.getByRole("option", { name: /^Project file \(\.ihorse\)/ })).toBeVisible();
  await input.press("Enter");
  await expect(page).toHaveURL(/\/ihorse$/);

  await page.keyboard.press("ControlOrMeta+k");
  await expect(input).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".cmdk")).not.toHaveClass(/is-open/);
});

test("screenshots", async ({ page }) => {
  const dir = process.env.SHOTS;
  test.skip(!dir, "set SHOTS=<dir> to write screenshots");
  mkdirSync(dir!, { recursive: true });
  for (const w of [1440, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await open(page);
    await page
      .locator("#viewer")
      .screenshot({ path: join(dir!, `ihorse-viewer-${w}.png`) });
    await page.screenshot({
      path: join(dir!, `ihorse-page-${w}.png`),
      fullPage: true,
    });
  }
});
