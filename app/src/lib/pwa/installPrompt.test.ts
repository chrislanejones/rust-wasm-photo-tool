// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

// When the one install note may come (ADR-123, question 2 (a)). The browser
// half (the note itself, the Settings row, a phone) is e2e/install.spec.ts.

/** A page load: the module starts over, storage stays. */
async function load() {
  vi.resetModules();
  const m = await import("./installPrompt");
  m.holdInstallPrompt();
  return m;
}
/** A new visit: a new tab, so session storage starts empty. */
const visit = () => { sessionStorage.clear(); return load(); };

const offer = () => {
  const e = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(async () => ({ outcome: "accepted" as const })),
  });
  window.dispatchEvent(e);
  return e;
};

describe("the install note", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

  it("waits for a second visit, a saved edit and the browser, all three", async () => {
    let m = await visit();
    offer();
    m.noteEditSaved();
    expect(m.mayOfferInstall(), "first visit").toBe(false);
    m = await load();
    offer();
    expect(m.mayOfferInstall(), "a reload is the same visit").toBe(false);
    m = await visit();
    expect(m.mayOfferInstall(), "the browser has not offered").toBe(false);
    offer();
    expect(m.mayOfferInstall()).toBe(true);
  });

  it("does not come before anything was saved", async () => {
    await visit();
    const m = await visit();
    offer();
    expect(m.mayOfferInstall()).toBe(false);
    m.noteEditSaved();
    expect(m.mayOfferInstall()).toBe(true);
  });

  it("comes once, whatever the answer", async () => {
    await visit();
    let m = await visit();
    offer();
    m.noteEditSaved();
    m.noteOffered();
    m = await visit();
    offer();
    expect(m.mayOfferInstall()).toBe(false);
    expect(m.canInstall(), "Settings still can").toBe(true);
  });

  it("holds the browser's banner back, and opens its dialog once", async () => {
    const m = await visit();
    const e = offer();
    expect(e.defaultPrevented).toBe(true);
    m.install();
    m.install();
    expect(e.prompt).toHaveBeenCalledTimes(1);
    expect(m.canInstall()).toBe(false);
  });

  it("a tab this one opened is a visit of its own, and its reload is not another", async () => {
    await visit();
    // window.open copies the opener's session storage into the new tab.
    const nav = vi.spyOn(performance, "getEntriesByType");
    const as = (type: string) => nav.mockReturnValue([{ type } as unknown as PerformanceEntry]);
    vi.stubGlobal("opener", {});
    as("reload");
    await load();
    expect(localStorage.getItem("ih_install_visits"), "a reload").toBe("1");
    as("navigate");
    await load();
    expect(localStorage.getItem("ih_install_visits"), "the new tab").toBe("2");
    localStorage.setItem("ih_install_visits", "1");
    history.pushState(null, "", "#two"); // that tab has been somewhere else since
    await load();
    expect(localStorage.getItem("ih_install_visits"), "a later page in it").toBe("1");
    vi.unstubAllGlobals();
    nav.mockRestore();
  });

  it("says whether the one offer could be marked as spent", async () => {
    const m = await visit();
    expect(m.noteOffered()).toBe(true);
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("QuotaExceededError"); });
    expect(m.noteOffered()).toBe(false);
    full.mockRestore();
  });

  it("an installed app is not offered again", async () => {
    const m = await visit();
    offer();
    window.dispatchEvent(new Event("appinstalled"));
    expect(m.canInstall()).toBe(false);
    expect(localStorage.getItem("ih_install_offered")).toBe("1");
  });
});
