import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { mkdirSync } from "node:fs";

// Chris, 12-03-2026: "App-wide: undo, redo, zoom in, zoom out. Make two button
// groups." Since UI Refinement Day 2 (12-09-2026) both sit on the left, Zoom
// right after Undo/Redo.
//
// At 1440 and 1100 px, with the side panels open and closed (1100 with both
// open is the compact bar). At ≤ 1000 px there is no top bar: the dock layout's
// MasterBar takes over (bp.dock), so 800 px is not a TopBar case.
//   • Undo sits at the bar's left edge; Zoom follows Redo, before the panel toggles
//   • no two controls in the bar overlap, and none spills out of it
//   • Ctrl+Z, Alt+= and Alt+− still work
// TOPBAR_SHOTS=<dir> also saves a screenshot of every case, light and dark.

const PHOTO = join(__dirname, "fixtures", "sky-building.png");
const SHOTS = process.env.TOPBAR_SHOTS;

async function open(page: Page, width: number, theme: "light" | "dark") {
  await page.addInitScript((t) => localStorage.setItem("image-horse-prefs", JSON.stringify({ theme: t })), theme);
  await page.setViewportSize({ width, height: 820 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(PHOTO);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
}

const bar = (page: Page) => page.getByRole("toolbar", { name: "Editor controls" });

/** Open or close Tools and Review so both match `open`. Waits first for the
 *  load to finish laying out the panels (it opens the Gallery after the
 *  canvas shows; a toggle clicked before that is overridden). */
async function panels(page: Page, open: boolean) {
  await expect(bar(page).getByRole("button", { name: "Gallery", exact: true })).toHaveAttribute("aria-pressed", "true");
  await settled(page);
  for (const name of ["Tools", "Review"]) {
    const b = bar(page).getByRole("button", { name, exact: true });
    if ((await b.getAttribute("aria-pressed")) !== String(open)) await b.click();
    await expect(b).toHaveAttribute("aria-pressed", String(open));
  }
}

const box = async (page: Page, name: string) => (await bar(page).getByRole("button", { name, exact: true }).boundingBox())!;

/** Wait until the bar's own box stops moving (the panel-clearance padding springs). */
async function settled(page: Page) {
  let last = "";
  await expect
    .poll(async () => {
      const b = await bar(page).boundingBox();
      const u = await box(page, "Undo");
      const now = JSON.stringify([b, u]);
      const same = now === last;
      last = now;
      return same;
    })
    .toBe(true);
}

/** No two buttons in the bar overlap, and none spills out of its box. */
async function nothingOverlaps(page: Page) {
  const b = (await bar(page).boundingBox())!;
  const buttons = bar(page).getByRole("button");
  const boxes = [];
  for (let i = 0; i < (await buttons.count()); i++) {
    const bb = await buttons.nth(i).boundingBox();
    if (bb && bb.width > 0) boxes.push({ name: (await buttons.nth(i).getAttribute("aria-label")) ?? `#${i}`, ...bb });
  }
  for (const x of boxes) {
    expect(x.x, `${x.name} inside the bar`).toBeGreaterThanOrEqual(b.x - 0.5);
    expect(x.x + x.width, `${x.name} inside the bar`).toBeLessThanOrEqual(b.x + b.width + 0.5);
  }
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const [p, q] = [boxes[i]!, boxes[j]!];
      const overlap = p.x < q.x + q.width - 0.5 && q.x < p.x + p.width - 0.5;
      expect(overlap, `${p.name} overlaps ${q.name}`).toBe(false);
    }
  }
}

const THEMES = SHOTS ? (["light", "dark"] as const) : (["dark"] as const);

for (const width of [1440, 1100]) {
  for (const panelsOpen of [true, false]) {
    for (const theme of THEMES) {
    test(`${width}px, panels ${panelsOpen ? "open" : "closed"}, ${theme}: Undo/Redo then Zoom on the left, nothing overlaps`, async ({
      page,
    }) => {
      await open(page, width, theme);
      await panels(page, panelsOpen);
      await settled(page);
      if (SHOTS) {
        mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({
          path: join(SHOTS, `${width}-${panelsOpen ? "panels-open" : "panels-closed"}-${theme}.png`),
          clip: { x: 0, y: 0, width, height: 90 },
        });
      }

      const b = (await bar(page).boundingBox())!;
      const undo = await box(page, "Undo");
      const redo = await box(page, "Redo");
      const zoomIn = await box(page, "Zoom in");
      const zoomOut = await box(page, "Zoom out");
      const tools = await box(page, "Tools");
      expect(undo.x - b.x, "Undo within the bar's left padding").toBeLessThanOrEqual(24);
      expect(redo.x, "Redo right after Undo").toBeGreaterThan(undo.x);
      expect(zoomOut.x, "Zoom out right after Redo").toBeGreaterThan(redo.x + redo.width);
      expect(zoomIn.x).toBeGreaterThan(zoomOut.x);
      expect(zoomIn.x + zoomIn.width, "Zoom before the panel toggles").toBeLessThan(tools.x);
      // Adjacent: nothing but the gap between the two pills (no control, no
      // divider), whatever the width.
      const between = await bar(page).evaluate((el, [l, r]) => {
        return [...el.querySelectorAll("button")].filter((b) => {
          const x = b.getBoundingClientRect();
          return x.width > 0 && x.left >= l && x.right <= r;
        }).length;
      }, [redo.x + redo.width - 0.5, zoomOut.x + 0.5]);
      expect(between, "no control between Redo and Zoom out").toBe(0);

      await nothingOverlaps(page);
    });
    }
  }
}

