import { test, expect, type Locator, type Page } from "@playwright/test";
import { shareCard } from "../scripts/og-cards.mjs";
import esCards from "../src/i18n/es/featureCards";
import { narrationFor } from "../src/data/narrations";
import { linkTo } from "../src/i18n/Link";
import { setLocale } from "../src/i18n/locale";
import { contact as usContact } from "../src/i18n/en-US/contact";
import esContact from "../src/i18n/es/contact";
import frContact from "../src/i18n/fr/contact";
import esSite from "../src/i18n/es/site";
import frSite from "../src/i18n/fr/site";
import esNotes from "../src/i18n/es/featureNotes";
import frCards from "../src/i18n/fr/featureCards";
import frNotes from "../src/i18n/fr/featureNotes";
import frPosts from "../src/i18n/fr/posts";

// The site in four languages: the address says which (src/i18n/locale.ts).
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test e2e/languages.spec.ts

const SITE = "https://imagehorse.app";
const LANGS = [
  { lang: "en", prefix: "", heading: "Named after a horse. The horse is real." },
  { lang: "en-GB", prefix: "/en-gb", heading: "Named after a horse. The horse is real." },
  { lang: "es", prefix: "/es", heading: "Lleva el nombre de un caballo. El caballo es real." },
  { lang: "fr", prefix: "/fr", heading: "Il porte le nom d’un cheval. Le cheval existe." },
];
/** "v10.13.2" or "v10.13 · 28 dic", as a number that sorts by release. */
const order = (version: string) => {
  const [, major, minor] = version.match(/^v(\d+)\.(\d+)/)!;
  return Number(major) * 1000 + Number(minor);
};
const flag = (page: Page) => page.locator(".ih-lang > button");

/** React says so in the console when the page it draws is not the one it was
 *  sent: a wrong language on either side. */
function pageErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /hydrat|Minified React/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}

for (const { lang, prefix, heading } of LANGS) {
  test(`${lang}: the page, its head and its links are in that language`, async ({ page, request }) => {
    const errors = pageErrors(page);
    // As sent, before any script runs: what a crawler reads.
    const html = await (await request.get(`${prefix}/about`)).text();
    expect(html).toContain(`<html lang="${lang}">`);
    expect(html).toContain(heading);

    await page.goto(`${prefix}/about`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE}${prefix}/about`);
    // Every language names all of them, itself included.
    const alternates = page.locator('link[rel="alternate"][hreflang]');
    await expect(alternates).toHaveCount(5);
    for (const other of LANGS) {
      await expect(page.locator(`link[hreflang="${other.lang}"]`)).toHaveAttribute("href", `${SITE}${other.prefix}/about`);
    }
    await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute("href", `${SITE}/about`);

    // Moving inside the site keeps the language, without a page load.
    await page.locator(`.ih-mainnav a[href="${prefix}/pricing"]`).click();
    await expect(page).toHaveURL(new RegExp(`${prefix}/pricing$`));
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE}${prefix}/pricing`);
    expect(errors).toEqual([]);
  });
}

