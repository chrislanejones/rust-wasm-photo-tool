// @vitest-environment jsdom
//
// Export › Responsive set with a fake encoder: who is offered it, the count,
// that an incomplete set never downloads by itself, that a retry or another
// tick makes only what is missing, and that new inputs start over. The real
// files are e2e/responsive-set.spec.ts's.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";

const env = vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
  return {
    avif: true,
    made: [] as string[],
    /** Cells whose next encode throws, or answers as PNG. */
    throws: new Set<string>(),
    asPng: new Set<string>(),
    gate: null as Promise<void> | null,
    zipGate: null as Promise<void> | null,
    zips: 0,
    saved: [] as { name: string; blob: Blob }[],
  };
});
afterAll(() => vi.unstubAllEnvs());
vi.mock("@/lib/encodeSupport", () => ({ canEncode: async (m: string) => m !== "image/avif" || env.avif }));
vi.mock("@/lib/saveBlob", () => ({ saveBlob: (blob: Blob, name: string) => env.saved.push({ blob, name }) }));
vi.mock("@/lib/applyRecipe", () => ({
  applyRecipe: async (_px: Uint8Array, w: number, h: number, r: { size: { size: number }; format: string; quality: number }) => {
    const id = `${r.size.size}.${r.format}`;
    env.made.push(`${id}@${r.quality}`);
    await env.gate;
    if (env.throws.delete(id)) throw new Error("encoder");
    const type = env.asPng.has(id) ? "image/png" : `image/${r.format}`;
    return { blob: new Blob([new Uint8Array(1000)], { type }), width: r.size.size, height: Math.round((h * r.size.size) / w) };
  },
}));
vi.mock("@/lib/responsiveSet", async (original) => {
  const real = await original<typeof import("@/lib/responsiveSet")>();
  return {
    ...real,
    zipSet: async (...a: Parameters<typeof real.zipSet>) => {
      env.zips++;
      await env.zipGate;
      return real.zipSet(...a);
    },
  };
});
import { TooltipProvider } from "@/components/ui/tooltip";
import { useZipRecipeStore } from "@/stores/useZipRecipeStore";
import { DownloadDialog } from "./DownloadDialog";
import type { ExportSizeLimitWiring } from "./ExportSizeLimit";

beforeEach(() => {
  Object.assign(env, { avif: true, made: [], gate: null, zipGate: null, zips: 0, saved: [] });
  env.throws.clear();
  env.asPng.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  useZipRecipeStore.setState({ recipeId: null });
});

const wiring = (over: Partial<ExportSizeLimitWiring> = {}, [width, height] = [2048, 1536]): ExportSizeLimitWiring => ({
  format: "webp",
  maxQuality: 70,
  docKey: "doc-1",
  prepare: async () => null,
  prepareSet: vi.fn(async () => ({ width, height, rgba: new Uint8Array(4), finalize: async (b: Blob) => b })),
  onResize: vi.fn(),
  download: vi.fn(),
  ...over,
});

function dialogFor(sizeLimit: ExportSizeLimitWiring, over: { name?: string; format?: "webp" | "ora" } = {}) {
  return (
    <DownloadDialog
      open
      onOpenChange={() => {}}
      photoCount={2}
      formats={[
        { value: "webp", label: "WebP", hint: "Small" },
        { value: "ora", label: "ORA", hint: "Krita" },
      ]}
      pluginFormats={[]}
      format={over.format ?? "webp"}
      onFormatChange={() => {}}
      fileName={{ value: over.name ?? "naji-revised", defaultStem: "naji-revised", onChange: () => {} }}
      ext=".webp"
      downloadLabel="Download WebP"
      onDownload={() => {}}
      shareAction={null}
      onCopy={() => {}}
      onDownloadZip={() => {}}
      zipFormat="webp"
      zipLabel="WebP"
      svg={{ selected: false, all: 0 }}
      sizeLimit={sizeLimit}
    />
  );
}

