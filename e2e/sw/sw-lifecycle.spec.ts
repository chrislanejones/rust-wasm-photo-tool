import { test, expect } from "../guard/test";
import type { BrowserContext, Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// The service worker, with its switch on and off (ADR-130). Runs under
// playwright.sw.config.ts: three builds on one origin, and `deploy()` says which
// one the server has. "old" is the release people have, "new" the next one,
// "kill" the build that removes the worker.
//
// NOTE on request interception: page.route() is deliberately absent from the
// worker's tests. Playwright's routing does not see requests a service worker
// answers from its cache. The builds point Convex and Clerk at hosts that don't
// resolve instead. The skew tests DO use it: they block the worker.
// ─────────────────────────────────────────────────────────────────────────────

const PHOTO = join(__dirname, "..", "fixtures", "checker.png");
const ASK = "Update to the latest version?";
const PACK = "ih-editor-pack";

type Build = "old" | "new" | "kill";
const deploy = async (page: Page, to: Build) =>
  expect(await (await page.request.get(`/__drill/root?to=${to}`)).text()).toBe(to);

/** Which release the page is running, by its own entry script. */
const running = (page: Page) =>
  page.evaluate(() => document.querySelector<HTMLScriptElement>('script[type="module"][src]')!.src);
const deployedScript = async (page: Page) =>
  new URL(/<script type="module"[^>]* src="([^"]+)"/.exec(await (await page.request.get("/")).text())![1], page.url()).href;

const switchOn = (context: BrowserContext) =>
  context.addInitScript(() => localStorage.setItem("ih_service_worker", "1"));

/** React is up. Not "#root has a child": index.html's boot shell is one. */
const appUp = (page: Page) =>
  expect(page.locator('input[type="file"]').first()).toBeAttached({ timeout: 30_000 });

const cached = (page: Page) =>
  page.evaluate(async () => {
    const out: Record<string, string[]> = {};
    for (const name of await caches.keys()) {
      out[name] = (await (await caches.open(name)).keys()).map((r) => r.url);
    }
    return out;
  });
const registrations = (page: Page) =>
  page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);
/** Have the browser look until it has found the build just deployed. One look is
 *  not enough: it can join one under way, which read the site before that. */
const update = (page: Page) =>
  page.evaluate(async () => {
    const r = (await navigator.serviceWorker.getRegistration())!;
    const had = [r.active, r.waiting, r.installing];
    while ([r.active, r.waiting, r.installing].every((w) => w === null || had.includes(w))) {
      await r.update();
      await new Promise((done) => setTimeout(done, 200));
      if (!(await navigator.serviceWorker.getRegistration())) return;
    }
  });
const waiting = (page: Page) =>
  page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);

/** Visit twice, so the worker is installed, serving the page, and the editor
 *  pack is in (on a screen wide enough to edit). */
async function installed(page: Page, { pack = true } = {}) {
  await page.goto("/");
  await appUp(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  if (pack) await expect.poll(async () => (await cached(page))[PACK]?.length ?? 0, { timeout: 30_000 }).toBe(7);
  await page.reload();
  await appUp(page);
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
}

async function openPhoto(page: Page) {
  await page.locator('input[type="file"]').first().setInputFiles([PHOTO]);
  await expect(page.locator("canvas.main-canvas")).toBeVisible({ timeout: 60_000 });
}

test.beforeEach(async ({ page }) => deploy(page, "old"));

test.describe("switch off", () => {
  test("nothing is registered, fetched or cached", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (r) => asked.push(new URL(r.url()).pathname));
    await page.addInitScript(() => {
      const w = window as unknown as { __registers: number };
      w.__registers = 0;
      const real = ServiceWorkerContainer.prototype.register;
      ServiceWorkerContainer.prototype.register = function (...args) { w.__registers++; return real.apply(this, args); };
    });
    await page.goto("/");
    await openPhoto(page);
    await page.waitForTimeout(3500); // past the 2.5 s the worker's checks wait
    expect(await page.evaluate(() => (window as unknown as { __registers: number }).__registers)).toBe(0);
    expect(await registrations(page)).toBe(0);
    expect(await cached(page)).toEqual({});
    expect(asked.filter((p) => /sw\.js|sw-switch|swClient|workbox|version\.json/.test(p))).toEqual([]);
  });

  test("turning it off removes the worker and its caches on the next load", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("ih_service_worker", "1"));
    await installed(page);
    await page.evaluate(() => localStorage.removeItem("ih_service_worker"));
    await page.reload();
    await expect.poll(() => registrations(page)).toBe(0);
    await expect.poll(() => cached(page)).toEqual({});
  });
});

