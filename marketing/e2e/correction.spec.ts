import { test, expect } from "@playwright/test";
import esContact from "../src/i18n/es/contact";
import esSite from "../src/i18n/es/site";
import frContact from "../src/i18n/fr/contact";
import frSite from "../src/i18n/fr/site";
import { correctionHash } from "../../shared/i18n/correction";

// "Send a correction" (ADR-125's Beta): the Contact form with the page, the
// line and its words filled in, and nothing sent before the button.
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test e2e/correction.spec.ts

const LANGS = [
  { lang: "es", contact: esContact, site: esSite },
  { lang: "fr", contact: frContact, site: frSite },
];

for (const { lang, contact, site } of LANGS) {
  test(`${lang}: the editor's link fills the form, and only Send sends it`, async ({ page }) => {
    const left: string[] = [];
    page.on("request", (r) => { if (r.method() !== "GET" || r.url().includes("Una")) left.push(r.url()); });
    await page.goto(`/${lang}/contact${correctionHash({ page: "Settings › General", line: "editor/settings/settings.title", text: "Una línea & más" })}`);
    const field = (name: string) => page.getByRole("textbox", { name, exact: true });
    await expect(field(contact["words.page"])).toHaveValue("Settings › General");
    await expect(field(contact["words.line"])).toHaveValue("editor/settings/settings.title");
    await expect(field(contact["words.text"])).toHaveValue("Una línea & más");
    const should = field(contact["topic.words.message"]);
    await expect(should).toHaveValue("");

    // Empty, the button sends nothing.
    const send = page.getByRole("button", { name: contact["topic.words.cta"] });
    await send.click();
    expect(await should.evaluate((el: HTMLTextAreaElement) => el.validity.valueMissing)).toBe(true);
    await should.fill("Una mejor");
    expect(left).toEqual([]);
    // Analytics queues the page's address: it must not have the correction in it.
    const queued = await page.evaluate(() => JSON.stringify((window as unknown as { dataLayer?: ArrayLike<unknown>[] }).dataLayer?.map((d) => Array.from(d)) ?? []));
    expect(queued).toContain("page_view");
    expect(queued).not.toContain("correction");
    expect(page.url()).not.toContain("#");

    // This build has no relay key, so Send is a letter in the person's own mail app.
    await send.click();
    await expect(page.getByRole("status")).toBeVisible();
  });

  test(`${lang}: the site's link brings the page, and the words that were selected`, async ({ page }) => {
    await page.goto(`/${lang}/about`);
    const link = page.locator(".ih-langs").getByRole("link", { name: site["language.correct"] });
    await expect(link).toHaveAttribute("href", `/${lang}/contact${correctionHash({ page: `/${lang}/about` })}`);

    const heading = page.getByRole("heading", { level: 1 });
    const words = (await heading.innerText()).replace(/\s+/g, " ").trim();
    await heading.selectText();
    await link.click();
    const field = (name: string) => page.getByRole("textbox", { name, exact: true });
    await expect(field(contact["words.page"])).toHaveValue(`/${lang}/about`);
    await expect(field(contact["words.text"])).toHaveValue(words);
    await expect(field(contact["words.line"])).toHaveValue(/^site\/about\//);
    expect(page.url()).not.toContain("#");
  });
}

test("English has no such link, and its Contact page still opens on a question", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.locator(".ih-correct")).toHaveCount(0);
  await expect(page.locator(".ct-pick")).toHaveCount(5);
  await expect(page.locator(".ct-pick").first()).toHaveAttribute("aria-pressed", "true");
});