test("the flag opens a list from the keyboard, and a pick opens this page in that language", async ({ page }) => {
  await page.goto("/pricing");
  await flag(page).focus();
  await expect(flag(page)).toHaveAccessibleName("Language: English (US)");
  await page.keyboard.press("Enter");
  const list = page.getByRole("navigation", { name: "Language" }).first();
  // Focus lands on the language in use; Escape gives it back to the flag.
  await expect(list.getByRole("link", { name: "English (US)" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(flag(page)).toBeFocused();
  await expect(flag(page)).toHaveAttribute("aria-expanded", "false");

  await page.keyboard.press("Enter");
  await list.getByRole("link", { name: "Español" }).click();
  await expect(page).toHaveURL(/\/es\/pricing$/);
  await expect(flag(page)).toHaveAccessibleName("Idioma: Español");
  // The editor opens in it too.
  await expect(page.locator(".ih-header > .cta")).toHaveAttribute("href", /\/\?lang=es$/);
});

test("the footer has the four languages, without the scripts", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/fr/contact");
  await page.locator(".ih-langs").getByRole("link", { name: "English (UK)" }).click();
  await expect(page).toHaveURL(/\/en-gb\/contact$/);
  await context.close();
});

test.describe("Español and Français are marked Beta, the two Englishes are not", () => {
  const marked = async (list: Locator) => {
    for (const name of ["Español Beta", "Français Beta", "English (US)", "English (UK)"]) {
      await expect(list.getByRole("link", { name, exact: true })).toBeVisible();
    }
  };

  for (const { lang, prefix } of LANGS) {
    test(`${lang}: in the bar and in the footer`, async ({ page }) => {
      await page.goto(`${prefix}/pricing`);
      await marked(page.locator(".ih-langs"));
      await flag(page).click();
      await marked(page.locator(".ih-lang__list"));
    });
  }

  test("in the phone menu", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/fr/pricing");
    await page.getByRole("button", { name: "Ouvrir le menu", exact: true }).click();
    await marked(page.locator(".mn-langs"));
  });

  test("in the footer without the scripts", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto("/es/contact");
    await marked(page.locator(".ih-langs"));
    await context.close();
  });
});

// Every page and post is translated today, so there is no such link to click. The
// next post is one until its translation lands (posts/translated.ts).
test("a post only in English is linked at its plain address, and says so", () => {
  setLocale("es");
  try {
    expect(linkTo("/blog/not-translated-yet")).toEqual({ href: "/blog/not-translated-yet", english: true });
    expect(linkTo("/blog/narrow-windows")).toEqual({ href: "/es/blog/narrow-windows", english: false });
  } finally {
    setLocale("en-US");
  }
});

test("a wrong address is a 404 in its own language, also for a page that has no translation", async ({ page }) => {
  const errors = pageErrors(page);
  for (const path of ["/es/nada", "/es/blog/not-translated-yet"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ese sendero no lleva a ninguna parte.");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
  expect(errors).toEqual([]);
});

// A crawler, a link preview, or a reader without JavaScript gets only the file.
test("a wrong address is a 404 in its own language before any script runs", async ({ request }) => {
  for (const [path, lang, title, heading] of [
    ["/nothing", "en", "Page not found", "That trail doesn’t go"],
    ["/en-gb/nothing", "en-GB", "Page not found", "That trail doesn’t go"],
    ["/es/nada", "es", "Página no encontrada", "Ese sendero no lleva"],
    ["/es/blog/not-translated-yet", "es", "Página no encontrada", "Ese sendero no lleva"],
    ["/fr/rien", "fr", "Page introuvable", "Ce sentier ne mène"],
  ] as const) {
    const response = await request.get(path);
    const html = await response.text();
    expect(response.status(), path).toBe(404);
    const found = [`<html lang="${lang}">`, `<title>${title}`, heading, 'content="noindex'].map((words) => html.includes(words));
    expect(found, `${path}: language, title, heading, noindex`).toEqual([true, true, true, true]);
  }
  // A page that exists is still itself.
  expect((await request.get("/es/pricing")).status()).toBe(200);
});

test.describe("a reader whose browser is in Spanish", () => {
  test.use({ locale: "es-MX" });

  test("is asked once, never sent there", async ({ page }) => {
    await page.goto("/about");
    const offer = page.locator(".ih-offer");
    await expect(offer).toContainText("¿Ver esta página en español?");
    await expect(page).toHaveURL(/\/about$/);
    await offer.getByRole("button", { name: "No, gracias" }).click();
    await expect(offer).toHaveCount(0);
    await page.goto("/pricing");
    await expect(page.locator(".ih-footer")).toBeVisible();
    await expect(offer).toHaveCount(0);
  });

  test("a yes opens the same page in Spanish, which does not ask", async ({ page }) => {
    await page.goto("/about");
    await page.locator(".ih-offer").getByRole("link", { name: "Ver en español" }).click();
    await expect(page).toHaveURL(/\/es\/about$/);
    await expect(page.locator(".ih-offer")).toHaveCount(0);
  });
});

test("the sitemap lists every translated page in every language", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const entries = new Map(
    [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, body]) => [
      body!.match(/<loc>(.*?)<\/loc>/)![1]!,
      new Map([...body!.matchAll(/hreflang="(.*?)" href="(.*?)"/g)].map((m) => [m[1]!, m[2]!])),
    ]),
  );
  const translated = [...entries].filter(([, alternates]) => alternates.size);
  expect(translated.length).toBe((34 + 6) * 4);
  for (const [loc, alternates] of translated) {
    expect([...alternates.keys()].sort()).toEqual(["en", "en-GB", "es", "fr", "x-default"]);
    expect([...alternates.values()]).toContain(loc);
    // Each page it names lists the same set back, and exists.
    for (const href of new Set(alternates.values())) {
      expect(Object.fromEntries(entries.get(href)!)).toEqual(Object.fromEntries(alternates));
    }
    expect((await request.get(loc.replace(SITE, "") || "/")).status(), loc).toBe(200);
  }
});

