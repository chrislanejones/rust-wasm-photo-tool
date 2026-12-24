// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// What takes the install note down again once it is up, and what keeps it from
// coming at all. When it may come is lib/pwa/installPrompt.test.ts.
const { toast } = vi.hoisted(() => ({ toast: Object.assign(vi.fn(), { dismiss: vi.fn() }) }));
vi.mock("@/components/ui/sonner", () => ({ toast }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
const browserOffers = () =>
  window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: async () => ({ outcome: "accepted" as const }),
  }));

/** A second visit with a saved edit and a photo open, then the browser's offer. */
async function mount() {
  vi.resetModules();
  const { holdInstallPrompt } = await import("@/lib/pwa/installPrompt");
  const { InstallHost } = await import("./InstallHost");
  const { useGalleryStore: store } = await import("@/stores/useGalleryStore");
  holdInstallPrompt();
  store.setState({ activePhotoId: "p1", documentPhotoId: "p1" });
  root = createRoot(document.createElement("div"));
  act(() => root.render(<InstallHost />));
  browserOffers();
  return store;
}

describe("the install note on screen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    toast.mockClear();
    toast.dismiss.mockClear();
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("ih_install_visits", "2");
    localStorage.setItem("ih_install_edit_saved", "1");
    window.innerWidth = 1280;
  });
  afterEach(() => {
    act(() => root.unmount());
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  it("stays while nothing is in the way", async () => {
    await mount();
    expect(toast).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(10_000);
    expect(toast.dismiss).not.toHaveBeenCalled();
  });

  it("goes when the app is installed another way", async () => {
    await mount();
    window.dispatchEvent(new Event("appinstalled"));
    expect(toast.dismiss).toHaveBeenCalledWith("install-offer");
  });

  it("goes when the window narrows to a phone's width, and is spent", async () => {
    await mount();
    window.innerWidth = 500;
    vi.advanceTimersByTime(1000);
    expect(toast.dismiss).toHaveBeenCalledWith("install-offer");
    window.innerWidth = 1280;
    vi.advanceTimersByTime(5000);
    expect(toast, "not offered twice").toHaveBeenCalledTimes(1);
  });

  it("goes when a dialog opens", async () => {
    await mount();
    document.body.innerHTML = '<div aria-modal="true"></div>';
    vi.advanceTimersByTime(1000);
    expect(toast.dismiss).toHaveBeenCalledWith("install-offer");
  });

  it("goes when the last photo is removed", async () => {
    const store = await mount();
    store.setState({ activePhotoId: null }); // documentPhotoId keeps the old id
    vi.advanceTimersByTime(1000);
    expect(toast.dismiss).toHaveBeenCalledWith("install-offer");
  });

  it("goes with its host", async () => {
    await mount();
    act(() => root.render(null));
    expect(toast.dismiss).toHaveBeenCalledWith("install-offer");
  });

  it("does not come if the browser can't remember that it did", async () => {
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("QuotaExceededError"); });
    await mount();
    expect(toast).not.toHaveBeenCalled();
    full.mockRestore();
  });
});