test.describe("switch on", () => {
  test.beforeEach(({ context }) => switchOn(context));

  test("the second load works offline, and a photo opens in the engine", async ({ page, context }) => {
    await installed(page);
    await context.setOffline(true);
    try {
      const response = await page.reload();
      expect(response?.fromServiceWorker()).toBe(true);
      await appUp(page);
      await openPhoto(page);
    } finally {
      await context.setOffline(false);
    }
  });

  test("the caches hold the app's own files, and never a photo or an answer from a server", async ({ page }) => {
    await installed(page);
    await openPhoto(page);
    await page.waitForTimeout(3000); // the edit's first save
    const all = await cached(page);
    expect(Object.keys(all).sort()).toEqual([PACK, expect.stringContaining("workbox-precache")]);
    const origin = new URL(page.url()).origin;
    const paths = Object.values(all).flat().map((u) => {
      expect(u.startsWith(`${origin}/`), u).toBe(true);
      return new URL(u).pathname;
    });
    const shell = /^\/(index\.html|manifest\.webmanifest|favicon\.svg|Image-Horse-Logo\.svg|apple-touch-icon\.png|icon-(maskable-)?\d+\.png|assets\/[^/]+\.(js|css|svg|woff2)|fonts\/[^/]+\.woff2|workbox-[^/]+\.js)$/;
    const pack = /^\/(assets\/stamp_tool_bg[^/]*\.wasm|fonts\/Liberation[^/]+\.ttf)$/;
    expect(paths.filter((p) => !shell.test(p) && !pack.test(p))).toEqual([]);
    expect(all[PACK].map((u) => new URL(u).pathname).filter((p) => !pack.test(p))).toEqual([]);
  });

  test("a phone keeps the shell only: no engine is asked for or cached", async ({ page, context }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const engine: string[] = [];
    context.on("request", (r) => { if (/\.wasm(\?|$)|Liberation/.test(r.url())) engine.push(r.url()); });
    await installed(page, { pack: false });
    await page.waitForTimeout(3500);
    expect(engine).toEqual([]);
    expect(Object.values(await cached(page)).flat().filter((u) => /\.wasm|\.ttf/.test(u))).toEqual([]);
    await context.setOffline(true);
    await page.reload();
    await appUp(page);
    await context.setOffline(false);
  });

  test("a new build, no photo, one tab: switches by itself when the app opens", async ({ page }) => {
    await installed(page);
    await deploy(page, "new");
    const next = await deployedScript(page);
    expect(await running(page)).not.toBe(next);
    await page.reload();
    await expect.poll(() => running(page).catch(() => ""), { timeout: 30_000 }).toBe(next);
    await appUp(page);
    await expect(page.getByText(ASK)).toHaveCount(0);
    // The old engine is gone from the pack, the new one is in it.
    await expect.poll(async () => (await cached(page))[PACK]?.length).toBe(7);
  });

  test("the build check hears from the site only after the switch: still switches, and asks nothing", async ({ page }) => {
    await installed(page);
    await deploy(page, "new");
    const next = await deployedScript(page);
    await page.addInitScript(() => {
      const switched = new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener("controllerchange", () => resolve());
        window.setTimeout(resolve, 6000);
      });
      // The page sees the new worker as ready a second late, so the check's
      // dialog, if it opens one, is there first.
      const add = ServiceWorker.prototype.addEventListener;
      ServiceWorker.prototype.addEventListener = function (this: ServiceWorker, type: string, fn: EventListener) {
        add.call(this, type, (e: Event) => void window.setTimeout(() => fn.call(this, e), this.state === "activated" ? 1000 : 0));
      } as typeof add;
      const real = window.fetch;
      window.fetch = async (...args) => {
        const late = args[0] === "/version.json" && performance.now() > 2000;
        const res = await real(...args);
        if (late) await switched;
        return res;
      };
    });
    await page.reload();
    await expect.poll(() => running(page).catch(() => ""), { timeout: 30_000 }).toBe(next);
    await expect(page.getByText(ASK)).toHaveCount(0);
  });

  test("a new build with a photo open: asks, and Yes switches", async ({ page }) => {
    await installed(page);
    await openPhoto(page);
    const old = await running(page);
    await deploy(page, "new");
    const next = await deployedScript(page);
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
    await expect(page.getByText(ASK)).toBeVisible({ timeout: 30_000 });
    expect(await waiting(page)).toBe(true);
    expect(await running(page)).toBe(old);
    await page.getByRole("button", { name: "Yes", exact: true }).click();
    await expect.poll(() => running(page).catch(() => ""), { timeout: 30_000 }).toBe(next);
  });

  test("a new build once the person has started: asks, even with no photo", async ({ page }) => {
    await installed(page);
    const old = await running(page);
    await page.keyboard.press("Shift");
    await deploy(page, "new");
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
    await expect(page.getByText(ASK)).toBeVisible({ timeout: 30_000 });
    expect(await running(page)).toBe(old);
  });

  test("a photo opened while the switch is under way: asks, and never reloads under it", async ({ page }) => {
    // Holds the page's own message to the new worker, as a busy old worker
    // would hold the takeover.
    await page.addInitScript(() => {
      const w = window as unknown as { __held?: () => void };
      const post = ServiceWorker.prototype.postMessage;
      ServiceWorker.prototype.postMessage = function (this: ServiceWorker, ...args: unknown[]) {
        const go = () => Reflect.apply(post, this, args);
        if ((args[0] as { type?: string } | null)?.type === "IH_SWITCH") w.__held = go;
        else go();
      } as typeof post;
    });
    await installed(page);
    const was = await running(page);
    await deploy(page, "new");
    await page.reload();
    await page.waitForFunction(() => (window as unknown as { __held?: () => void }).__held, null, { timeout: 30_000 });
    await openPhoto(page);
    await page.evaluate(() => (window as unknown as { __held: () => void }).__held());
    await expect(page.getByText(ASK)).toBeVisible({ timeout: 30_000 });
    expect(await running(page)).toBe(was);
    await expect(page.locator("canvas.main-canvas")).toBeVisible();
  });

  test("something pressed while the page was still loading: asks", async ({ page }) => {
    await installed(page);
    const was = await running(page);
    await deploy(page, "new");
    // On the first frame with something on it, with a picture still to come: the
    // worker's own code is fetched only once everything has loaded.
    await page.route("**/slow.png", async (route) => {
      await new Promise((r) => setTimeout(r, 3000));
      await route.abort();
    });
    await page.addInitScript(() => {
      new Image().src = "/slow.png";
      const look = () => {
        if (document.querySelector("#root button")) window.dispatchEvent(new Event("pointerdown"));
        else requestAnimationFrame(look);
      };
      look();
    });
    await page.reload();
    await expect(page.getByText(ASK)).toBeVisible({ timeout: 30_000 });
    expect(await running(page)).toBe(was);
  });

  test("Yes, after a later build has replaced the one it asked about: switches to the later one", async ({ page }) => {
    await installed(page);
    await openPhoto(page);
    await page.evaluate(() => { (window as unknown as { __here: boolean }).__here = true; });
    await deploy(page, "new");
    await update(page);
    await expect(page.getByText(ASK)).toBeVisible({ timeout: 30_000 });
    // A third build, as far as the browser can tell: not the one that waits.
    await page.evaluate(async () => {
      (window as unknown as { __asked: unknown }).__asked = (await navigator.serviceWorker.getRegistration())!.waiting;
    });
    await deploy(page, "old");
    await update(page);
    await page.waitForFunction(async () => {
      const now = (await navigator.serviceWorker.getRegistration())!.waiting;
      return now !== null && now !== (window as unknown as { __asked: unknown }).__asked;
    }, null, { timeout: 30_000 });
    await page.getByRole("button", { name: "Yes" }).click();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __here?: boolean }).__here ?? false).catch(() => true), { timeout: 30_000 })
      .toBe(false);
    await expect.poll(() => waiting(page)).toBe(false);
  });

  test("the server has moved past the waiting build: no switch and no question", async ({ page }) => {
    await installed(page);
    const was = await running(page);
    await deploy(page, "new");
    await page.addInitScript(() => {
      const real = window.fetch;
      window.fetch = async (...args) => {
        const res = await real(...args);
        if (args[0] !== "/version.json") return res;
        return Response.json({ ...(await res.json()), buildHash: "a-later-build" });
      };
    });
    await page.reload();
    await expect.poll(() => waiting(page), { timeout: 30_000 }).toBe(true);
    await page.waitForTimeout(5000); // past the settling time, when it would act
    expect(await running(page)).toBe(was);
    expect(await waiting(page)).toBe(true);
    await expect(page.getByText(ASK)).toHaveCount(0);
  });

  test("cleaning up the old build's engine leaves the waiting build's in place", async ({ page }) => {
    await installed(page);
    // The two builds here have one and the same engine, so tell the old one that
    // it doesn't use the last of these files: only the new build needs that one.
    const { pack, ...rest } = (await (await page.request.get("/version.json")).json()) as { pack: string[] };
    await page.route("**/version.json", (route) => route.fulfill({ json: { ...rest, pack: pack.slice(0, -1) } }));
    // The clean-up has its list, and then a release comes out before it deletes.
    await page.addInitScript(() => {
      const w = window as unknown as { __go: () => void; __cleaning?: boolean };
      const go = new Promise<void>((resolve) => { w.__go = resolve; });
      const keys = Cache.prototype.keys;
      Cache.prototype.keys = async function (...args) {
        w.__cleaning = true;
        await go;
        return keys.apply(this, args);
      };
    });
    await page.reload();
    await page.waitForFunction(() => (window as unknown as { __cleaning?: boolean }).__cleaning);
    await page.evaluate(() => window.dispatchEvent(new Event("pointerdown"))); // so it asks
    await deploy(page, "new");
    await page.unroute("**/version.json");
    await update(page);
    await expect.poll(() => waiting(page), { timeout: 30_000 }).toBe(true);
    await page.waitForTimeout(3000); // time to fill the cache, were it allowed to
    await page.evaluate(() => (window as unknown as { __go: () => void }).__go());
    await expect(page.getByText(ASK)).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1000);
    const have = (await cached(page))[PACK].map((u) => new URL(u).pathname);
    expect(pack.filter((f) => !have.includes(f))).toEqual([]);
  });

  test("a build replaced by a later one just after the app opens: switches to the later one", async ({ page }) => {
    await installed(page);
    await deploy(page, "new");
    await page.reload();
    await page.evaluate(() => { (window as unknown as { __here: boolean }).__here = true; });
    await expect.poll(() => waiting(page), { intervals: [50] }).toBe(true);
    await deploy(page, "old"); // a third build, as far as the browser can tell
    await update(page);
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __here?: boolean }).__here ?? false).catch(() => true), { timeout: 30_000 })
      .toBe(false);
    await expect.poll(() => waiting(page)).toBe(false);
  });

  test("a new worker that takes longer than ten seconds to answer: still switches", async ({ page }) => {
    await installed(page);
    await deploy(page, "new");
    const next = await deployedScript(page);
    await page.addInitScript(() => {
      const post = ServiceWorker.prototype.postMessage;
      ServiceWorker.prototype.postMessage = function (this: ServiceWorker, message: { type: string }, transfer: Transferable[]) {
        window.setTimeout(() => post.call(this, message, transfer), message.type === "IH_SWITCH" ? 11_000 : 0);
      } as typeof post;
    });
    await page.reload();
    await expect.poll(() => running(page).catch(() => ""), { timeout: 30_000 }).toBe(next);
  });

  test("asked on a narrow window, answered on a wide one: the engine is there before the switch", async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 800 });
    await installed(page, { pack: false });
    await page.evaluate(() => {
      window.dispatchEvent(new Event("pointerdown")); // so it asks
      const post = ServiceWorker.prototype.postMessage;
      ServiceWorker.prototype.postMessage = function (this: ServiceWorker, message: { type: string }, transfer: Transferable[]) {
        void caches.open("ih-editor-pack").then((c) => c.keys()).then((keys) => {
          if (message.type === "IH_SWITCH") localStorage.setItem("pack-at-switch", String(keys.length));
          post.call(this, message, transfer);
        });
      } as typeof post;
    });
    await deploy(page, "new");
    await update(page);
    await expect(page.getByText(ASK)).toBeVisible({ timeout: 30_000 });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByRole("button", { name: "Yes" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("pack-at-switch")).catch(() => null), { timeout: 30_000 }).toBe("7");
  });

  test("the tab the worker came with, and a second one: no question when a photo opens", async ({ page, context }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(4000); // past the check at the start
    expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
    const second = await context.newPage();
    await second.goto("/");
    await deploy(page, "new");
    await update(page);
    await expect.poll(() => waiting(page), { timeout: 30_000 }).toBe(true);
    const checked = page.waitForRequest("**/version.json");
    await openPhoto(page);
    await checked;
    await page.waitForTimeout(3000);
    await expect(page.getByText(ASK)).toHaveCount(0);
  });

  test("two tabs: no switch and no question, and closing one lets the next open switch", async ({ page, context }) => {
    await installed(page);
    const other = await context.newPage();
    await other.goto("/");
    await appUp(other);
    await deploy(page, "new");
    const next = await deployedScript(page);
    await page.reload();
    await expect.poll(() => waiting(page), { timeout: 30_000 }).toBe(true);
    await page.waitForTimeout(4000); // past the settle, when it would have switched or asked
    expect(await waiting(page)).toBe(true);
    expect(await running(page)).not.toBe(next);
    expect(await running(other)).not.toBe(next);
    await expect(page.getByText(ASK)).toHaveCount(0);
    await other.close();
    await page.reload();
    await expect.poll(() => running(page).catch(() => ""), { timeout: 30_000 }).toBe(next);
  });
});