/** The heading a page has when it is loaded at its own address. */
async function headingAt(page: Page, path: string) {
  await page.goto(path);
  return page.getByRole("heading", { level: 1 }).innerText();
}

/** The search mounts once the page is idle; a key pressed before that is lost. */
async function openSearch(page: Page, query: string) {
  await expect(page.locator(".cmdk")).toBeAttached();
  await page.keyboard.press("Control+k");
  await page.getByRole("dialog").locator("input").fill(query);
}

for (const [home, query, path] of [
  ["/fr", "Fonctions", "/fr/features"],
  ["/fr", "Architecture", "/fr/architecture"],
  ["/es", "Precios", "/es/pricing"],
] as const) {
  test(`Ctrl K opens ${path} in that language`, async ({ page }) => {
    const heading = await headingAt(page, path);
    await page.goto(`${home}/about`);
    await openSearch(page, query);
    await expect(page.getByRole("option", { selected: true })).toContainText(query);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading, { useInnerText: true });
  });
}

test("Back after a reload is still in the page's language", async ({ page }) => {
  // Both moves must stay in the document. A full load brings its own words, and
  // this test would pass without looking at anything.
  const mark = async () => {
    await expect(page.locator(".cmdk"), "the page has started").toBeAttached();
    await page.evaluate(() => document.documentElement.setAttribute("data-same-document", ""));
  };
  const same = page.locator("html[data-same-document]");

  const heading = await headingAt(page, "/fr/about");
  await mark();
  await page.locator(".ih-footer").getByRole("link", { name: "Tarifs" }).click();
  await expect(page).toHaveURL(/\/fr\/pricing$/);
  await expect(same).toBeAttached();
  await page.reload();
  await mark();
  await page.goBack();
  await expect(page).toHaveURL(/\/fr\/about$/);
  await expect(same).toBeAttached();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
});

test("in French, Ctrl K describes the features in French", async ({ page }) => {
  await page.goto("/fr/about");
  await openSearch(page, "Bordure du texte");
  const hint = page.getByRole("option", { name: /^Bordure du texte/ }).locator(".cmdk__hint");
  await expect(hint).not.toHaveAttribute("lang", "en");
  await expect(hint).not.toContainText("a border around");
});

// "Herramientas" was cut to "HERRAMIENT…", then "Fine print" to "FINE PRIN…".
for (const { lang, prefix } of LANGS) for (const width of [360, 1024]) {
  test(`${lang}: every tab on the sitemap's tree is a whole word at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${prefix}/sitemap`);
    await page.evaluate(() => document.fonts.ready);
    const tabs = page.locator(".sm-stage .ih-tab");
    await expect(tabs.first()).toBeVisible();
    const cut = () => tabs.evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent));
    await expect.poll(cut).toEqual([]);
  });
}

