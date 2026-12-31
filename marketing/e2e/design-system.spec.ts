import { test, expect, type Page } from "@playwright/test";
import { EDITOR_TOKENS } from "../src/data/editorTokens";
import { SITE_BOARD_TOKENS, SITE_TOKENS } from "../src/data/siteTokens";
import { FIGMA_FILE } from "../src/data/designSystem";
import { designSystem } from "../src/i18n/en-US/designSystem";
import { MAY_MATCH_ENGLISH } from "../src/i18n/same";

// /design-system: two design theories, one per tab. "The editor" is the
// default; "This site" opens from /design-system#site (and the old
// #marketing). Run against the production build:
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test e2e/design-system.spec.ts

const EDITOR_H1 = "Built to be operated, not read.";
const SITE_H1 = "Paper, ink, and a line you can trust.";

const tabs = (page: Page) => page.getByRole("tablist", { name: "Design theory for" });
const editorTab = (page: Page) => tabs(page).getByRole("tab", { name: "The editor" });
const siteTab = (page: Page) => tabs(page).getByRole("tab", { name: "This site" });

async function expectEditor(page: Page) {
  await expect(editorTab(page)).toHaveAttribute("aria-selected", "true");
  await expect(siteTab(page)).toHaveAttribute("aria-selected", "false");
  await expect(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "dt-tab-editor");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(EDITOR_H1);
  await expect(page.locator("h1")).toHaveCount(1);
}

async function expectSite(page: Page) {
  await expect(siteTab(page)).toHaveAttribute("aria-selected", "true");
  await expect(editorTab(page)).toHaveAttribute("aria-selected", "false");
  await expect(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "dt-tab-site");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(SITE_H1);
  await expect(page.locator("h1")).toHaveCount(1);
}

test("the editor tab is the default, and a refresh keeps it", async ({ page }) => {
  await page.goto("/design-system");
  await expectEditor(page);
  expect(new URL(page.url()).hash).toBe("");
  await page.reload();
  await expectEditor(page);
});