test.describe("the kill build", () => {
  test.beforeEach(({ context }) => switchOn(context));

  test("removes the worker and its caches, and the app opens from the server", async ({ page }) => {
    await installed(page);
    await deploy(page, "kill");
    const next = await deployedScript(page);
    await page.reload();
    await expect.poll(() => running(page).catch(() => ""), { timeout: 30_000 }).toBe(next);
    await expect.poll(() => registrations(page)).toBe(0);
    await expect.poll(() => cached(page)).toEqual({});
    // And it stays gone, with the switch still on.
    const response = await page.reload();
    await appUp(page);
    expect(response?.fromServiceWorker()).toBe(false);
    await page.waitForTimeout(3000);
    expect(await registrations(page)).toBe(0);
  });

  test("does not reload a page with a photo open; the next load is clean", async ({ page }) => {
    await installed(page);
    await openPhoto(page);
    await page.evaluate(() => { (window as unknown as { __here: boolean }).__here = true; });
    await deploy(page, "kill");
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
    await expect.poll(() => registrations(page), { timeout: 30_000 }).toBe(0);
    await page.waitForTimeout(2500); // past the second it waits for an answer
    expect(await page.evaluate(() => (window as unknown as { __here?: boolean }).__here)).toBe(true);
    const response = await page.reload();
    expect(response?.fromServiceWorker()).toBe(false);
    await expect.poll(() => cached(page)).toEqual({});
  });
});