test("a shared page shows a picture in its own language", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const pages = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]!.replace(SITE, "") || "/");
  const spanish = pages.filter((p) => p === "/es" || p.startsWith("/es/"));
  expect(spanish.length).toBe(34 + 6);
  for (const es of spanish) {
    const path = es.replace(/^\/es/, "");
    const pictures = await Promise.all(
      LANGS.map(async ({ prefix }) => {
        const html = await (await request.get(prefix + path || "/")).text();
        const of = (tag: string) => html.match(new RegExp(`<meta (?:property|name)="${tag}" content="(.*?)"`))![1]!;
        expect(of("twitter:image")).toBe(of("og:image"));
        // What the picture says: a page's title, a post's headline.
        const says = path.startsWith("/blog/") ? JSON.parse(`"${html.match(/"headline":"((?:[^"\\]|\\.)*)"/)![1]}"`) : of("og:title");
        expect(of("og:image:alt")).toBe(says);
        const file = await request.get(of("og:image").replace(SITE, ""));
        expect(file.headers()["content-type"], prefix + path).toMatch(/^image\/(png|webp)$/);
        // Two of the committed English pictures are WebP; the drawn ones are PNG.
        if (!prefix) return of("og:image");
        const png = await file.body();
        expect([png.readUInt32BE(16), png.readUInt32BE(20)], prefix + path).toEqual([1200, 630]);
        return of("og:image");
      }),
    );
    expect(new Set(pictures).size, path || "/").toBe(4);
  }
});

test("a post's picture is drawn with its translated headline, not its title", async ({ request }) => {
  const post = "engine-in-a-worker";
  const { [`${post}.headline` as const]: headline, [`${post}.title` as const]: title } = frPosts;
  expect(headline).not.toBe(title);
  const png = await (await request.get(`/og/fr/blog/${post}.png`)).body();
  expect(png.equals(shareCard({ title: headline, kicker: "Blog" }))).toBe(true);
});

// A release adds features and notes before anyone has translated them, so a line
// may be in English, and marked so, while it is newer than the dictionary.
for (const { lang, cards, notes } of [
  { lang: "es", cards: esCards, notes: esNotes },
  { lang: "fr", cards: frCards, notes: frNotes },
] as const) {
  test(`${lang}: the engineering lines and "Just shipped" are translated, but for what is newer`, async ({ page }) => {
    await page.goto(`/${lang}/features`);
    // Every row open, so every engineering line is on the page.
    await page.locator(".fx-main").evaluate((main) => {
      for (const row of main.querySelectorAll<HTMLElement>('.fx-row[aria-expanded="false"]')) row.click();
    });
    await expect(page.locator('.fx-row[aria-expanded="false"]')).toHaveCount(0);
    const rows = await page.locator(".fx-item:has(.fx-det)").evaluateAll((items) =>
      items.map((el) => ({ slug: el.id, lang: el.querySelector<HTMLElement>(".fx-det")!.lang })),
    );
    expect(rows.length).toBeGreaterThan(50);
    // A row whose name is translated was here when the notes were.
    const known = new Set(Object.keys(cards).flatMap((k) => (k.endsWith(".title") ? [k.slice(0, -".title".length)] : [])));
    expect(rows.filter((r) => r.lang && known.has(r.slug)).map((r) => r.slug)).toEqual([]);

    const newest = Math.max(...Object.keys(notes).flatMap((k) => (/^v\d/.test(k) ? [order(k)] : [])));
    const shipped = await page.locator(".fx-new__list li").evaluateAll((items) =>
      items.map((el) => ({ tab: el.querySelector(".ih-tab")!.textContent!.trim(), lang: el.querySelector<HTMLElement>(".fx-new__text")!.lang })),
    );
    expect(shipped.length).toBe(6);
    expect(shipped.filter((s) => s.lang && order(s.tab) <= newest)).toEqual([]);
  });
}

const POST = "/blog/engine-in-a-worker";
const POSTS = [
  { lang: "es", prefix: "/es", heading: "Sacamos el motor del hilo principal.", section: "Una promesa no es una respuesta", audio: "Escuchar · narración · {n} min", play: "Reproducir la narración" },
  { lang: "fr", prefix: "/fr", heading: "Le moteur a quitté le fil principal.", section: "Une promesse n’est pas une réponse", audio: "Écouter · narration · {n} min", play: "Lancer la narration" },
];