// 1280 px is a common laptop width. With Tools open the bar gets 984 px, and
// it must stay labeled there: compact, the side panels lose their close
// buttons (AppShell's panelsClosable). TOPBAR_MIN_WIDE 985 broke exactly this.
test("1280px, Tools open: the bar stays labeled and Tools can be closed", async ({ page }) => {
  await open(page, 1280, "dark");
  await expect(bar(page).getByRole("button", { name: "Gallery", exact: true })).toHaveAttribute("aria-pressed", "true");
  await settled(page);
  const tools = bar(page).getByRole("button", { name: "Tools", exact: true });
  if ((await tools.getAttribute("aria-pressed")) !== "true") await tools.click();
  await expect(tools).toHaveAttribute("aria-pressed", "true");
  await settled(page);
  await expect(bar(page)).toContainText(/\d+%/);
  await expect(page.getByRole("button", { name: "Close Tools" })).toBeVisible();
  await nothingOverlaps(page);
});

// CodeRabbit on #565: just above BP_COMPACT with both panels docked, the bar
// is the window less 568 px (433 px at 1001), narrower than the icon-only row.
for (const width of [1001, 1025, 1050]) {
  test(`${width}px, both panels open (compact): every control fits inside the bar`, async ({ page }) => {
    await open(page, width, "dark");
    await panels(page, true);
    await settled(page);
    await nothingOverlaps(page);
    // The account slot too: keyless it is a skeleton, not a button, so
    // nothingOverlaps does not see it. With the voice mic in the row (12-05)
    // it ended 42 px past the bar's right edge at 1001.
    // Below 1040 px with both panels docked it is not in the bar at all
    // (Chris, 12-17: fold the user button into Settings): signed in, its
    // ~30 px spilled past the bar's edge. The Settings footer holds it.
    const slot = bar(page).getByTestId("auth-slot-skeleton").or(bar(page).getByRole("button", { name: "Sign in" }));
    if (width < 1040) {
      await expect(slot, "no account slot in the bar below 1040 px").toHaveCount(0);
      await expect(bar(page).getByRole("button", { name: "Settings" })).toHaveAttribute("title", /account/i);
      await bar(page).getByRole("button", { name: "Settings" }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByTestId("auth-slot-skeleton").or(dialog.getByRole("button", { name: "Sign in" }))).toHaveCount(1);
      return;
    }
    const b = (await bar(page).boundingBox())!;
    const user = (await slot.boundingBox())!;
    expect(user.x + user.width, "the account slot inside the bar").toBeLessThanOrEqual(b.x + b.width + 0.5);
  });
}

// Chris, 12-17-2026, on this exact case: "this should never be a version of
// Image Horse". 1200 px with Review docked gives a ~904 px bar: compact (under
// 980), but wide enough for the grouped icons (TOPBAR_MIN_ICONS). The panel
// tabs sit together in their pill, not spread ~40 px apart across the bar.
test("1200px, Review open: the compact bar keeps its groups", async ({ page }) => {
  await open(page, 1200, "dark");
  await expect(bar(page).getByRole("button", { name: "Gallery", exact: true })).toHaveAttribute("aria-pressed", "true");
  await settled(page);
  for (const [name, want] of [["Tools", "false"], ["Review", "true"]] as const) {
    const b = bar(page).getByRole("button", { name, exact: true });
    if ((await b.getAttribute("aria-pressed")) !== want) await b.click();
    await expect(b).toHaveAttribute("aria-pressed", want);
  }
  await settled(page);
  await expect(bar(page), "compact: no zoom %").not.toContainText(/\d+%/);
  const [t, g, r] = [await box(page, "Tools"), await box(page, "Gallery"), await box(page, "Review")];
  expect(g.x - (t.x + t.width), "Tools to Gallery, px").toBeLessThanOrEqual(6);
  expect(r.x - (g.x + g.width), "Gallery to Review, px").toBeLessThanOrEqual(6);
  if (SHOTS) {
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, "1200-review-grouped.png"), clip: { x: 0, y: 0, width: 1200, height: 70 } });
  }
  await nothingOverlaps(page);
});

