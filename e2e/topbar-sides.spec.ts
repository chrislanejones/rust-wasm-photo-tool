import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { editorEnUS } from "../shared/i18n/editor/en-US";
import { editorES } from "../shared/i18n/editor/es";
import { editorFR } from "../shared/i18n/editor/fr";
import { join } from "node:path";
import { mkdirSync } from "node:fs";

// Chris, 12-03-2026: "App-wide: undo, redo, zoom in, zoom out. Make two button
// groups." Since UI Refinement Day 2 (12-09-2026) both sit on the left, Zoom
// right after Undo/Redo.
//
// Chris, 12-29-2026: "It goes from the group buttons, and then it goes to
// compact mode. There's not an in-between." So the bar is always its groups,
// and at 1275 px and under the dock's MasterBar replaces it (BP_COMPACT).
//
//   • Undo sits at the bar's left edge; Zoom follows Redo, before the panel toggles
//   • no two controls in the bar overlap, and none spills out of it
//   • Ctrl+Z, Alt+= and Alt+− still work
// TOPBAR_SHOTS=<dir> also saves a screenshot of every case, light and dark.

const PHOTO = join(__dirname, "fixtures", "sky-building.png");
const SHOTS = process.env.TOPBAR_SHOTS;

async function open(page: Page, width: number, theme: "light" | "dark", language = "en-US") {
  await page.addInitScript((p) => localStorage.setItem("image-horse-prefs", JSON.stringify(p)), { theme, language });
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

for (const width of [1440, 1276]) {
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

/** What the window shows as its main controls, read in one frame. */
const shape = (page: Page) =>
  page.evaluate(() => {
    const seen = (el: Element | null) => !!el && el.getBoundingClientRect().width > 0;
    const top = document.querySelector<HTMLElement>('[role="toolbar"][aria-label="Editor controls"]');
    const master = document.querySelector('[role="region"][aria-label="Master bar"]');
    // A loose button: one whose box is the bar itself, not a group's pill.
    const loose = top ? [...top.querySelectorAll("button")].filter((b) => seen(b) && !b.closest(".bg-bg-tertiary.p-1")).length : 0;
    return { top: seen(top), master: seen(master), loose };
  });

// The screenshot that asked for this was a bar squeezed by docked panels until
// its buttons came loose. Every width from there up, panels open as they were:
// the grouped bar or the dock, one of the two, and no loose button.
test("from 1001 to 1440 px, both panels open: the grouped bar or the dock, never loose buttons", async ({ page }) => {
  await open(page, 1440, "dark");
  await panels(page, true);
  await settled(page);
  const bars: Record<number, string> = {};
  for (const width of [1440, 1343, 1300, 1280, 1276, 1275, 1200, 1071, 1040, 1001, 1276]) {
    await page.setViewportSize({ width, height: 820 });
    const want = width > 1275 ? { top: true, master: false, loose: 0 } : { top: false, master: true, loose: 0 };
    await expect.poll(() => shape(page), { message: `${width} px` }).toEqual(want);
    bars[width] = want.top ? "groups" : "dock";
    if (want.top) {
      await settled(page);
      await nothingOverlaps(page);
    } else {
      const notice = page.getByRole("dialog", { name: "Compact version" });
      if (await notice.isVisible()) await notice.getByRole("button", { name: "Continue" }).click();
    }
  }
  expect(bars[1276]).toBe("groups");
  expect(bars[1275]).toBe("dock");
});

// The narrowest bars there are, in the longest language too: one panel docked
// keeps the labels (a 980 px bar), both leaves a 708 px bar of grouped icons.
for (const [language, words] of [["en-US", editorEnUS], ["es", editorES], ["fr", editorFR]] as const) {
  test(`1276px, ${language}: every control and the account slot fit inside the bar, labeled and not`, async ({ page }) => {
    await open(page, 1276, "dark", language);
    const top = page.getByRole("toolbar", { name: words["topbar.controls"], exact: true });
    const toggle = (key: "tools" | "gallery" | "review") => top.getByRole("button", { name: words[`topbar.${key}`], exact: true });
    // The load is done laying out the panels once it has opened the Gallery.
    await expect(toggle("gallery")).toHaveAttribute("aria-pressed", "true");
    await expect(toggle("tools")).toHaveAttribute("aria-pressed", "true");
    // The account slot has to be there, or a missing one would pass as fitting.
    const slot = top.getByTestId("auth-slot-skeleton").or(top.getByRole("button", { name: words["userMenu.signIn"], exact: true }));
    for (const review of [false, true]) {
      const b = toggle("review");
      if ((await b.getAttribute("aria-pressed")) !== String(review)) await b.click();
      await expect(b).toHaveAttribute("aria-pressed", String(review));
      const spill = () =>
        top.evaluate((el) => {
          const b = el.getBoundingClientRect();
          // Every group's own box, the account slot's skeleton included.
          const kids = [...el.querySelectorAll("button, [data-testid=auth-slot-skeleton]")].map((x) => x.getBoundingClientRect()).filter((r) => r.width > 0);
          let worst = -Infinity;
          for (const r of kids) worst = Math.max(worst, r.right - b.right, b.left - r.left);
          for (let i = 0; i < kids.length; i++)
            for (let j = i + 1; j < kids.length; j++)
              worst = Math.max(worst, Math.min(kids[i]!.right, kids[j]!.right) - Math.max(kids[i]!.left, kids[j]!.left));
          return { width: Math.round(b.width), fits: worst <= 0.5 };
        });
      await expect.poll(spill, { message: `Tools docked, Review ${review ? "docked" : "closed"}` }).toEqual({ width: review ? 708 : 980, fits: true });
      const [account, edge] = [(await slot.boundingBox())!, (await top.boundingBox())!];
      expect(account.width, "the account slot is in the bar").toBeGreaterThan(20);
      expect(account.x + account.width, "the account slot inside the bar").toBeLessThanOrEqual(edge.x + edge.width + 0.5);
      if (SHOTS) {
        mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: join(SHOTS, `1276-${language}-${review ? "both" : "tools"}.png`), clip: { x: 0, y: 0, width: 1276, height: 90 } });
      }
    }
  });
}