test("clicking a tab switches the page and the hash, both ways", async ({ page }) => {
  await page.goto("/design-system");
  await expectEditor(page);
  await siteTab(page).click();
  await expectSite(page);
  await expect(page).toHaveURL(/\/design-system#site$/);
  await editorTab(page).click();
  await expectEditor(page);
  await expect(page).toHaveURL(/\/design-system$/);
});

test("switching tabs keeps the tabs where they are on screen: no jump to an anchor or the top", async ({ page }) => {
  await page.goto("/design-system");
  await expectEditor(page);
  await page.evaluate(() => window.scrollTo(0, 120));
  await page.waitForFunction(() => Math.round(window.scrollY) === 120);
  const tabsTop = () => page.getByRole("tablist").evaluate((el) => Math.round(el.getBoundingClientRect().top));
  const before = await tabsTop();
  // dispatchEvent, not click(): click() would scroll the tab into view first.
  // The openings differ in height, so scrollY may shift by that much while the
  // browser holds the tabs in place; what must not happen is a jump.
  await page.getByRole("tab", { name: /This site/ }).dispatchEvent("click");
  await expectSite(page);
  await expect(page).toHaveURL(/#site$/);
  await page.waitForTimeout(150);
  expect(await tabsTop()).toBe(before);
  await page.getByRole("tab", { name: /The editor/ }).dispatchEvent("click");
  await expectEditor(page);
  await page.waitForTimeout(150);
  expect(await tabsTop()).toBe(before);
});

for (const hash of ["#site", "#marketing"]) {
  test(`/design-system${hash} opens the site tab, and a refresh keeps it`, async ({ page }) => {
    await page.goto(`/design-system${hash}`);
    await expectSite(page);
    await page.reload();
    await expectSite(page);
  });
}

test("the tabs work from the keyboard: arrows, Home and End, with one tab stop", async ({ page }) => {
  await page.goto("/design-system");
  await expectEditor(page);
  // Roving tab stop: only the selected tab is in the tab order.
  await expect(editorTab(page)).toHaveAttribute("tabindex", "0");
  await expect(siteTab(page)).toHaveAttribute("tabindex", "-1");

  await editorTab(page).focus();
  await page.keyboard.press("ArrowRight");
  await expectSite(page);
  await expect(siteTab(page)).toBeFocused();
  await expect(page).toHaveURL(/#site$/);

  // Wraps around.
  await page.keyboard.press("ArrowRight");
  await expectEditor(page);
  await expect(editorTab(page)).toBeFocused();

  await page.keyboard.press("ArrowLeft");
  await expectSite(page);
  await page.keyboard.press("Home");
  await expectEditor(page);
  await expect(editorTab(page)).toBeFocused();
  await page.keyboard.press("End");
  await expectSite(page);
  await expect(siteTab(page)).toBeFocused();
  await expect(siteTab(page)).toHaveAttribute("tabindex", "0");
});

test("the tabs sit under the headline, beside a take-away box with the PDF", async ({ page }) => {
  await page.goto("/design-system");
  await expectEditor(page);
  // One opening for both tabs: the tiles are in it, under the h1, not above it.
  const opening = page.locator("header.ih-open");
  await expect(opening.getByRole("tablist", { name: "Design theory for" })).toBeVisible();
  const h1 = await page.locator("h1").boundingBox();
  const tiles = await tabs(page).boundingBox();
  expect(tiles!.y, "tiles below the headline").toBeGreaterThan(h1!.y + h1!.height - 1);

  const take = opening.locator(".ih-take");
  await expect(take.locator(".ih-tab")).toHaveText("Take it with you");
  const pdf = take.getByRole("link", { name: "Download it as a PDF" });
  await expect(pdf).toHaveAttribute("href", "/design-system.pdf");
  const res = await page.request.get("/design-system.pdf");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("pdf");
  // The Figma button, first and filled, only while a file is named.
  const figma = take.getByRole("link", { name: /Open the Figma file/ });
  if (FIGMA_FILE) await expect(figma).toHaveAttribute("href", FIGMA_FILE);
  else await expect(figma).toHaveCount(0);

  // The box follows the tab: its doc link is the tab's own source.
  await expect(take.getByRole("link", { name: /UI consistency doc/ })).toBeVisible();
  await siteTab(page).click();
  await expectSite(page);
  await expect(take.getByRole("link", { name: /tokens\.css/ })).toBeVisible();
});

test("the restored reference sections are on each tab, with their anchors", async ({ page }) => {
  await page.goto("/design-system");
  await expectEditor(page);
  for (const id of ["tokens", "components", "states", "number-fields", "panel-anatomy", "enhance-panels", "select-panels", "create-panels", "edit-panels", "batch-panels", "known-gaps"]) {
    await expect(page.locator(`#${id}`), id).toHaveCount(1);
  }
  await siteTab(page).click();
  await expectSite(page);
  for (const id of ["m-type", "m-space", "m-motion", "m-a11y"]) {
    await expect(page.locator(`#${id}`), id).toHaveCount(1);
  }
});

for (const id of ["m-type", "m-space", "m-motion", "m-a11y"]) {
  test(`a direct link to /design-system#${id} opens the site tab at that section`, async ({ page }) => {
    await page.goto(`/design-system#${id}`);
    await expectSite(page);
    await expect(page.locator(`#${id}`)).toBeInViewport();
  });
}

test("the editor swatches show the editor's token values, light and dark", async ({ page }) => {
  await page.goto("/design-system");
  await expectEditor(page);
  const boxes = page.locator(".dt-box").filter({ has: page.locator(".dt-chip") });
  await expect(boxes).toHaveCount(2);
  for (const [i, theme] of [EDITOR_TOKENS.light, EDITOR_TOKENS.dark].entries()) {
    const chips = boxes.nth(i).locator(".dt-chip[data-token]");
    const n = await chips.count();
    expect(n, "eight swatches a theme").toBe(8);
    for (let c = 0; c < n; c++) {
      const chip = chips.nth(c);
      const token = (await chip.getAttribute("data-token")) as keyof typeof theme;
      const want = theme[token];
      expect(want, `${token} is an editor token`).toBeTruthy();
      await expect(chip.locator("span")).toHaveText(want);
      // The painted colour is that value too, not just the label.
      const painted = await chip.locator("i").evaluate((el) => getComputedStyle(el).backgroundColor);
      const expected = await page.evaluate((v) => {
        const probe = document.createElement("i");
        probe.style.background = v;
        document.body.append(probe);
        const got = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return got;
      }, want);
      expect(painted, token).toBe(expected);
    }
  }
});

test("the site swatches and spacing show the site's token values", async ({ page }) => {
  await page.goto("/design-system#site");
  await expectSite(page);

  // Swatches that name a token print the token and its value from siteTokens.ts…
  const codes = await page.locator(".dt-sw code").allTextContents();
  const named = codes.filter((c) => c.startsWith("--"));
  expect(named.length).toBeGreaterThanOrEqual(4);
  for (const text of named) {
    const [token, value] = text.split(" · ");
    expect(SITE_BOARD_TOKENS[token.slice(2)], token).toBe(value);
  }
  // …the page colour is the board's background…
  expect(codes).toContain(SITE_BOARD_TOKENS.background);
  // …and siteTokens.ts agrees with the stylesheet the page is drawn with.
  const live = await page.locator(".board--cream").first().evaluate((el, names) => {
    const cs = getComputedStyle(el);
    return Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(`--${n}`).trim()]));
  }, Object.keys(SITE_BOARD_TOKENS).filter((k) => k.startsWith("b-")));
  // The production build minifies custom properties (`0.02` comes out `.02`), so
  // compare the numbers, not their spelling.
  const norm = (v: string) => v.replace(/(^|[^\d.])0\./g, "$1.").replace(/\s+/g, " ");
  for (const [name, value] of Object.entries(live)) expect(norm(value), `--${name}`).toBe(norm(SITE_BOARD_TOKENS[name]));

  // Spacing rows: the label's pixels and the bar's width both come from the token.
  const rows = page.locator(".dt-space[data-token]");
  expect(await rows.count()).toBe(5);
  for (let r = 0; r < 5; r++) {
    const row = rows.nth(r);
    const token = (await row.getAttribute("data-token")) as string;
    const px = Math.round(parseFloat(SITE_TOKENS[token]) * 16);
    await expect(row.locator("code")).toHaveText(`--${token} · ${px}`);
    const width = await row.locator("i").evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.round(width), token).toBe(px);
  }
});