test.describe("the kill build, and a page too busy to answer", () => {
  test.beforeEach(({ context }) => switchOn(context));

  test("does not reload it", async ({ page }) => {
    await page.addInitScript(() =>
      navigator.serviceWorker.addEventListener("message", (e) => {
        if ((e.data as { type?: string })?.type === "IH_MAY_RELOAD") e.stopImmediatePropagation();
      }),
    );
    await installed(page);
    await page.evaluate(() => { (window as unknown as { __here: boolean }).__here = true; });
    await deploy(page, "kill");
    await update(page);
    await expect.poll(() => registrations(page), { timeout: 30_000 }).toBe(0);
    await page.waitForTimeout(6500); // past the five seconds it waits
    expect(await page.evaluate(() => (window as unknown as { __here?: boolean }).__here)).toBe(true);
  });
});

test.describe("build-skew guard (new build simulated via version.json)", () => {
  // Registration is blocked here so page.route() is reliable (see header note).
  // The guard under test is page JS, not the worker: an old bundle finding that
  // the server has moved on, with no new worker coming.
  test.use({ serviceWorkers: "block" });
  test.beforeEach(({ context }) => switchOn(context));

  test("hash mismatch raises the update prompt and exactly one console.error", async ({ page }) => {
    const skewErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && msg.text().includes("build skew")) skewErrors.push(msg.text());
    });
    await page.route("**/version.json", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ buildHash: "simulated-new-build", pack: [], lazy: [] }),
      }),
    );
    await page.goto("/");
    await expect(page.getByText(ASK)).toBeVisible({ timeout: 20_000 });
    expect(skewErrors).toHaveLength(1);
    await expect(page.getByRole("button", { name: "Yes" })).toBeVisible();
  });

  test("matching version.json stays silent — no false update banner", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(4500); // past the 2.5s boot check, with margin
    await expect(page.getByText(ASK)).toHaveCount(0);
  });
});