for (const { lang, prefix, heading, section, audio, play } of POSTS) {
  test(`${lang}: a blog post is in that language, and so is its recording`, async ({ page, request }) => {
    const errors = pageErrors(page);
    const html = await (await request.get(`${prefix}${POST}`)).text();
    expect(html).toContain(`<html lang="${lang}">`);
    expect(html).toContain(section);

    // From the blog's own list, without a page load.
    await page.goto(`${prefix}/blog`);
    await page.locator(`main a[href="${prefix}${POST}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`${prefix}${POST}$`));
    await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByRole("heading", { level: 2, name: section })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE}${prefix}${POST}`);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(5);

    // The recording is this language's own, so the box doesn't call it English.
    const own = narrationFor(`/audio${POST.slice("/blog".length)}.mp3`, 15, lang as "es" | "fr");
    expect(own.local).toBe(true);
    const box = page.locator(".au-box");
    await expect(box).toContainText(audio.replace("{n}", String(own.minutes)));
    await box.getByRole("button", { name: play }).click();
    await expect(page.locator("audio")).toHaveAttribute("src", own.src);
    expect((await request.head(own.src)).status()).toBe(200);

    // The next posts are in the language too.
    for (const link of await page.locator(".po-next-row a").all()) {
      await expect(link).toHaveAttribute("href", new RegExp(`^${prefix}/blog/`));
    }
    expect(errors).toEqual([]);
  });

  test(`${lang}: a drawn scene's captions are in that language`, async ({ page }) => {
    await page.goto(`${prefix}${POST}`);
    const scene = page.locator(".po-body figure").first();
    await scene.scrollIntoViewIfNeeded();
    await expect(scene).toContainText(lang === "es" ? "Hilo principal" : "Fil principal");
    await expect(scene).not.toContainText("Main thread");
  });
}

test("the flag on a post opens the same post in that language", async ({ page }) => {
  await page.goto(POST);
  await flag(page).click();
  await page.locator(".ih-lang__list").getByRole("link", { name: "Español" }).click();
  await expect(page).toHaveURL(new RegExp(`/es${POST}$`));
  const { minutes } = narrationFor(`/audio${POST.slice("/blog".length)}.mp3`, 15, "es");
  await expect(page.locator(".au-box")).toContainText(`Escuchar · narración · ${minutes} min`);
});

test("en-GB: a post swaps the American names, and the American one keeps them", async ({ request }) => {
  const text = async (prefix: string) => (await request.get(`${prefix}/blog/entropy-is-the-default`)).text();
  const [us, gb] = [await text(""), await text("/en-gb")];
  expect(us).toContain("HomeGoods");
  expect(gb).toContain("Homesense");
  expect(gb).not.toContain("HomeGoods");
});

test("en-GB: a post is respelled, before and after the scripts, and the American one is not", async ({ page, request }) => {
  const errors = pageErrors(page);
  const path = "/blog/offline-by-construction";
  expect(await (await request.get(`/en-gb${path}`)).text()).toContain("little Wi-Fi icon went grey.");
  expect(await (await request.get(path)).text()).toContain("little Wi-Fi icon went gray.");

  await page.goto(`/en-gb${path}`);
  await expect(page.locator(".cmdk"), "the page has started").toBeAttached();
  await expect(page.locator(".po-body")).toContainText("aeroplane mode");
  await expect(page.locator(".po-body")).not.toContainText("went gray");
  expect(errors).toEqual([]);
});