async function openSet(w = wiring(), over: { name?: string } = {}) {
  const r = render(dialogFor(w, over), { wrapper: TooltipProvider });
  fireEvent.click(screen.getByRole("button", { name: "Responsive set…" }));
  await screen.findByTestId("responsive-set-source");
  return { ...r, set: within(screen.getByTestId("responsive-set")) };
}
const status = () => screen.getByTestId("responsive-set-status").textContent;
type Set_ = ReturnType<typeof within>;
const box = (set: Set_, name: string) => set.getByRole("checkbox", { name });
const primary = (set: Set_) => set.getByRole("button", { name: /^(Download ZIP|Try again|Make the other)/ });

async function entries(i = 0): Promise<string[]> {
  const { default: JSZip } = await import("jszip");
  return Object.keys((await JSZip.loadAsync(env.saved[i]!.blob)).files);
}

it("ten files from one capture at the quality in use; the finished set downloads and says what it weighs", async () => {
  const w = wiring();
  const { set } = await openSet(w);
  expect(status()).toBe("10 images to make.");
  fireEvent.click(primary(set));
  await waitFor(() => expect(env.saved).toHaveLength(1));
  expect(w.prepareSet).toHaveBeenCalledTimes(1);
  expect(env.made).toHaveLength(10);
  expect(env.made.every((m) => m.endsWith("@70"))).toBe(true);
  expect(env.saved[0]!.name).toBe("naji-responsive.zip");
  expect(await entries()).toEqual([
    "naji-480.webp", "naji-480.avif", "naji-768.webp", "naji-768.avif", "naji-1200.webp",
    "naji-1200.avif", "naji-1200.jpg", "naji-1920.webp", "naji-1920.avif", "naji-1920.jpg",
  ]);
  await waitFor(() => expect(status()).toBe("10 images · 10 KB in total."));

  // Adding the example makes no image again, and counts apart.
  fireEvent.click(set.getByRole("switch", { name: "Include HTML example" }));
  expect(status()).toBe("10 images · 10 KB in total. Plus 1 HTML file.");
  fireEvent.click(primary(set));
  await waitFor(() => expect(env.saved).toHaveLength(2));
  expect(env.made).toHaveLength(10);
  expect(await entries(1)).toHaveLength(11);
});

it("a failed file is named and nothing downloads until asked; Try again makes only that one", async () => {
  env.throws.add("768.webp");
  const { set } = await openSet();
  fireEvent.click(primary(set));
  await waitFor(() => expect(status()).toBe("Couldn't make naji-768.webp. 9 of 10 images are ready."));
  expect(env.saved).toHaveLength(0);
  fireEvent.click(set.getByRole("button", { name: "Download finished (9)" }));
  await waitFor(() => expect(env.saved).toHaveLength(1));
  expect(await entries()).not.toContain("naji-768.webp");
  env.made.length = 0;
  fireEvent.click(set.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(env.saved).toHaveLength(2));
  expect(env.made).toEqual(["768.webp@70"]);
  expect(await entries(1)).toHaveLength(10);
});

it("PNG bytes are never passed off as AVIF", async () => {
  for (const w of [480, 768, 1200, 1920]) env.asPng.add(`${w}.avif`);
  const { set } = await openSet();
  fireEvent.click(primary(set));
  await waitFor(() => expect(status()).toContain("6 of 10 images are ready."));
  expect(status()).toContain("This browser can't write AVIF.");
  expect(env.saved).toHaveLength(0);
});