// CodeRabbit on #565: closing a panel switched to the labeled layout at once,
// while the bar's side padding was still springing from 284 px down to 12 px.
// Sample every frame of that animation: the labeled layout may not show in a
// bar under 980 px, and nothing may spill out of the bar or over another
// control. (Keyless, as here, the labeled row needs ~800 px, so the overlap
// itself only shows signed in; the 980 rule is what protects that case.)
test("1100px: while Tools closes, no frame draws a control outside the bar or over another", async ({ page }) => {
  await open(page, 1100, "dark");
  await expect(bar(page).getByRole("button", { name: "Gallery", exact: true })).toHaveAttribute("aria-pressed", "true");
  await settled(page);
  const tools = bar(page).getByRole("button", { name: "Tools", exact: true });
  if ((await tools.getAttribute("aria-pressed")) !== "true") await tools.click();
  await expect(tools).toHaveAttribute("aria-pressed", "true");
  if ((await bar(page).getByRole("button", { name: "Review", exact: true }).getAttribute("aria-pressed")) === "true")
    await bar(page).getByRole("button", { name: "Review", exact: true }).click();
  await settled(page);

  const sample = page.evaluate(
    () =>
      new Promise<{ frames: number; worst: number; minW: number; maxW: number }>((resolve) => {
        const el = document.querySelector<HTMLElement>('[role="toolbar"][aria-label="Editor controls"]')!;
        let frames = 0;
        let worst = 0;
        let minW = Infinity;
        let maxW = 0;
        const t0 = performance.now();
        const tick = () => {
          const b = el.getBoundingClientRect();
          minW = Math.min(minW, b.width);
          maxW = Math.max(maxW, b.width);
          // The labeled layout (the one with the zoom %) only where the bar is
          // at least TOPBAR_MIN_WIDE (980 px): signed in, its row is ~964 px
          // with Voice in the panel tabs' group.
          if (b.width < 979.5 && /\d+%/.test(el.textContent ?? "")) worst = Math.max(worst, 980 - b.width);
          const rs = [...el.querySelectorAll("button")].map((x) => x.getBoundingClientRect()).filter((r) => r.width > 0);
          for (const r of rs) worst = Math.max(worst, r.right - b.right, b.left - r.left);
          for (let i = 0; i < rs.length; i++)
            for (let j = i + 1; j < rs.length; j++)
              worst = Math.max(worst, Math.min(rs[i]!.right, rs[j]!.right) - Math.max(rs[i]!.left, rs[j]!.left));
          frames++;
          // Until the bar has finished widening (or 3 s), so a late click
          // cannot leave the sample with only the still, closed-panel frames.
          if (b.width < 1070 && performance.now() - t0 < 3000) requestAnimationFrame(tick);
          else resolve({ frames, worst, minW, maxW });
        };
        requestAnimationFrame(tick);
      }),
  );
  await tools.click();
  const { frames, worst, minW, maxW } = await sample;
  // The sample saw the whole spring: from the Tools-open bar to the settled one.
  // (Not a frame count: a loaded CI runner drew the whole spring in 9 frames.)
  expect(frames, "sampled more than one frame").toBeGreaterThan(1);
  expect(minW, "first frames had Tools open").toBeLessThan(820);
  expect(maxW, "last frames had Tools closed").toBeGreaterThan(1060);
  expect(worst, "px of overflow, or of a labeled layout in a bar under 980 px, worst frame").toBeLessThanOrEqual(0.5);
});

test("the shortcuts still work with the buttons moved", async ({ page }) => {
  await open(page, 1100, "dark");
  const zoomText = () => bar(page).getByText(/^\d+%$/).textContent().catch(() => null);
  // Make an undoable edit: a Brush stroke.
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  const c = (await page.locator("canvas.main-canvas").boundingBox())!;
  await page.mouse.move(c.x + c.width * 0.3, c.y + c.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width * 0.6, c.y + c.height * 0.5, { steps: 6 });
  await page.mouse.up();
  const undo = bar(page).getByRole("button", { name: "Undo", exact: true });
  await expect(undo).toBeEnabled();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Control+z");
  await expect(undo, "Ctrl+Z undid the stroke").toBeDisabled();

  // Panels closed at 1100 so the % is shown (the bar isn't compact).
  await panels(page, false);
  const before = await zoomText();
  await page.keyboard.press("Alt+=");
  await expect.poll(zoomText, { message: "Alt+= zooms in" }).not.toBe(before);
  const zoomed = await zoomText();
  await page.keyboard.press("Alt+-");
  await expect.poll(zoomText, { message: "Alt+− zooms out" }).not.toBe(zoomed);
});