// Card d30-blog-en said Spanish and French label the English recording as English.
// Since 12-31 each narrated post has a recording in every language
// (data/narrations.ts), so every label is the plain one, with that recording's length.
const NARRATED = { "entropy-is-the-default": 8, "offline-by-construction": 12, "engine-in-a-worker": 15, "warp-the-layer-keep-the-words": 5 };
const LABELS = [
  { lang: "en", locale: "en-US", prefix: "", label: "Listen · narrated · {n} min" },
  { lang: "en-GB", locale: "en-GB", prefix: "/en-gb", label: "Listen · narrated · {n} min" },
  { lang: "es", locale: "es", prefix: "/es", label: "Escuchar · narración · {n} min" },
  { lang: "fr", locale: "fr", prefix: "/fr", label: "Écouter · narration · {n} min" },
] as const;
for (const { lang, locale, prefix, label } of LABELS) {
  test(`${lang}: the four narrated posts have their own recording and that language's label, and it fits a 360 px phone`, async ({ page, request }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const [slug, english] of Object.entries(NARRATED)) {
      const own = narrationFor(`/audio/${slug}.mp3`, english, locale);
      expect(own.local, slug).toBe(true);
      expect((await request.head(own.src)).status(), own.src).toBe(200);
      await page.goto(`${prefix}/blog/${slug}`);
      const tab = page.locator(".au-box p.ih-tab");
      await expect(tab).toHaveText(label.replace("{n}", String(own.minutes)));
      // The label is in the page's language, so nothing between it and <html> may say otherwise.
      expect(await tab.evaluate((el) => el.closest("[lang]")?.getAttribute("lang"))).toBe(lang);
      await page.evaluate(() => document.fonts.ready);
      expect(await tab.evaluate((el) => el.scrollWidth - el.clientWidth), slug).toBeLessThanOrEqual(0);
    }
  });
}

// Card d01-audio (01-01-2027): the three newer recordings are a machine reading the
// page, in Beta like the translations; the US English page says nothing new.
const MACHINE = { "en-GB": "Read by a computer voice.", es: "Leído por una voz sintética.", fr: "Lu par une voix de synthèse." };
for (const { lang, locale, prefix } of LABELS) {
  test(`${lang}: the player ${locale === "en-US" ? "is as it was" : "says the recording is machine-read, in Beta, with the corrections link"}`, async ({ page, request }) => {
    const errors = pageErrors(page);
    const path = `${prefix}${POST}`;
    const html = await (await request.get(path)).text();
    await page.goto(path);
    const note = page.locator(".au-box .au-machine");
    if (locale === "en-US") {
      expect(html).not.toContain("au-machine");
      await expect(page.locator(".au-box")).toBeVisible();
      await expect(note).toHaveCount(0);
      return;
    }
    expect(html, "before the scripts too").toContain(MACHINE[locale]);
    await expect(note).toContainText(MACHINE[locale]);
    await expect(note.locator(".ih-beta")).toHaveText("Beta");
    await note.getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`${prefix}/contact$`));
    const asked = { "en-GB": usContact.messages, es: esContact, fr: frContact }[locale]["words.page"];
    await expect(page.getByRole("textbox", { name: asked, exact: true })).toHaveValue(path);
    expect(errors).toEqual([]);
  });
}

test("the twelve newer recordings are mono speech at 48 kbps, as long as their labels say", async ({ request }) => {
  for (const { locale, lang } of LABELS) {
    if (locale === "en-US") continue;
    for (const [slug, english] of Object.entries(NARRATED)) {
      const own = narrationFor(`/audio/${slug}.mp3`, english, locale);
      const file = await (await request.get(own.src)).body();
      // The first frame: past the ID3 tag, whose size is four 7-bit bytes.
      const at = file.toString("latin1", 0, 3) === "ID3" ? 10 + ((file[6] << 21) | (file[7] << 14) | (file[8] << 7) | file[9]) : 0;
      // MPEG-2 Layer III; the rate, 1 = 24 kHz; the channel mode, 3 = mono.
      expect([file[at], file[at + 1] & 0xfe, (file[at + 2] >> 2) & 3, file[at + 3] >> 6], `${lang} ${slug}`).toEqual([0xff, 0xf2, 1, 3]);
      // At 48 kbps the size is the length.
      expect(Math.round(((file.length - at) * 8) / 48_000 / 60), `${lang} ${slug}: minutes`).toBe(own.minutes);
    }
  }
});

test("a post with no recording in a language plays the US English one, and says so in Spanish and French", () => {
  const src = "/audio/a-post-with-one-recording.mp3";
  for (const locale of ["en-GB", "es", "fr"] as const) expect(narrationFor(src, 9, locale)).toEqual({ src, minutes: 9, local: false });
  expect(narrationFor(src, 9, "en-US")).toEqual({ src, minutes: 9, local: true });
  expect(esSite["narration.tabEnglish"]).toContain("en inglés");
  expect(frSite["narration.tabEnglish"]).toContain("en anglais");
});