it("Stop finishes the file in hand, downloads nothing, and keeps what was made", async () => {
  let open = () => {};
  env.gate = new Promise<void>((r) => (open = r));
  const { set } = await openSet();
  fireEvent.click(primary(set));
  await waitFor(() => expect(status()).toBe("Making 1 of 10: naji-480.webp"));
  fireEvent.click(set.getByRole("button", { name: "Stop" }));
  expect(status()).toBe("Stopping after naji-480.webp…");
  await act(async () => open());
  await waitFor(() => expect(status()).toBe("1 of 10 images are ready."));
  expect(env.made).toHaveLength(1);
  expect(env.saved).toHaveLength(0);
  fireEvent.click(set.getByRole("button", { name: "Make the other 9" }));
  await waitFor(() => expect(env.saved).toHaveLength(1));
  expect(env.made).toHaveLength(10);
});

it("Stop while the ZIP is being made downloads nothing, and the button still does", async () => {
  let open = () => {};
  env.zipGate = new Promise<void>((r) => (open = r));
  const { set } = await openSet();
  fireEvent.click(primary(set));
  await waitFor(() => expect(env.zips).toBe(1));
  fireEvent.click(set.getByRole("button", { name: "Stop" }));
  await act(async () => open());
  await waitFor(() => expect(status()).toBe("10 images · 10 KB in total."));
  expect(env.saved).toHaveLength(0);
  fireEvent.click(primary(set));
  await waitFor(() => expect(env.saved).toHaveLength(1));
  expect(env.made).toHaveLength(10);
});

it("closing midway stops the work and downloads nothing", async () => {
  let open = () => {};
  env.gate = new Promise<void>((r) => (open = r));
  const { set, unmount } = await openSet();
  fireEvent.click(primary(set));
  await waitFor(() => expect(env.made).toHaveLength(1));
  unmount();
  await act(async () => open());
  await new Promise((r) => setTimeout(r, 50));
  expect(env.made).toHaveLength(1);
  expect(env.saved).toHaveLength(0);
});

it("no ticks, no set; a size too wide can't be ticked and says why", async () => {
  const { set } = await openSet(wiring({}, [900, 600]));
  expect(status()).toBe("4 images to make.");
  expect(set.getAllByText("Wider than the image")).toHaveLength(2);
  expect((box(set, "1200 px WebP") as HTMLButtonElement).disabled).toBe(true);
  for (const b of set.getAllByRole("checkbox", { checked: true })) fireEvent.click(b);
  expect(status()).toBe("Tick at least one size.");
  expect((primary(set) as HTMLButtonElement).disabled).toBe(true);
});

it("without an AVIF encoder its column is off, and said so", async () => {
  env.avif = false;
  const { set } = await openSet();
  expect(status()).toBe("6 images to make.");
  expect((box(set, "480 px AVIF") as HTMLButtonElement).disabled).toBe(true);
  expect(set.getByText("This browser can't write AVIF, so those files are left out.")).toBeTruthy();
});

it("a typed name is used, cleaned; an edit underneath starts over", async () => {
  const w = wiring();
  const { set, rerender } = await openSet(w, { name: 'My "best" shot.png' });
  fireEvent.click(primary(set));
  await waitFor(() => expect(env.saved).toHaveLength(1));
  expect((await entries())[0]).toBe("My best shot-480.webp");
  const edited = wiring({ docKey: "doc-2" });
  rerender(dialogFor(edited, { name: "x" }));
  await waitFor(() => expect(status()).toBe("10 images to make."));
  expect(edited.prepareSet).toHaveBeenCalledTimes(1);
});

it("only Selected image in a picture format offers it, recipe or not", async () => {
  useZipRecipeStore.setState({ recipeId: "builtin:article" });
  const r = render(dialogFor(wiring()), { wrapper: TooltipProvider });
  expect(screen.queryByRole("button", { name: "Responsive set…" })).not.toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "All images (2)" }));
  expect(screen.queryByRole("button", { name: "Responsive set…" })).toBeNull();
  r.unmount();
  render(dialogFor(wiring(), { format: "ora" }), { wrapper: TooltipProvider });
  // Every open starts on a picture format; ORA shows only once it is picked.
  expect(screen.queryByRole("button", { name: "Responsive set…" })).toBeNull();
});