// CodeRabbit on #565: closing a panel switched to the labeled layout at once,
// while the bar's side padding was still springing from 284 px down to 12 px.
// Sample every frame of that animation: the labeled layout may not show in a
// bar under 980 px, and nothing may spill out of the bar or over another
// control. (Keyless, as here, the labeled row needs ~800 px, so the overlap
// itself only shows signed in; the 980 rule is what protects that case.)
test("1300px, Review open: while Tools closes, no frame draws a control outside the bar or over another", async ({ page }) => {
  await open(page, 1300, "dark");
  await panels(page, true);
  await settled(page);
  const tools = bar(page).getByRole("button", { name: "Tools", exact: true });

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
          if (b.width < 1000 && performance.now() - t0 < 3000) requestAnimationFrame(tick);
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
  expect(minW, "first frames had Tools open").toBeLessThan(745);
  expect(maxW, "last frames had Tools closed").toBeGreaterThan(995);
  expect(worst, "px of overflow, or of a labeled layout in a bar under 980 px, worst frame").toBeLessThanOrEqual(0.5);
});

test("the shortcuts still work with the buttons moved", async ({ page }) => {
  await open(page, 1300, "dark");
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

  // Panels closed at 1300 so the % is shown (the bar isn't compact).
  await panels(page, false);
  const before = await zoomText();
  await page.keyboard.press("Alt+=");
  await expect.poll(zoomText, { message: "Alt+= zooms in" }).not.toBe(before);
  const zoomed = await zoomText();
  await page.keyboard.press("Alt+-");
  await expect.poll(zoomText, { message: "Alt+− zooms out" }).not.toBe(zoomed);
});