for (const path of ["/design-system", "/design-system#site"]) {
  test(`no horizontal overflow at 390 px: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    if (path.endsWith("#site")) await expectSite(page);
    else await expectEditor(page);
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll, "page is no wider than the viewport").toBeLessThanOrEqual(client);
  });
}

/** What the open tab says, piece by piece, code aside; and the ids a link can name. */
const said = (page: Page) =>
  page.locator("main").evaluate((main) => {
    const pieces: string[] = [];
    const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const text = walk.currentNode.nodeValue?.trim();
      if (text && !walk.currentNode.parentElement?.closest("code")) pieces.push(text);
    }
    for (const el of main.querySelectorAll("[aria-label], [title], [alt]")) {
      for (const name of ["aria-label", "title", "alt"]) pieces.push(el.getAttribute(name) ?? "");
    }
    return { pieces, ids: [...main.querySelectorAll("[id]")].map((el) => el.id) };
  });

// Files, classes, sizes and typefaces: the same in every language, and in no dictionary.
const A_NAME = /^[\w./-]+\.(md|css|ts)$|^\.[a-z]+$|^(xs|sm|md|lg|px|pill|logo)$|^(JetBrains Mono|Marketing README|Interface · DM Sans)$/;
const A_VALUE = /^#[0-9a-f]{6}$|^[\d–.]+ ?(px|rem)$/;

for (const { lang, prefix } of [{ lang: "es", prefix: "/es" }, { lang: "fr", prefix: "/fr" }] as const) {
  for (const hash of ["", "#site"]) {
    test(`${lang}: no English is left on /design-system${hash}, and a section keeps its address`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const selected = page.getByRole("tab", { selected: true });
      await page.goto(`/design-system${hash}`);
      await expect(selected).toHaveId(hash ? "dt-tab-site" : "dt-tab-editor");
      const english = await said(page);

      const response = await page.goto(`${prefix}/design-system${hash}`);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(selected).toHaveId(hash ? "dt-tab-site" : "dt-tab-editor");
      const translated = await said(page);

      const messages: Record<string, string> = designSystem.messages;
      const same = new Set((MAY_MATCH_ENGLISH[lang].designSystem ?? []).map((key) => messages[key]));
      const before = new Set(english.pieces);
      const left = translated.pieces.filter(
        (t) => before.has(t) && /[a-z]{2}/i.test(t) && !same.has(t) && !A_NAME.test(t) && !A_VALUE.test(t),
      );
      expect(left).toEqual([]);
      expect(translated.ids).toEqual(english.ids);
      expect(errors).toEqual([]);
    });
  }
}

test("en-GB: the page is spelled the British way on both tabs", async ({ page }) => {
  for (const hash of ["", "#site"]) {
    await page.goto(`/en-gb/design-system${hash}`);
    await expect(page.getByRole("tab", { selected: true })).toHaveId(hash ? "dt-tab-site" : "dt-tab-editor");
    const { pieces } = await said(page);
    expect(pieces.join("\n")).toMatch(/\bcolours?\b/i);
    expect(pieces.filter((t) => /\b(colors?|gray|centered|labeled)\b/i.test(t))).toEqual([]);
  }
});

test("switching tabs stays in the page's language, also after a reload", async ({ page }) => {
  await page.goto("/es/design-system");
  await expect(page.locator(".cmdk"), "the page has started").toBeAttached();
  await page.locator("#dt-tab-site").click();
  await expect(page).toHaveURL(/\/es\/design-system#site$/);
  await page.locator("#dt-tab-site").press("ArrowLeft");
  await expect(page).toHaveURL(/\/es\/design-system$/);
  await page.locator("#dt-tab-editor").press("End");
  await page.reload();
  await expect(page).toHaveURL(/\/es\/design-system#site$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("tab", { selected: true })).toHaveId("dt-tab-site");
});
