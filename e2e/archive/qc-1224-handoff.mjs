// QC 12-24-2026 (docs/qc/qc-1224.md): the language carried between the website
// and the editor. The `ih_lang` cookie is written only on imagehorse.app, so
// both local builds are served under the real names inside this browser; every
// other address is refused and nothing leaves the machine.
//   node e2e/archive/qc-1224-handoff.mjs http://127.0.0.1:4391 http://127.0.0.1:4381
import { chromium } from "@playwright/test";
import { join } from "node:path";
const [SITE, EDITOR] = process.argv.slice(2);
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
const context = await browser.newContext({ locale: "en-US", serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
await context.route("**/*", async (route) => {
  const u = new URL(route.request().url());
  if (["blob:", "data:"].includes(u.protocol)) return route.continue();
  const local = { "imagehorse.app": SITE, "edit.imagehorse.app": EDITOR }[u.hostname];
  if (!local) return route.abort();
  const res = await fetch(local + u.pathname + u.search, { redirect: "manual" });
  const headers = Object.fromEntries(res.headers);
  delete headers["content-encoding"]; delete headers["content-length"];
  return route.fulfill({ status: res.status, headers, body: Buffer.from(await res.arrayBuffer()) });
});
let failed = 0;
const check = (what, got, want) => { const ok = String(got) === String(want); if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${what}: ${got}${ok ? "" : ` (wanted ${want})`}`); };
const cookie = async () => (await context.cookies("https://imagehorse.app")).find((c) => c.name === "ih_lang")?.value;
const lang = (p) => p.evaluate(() => document.documentElement.lang);
const until = async (f, want) => { for (let i = 0; i < 60 && (await f()) !== want; i++) await new Promise((r) => setTimeout(r, 100)); return f(); };

const page = await context.newPage();
await page.goto("https://imagehorse.app/pricing");
await page.locator(".ih-lang > button").click();
await page.locator(".ih-lang__list").getByRole("link", { name: "Français" }).click();
await page.waitForURL("**/fr/pricing");
check("a pick on the site writes ih_lang", await cookie(), "fr");
const link = await page.locator(".ih-header > .cta").getAttribute("href");
console.log("     the site's Open editor link:", link);
await page.goto(new URL(link, "https://imagehorse.app").href.replace(/^https?:\/\/[^/]+/, "https://edit.imagehorse.app"));
check("Open editor from /fr", await until(() => lang(page), "fr"), "fr");
check("?lang= leaves the address", new URL(page.url()).search, "");
const fresh = await context.newPage();
await fresh.goto("https://edit.imagehorse.app/");
check("the editor opened on its own follows the cookie", await until(() => lang(fresh), "fr"), "fr");
await fresh.close();
// Two editor tabs: the first one was parked. Open it again.
await page.goto("https://edit.imagehorse.app/");
await until(() => lang(page), "fr");

await page.locator('input[type="file"]').first().setInputFiles(join(import.meta.dirname, "..", "fixtures", "checker.png"));
await page.locator("canvas.main-canvas").waitFor();
await page.waitForTimeout(1500);
await page.locator('button[aria-label="Paramètres"]').first().click({ timeout: 8000 });
await page.getByRole("radio", { name: "Español", exact: true }).click();
await page.getByRole("button", { name: "Appliquer", exact: true }).click();
check("a pick in the editor", await until(() => lang(page), "es"), "es");
check("…writes ih_lang", await until(cookie, "es"), "es");
await page.reload();
check("…and stays after a reload", await until(() => lang(page), "es"), "es");
const site = await context.newPage();
await site.goto("https://imagehorse.app/pricing");
await site.waitForTimeout(800);
check("the website's English address stays English", await lang(site), "en");
console.log("     what the site offers a person whose cookie says es:", JSON.stringify(await site.evaluate(() => [...document.querySelectorAll("[lang=es]")].map((e) => e.innerText).filter(Boolean).slice(0, 3))));
await browser.close();
console.log(failed ? `${failed} FAILED` : "all ok");
process.exit(failed ? 1 : 0);
