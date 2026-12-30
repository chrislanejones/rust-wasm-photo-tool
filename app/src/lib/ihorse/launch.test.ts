// Files the operating system hands the installed app (Night 4, ADR-117 §6):
// they open in order through the funnel, and a project that became a photo
// keeps its handle so the first Ctrl+S writes back into it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { listenForLaunchedFiles } from "./launch";
import { forgetAllProjectHandles, projectHandleFor, type ProjectFileHandle } from "./saveTarget";

afterEach(() => forgetAllProjectHandles());

const handle = (name: string, over: Partial<ProjectFileHandle> = {}): ProjectFileHandle => ({
  kind: "file",
  name,
  getFile: async () => new File(["x"], name),
  createWritable: async () => ({ write: async () => {}, close: async () => {} }),
  ...over,
});

/** A launch queue that delivers `files` to the consumer, as Chrome does once
 *  the page sets one. */
function launchWith(files: ProjectFileHandle[]) {
  const setConsumer = vi.fn((consumer: (p: { files: ProjectFileHandle[] }) => void) => consumer({ files }));
  return { win: { launchQueue: { setConsumer } } as unknown as Window, setConsumer };
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe("listenForLaunchedFiles", () => {
  it("does nothing where there is no launch queue", () => {
    expect(listenForLaunchedFiles(vi.fn(), {} as Window)).toBe(false);
  });

  it("opens each file in order, and remembers the handle of a project that became a photo", async () => {
    const a = handle("a.ihorse");
    const b = handle("b.ihorse");
    const opened: string[] = [];
    const { win } = launchWith([a, b]);
    expect(
      listenForLaunchedFiles(async (f) => {
        opened.push(f.name);
        await settle();
        return `photo:${f.name}`;
      }, win),
    ).toBe(true);
    await vi.waitFor(() => expect(projectHandleFor("photo:b.ihorse")).toBe(b));
    expect(opened).toEqual(["a.ihorse", "b.ihorse"]);
    expect(projectHandleFor("photo:a.ihorse")).toBe(a);
  });

  it("keeps no handle for a project the gallery refused, or for a file that isn't a project", async () => {
    const { win } = launchWith([handle("full.ihorse"), handle("photo.png")]);
    listenForLaunchedFiles(async (f) => (f.name === "photo.png" ? "photo:png" : undefined), win);
    await settle();
    expect(projectHandleFor("photo:png")).toBeUndefined();
  });

  it("skips a file that can't be read any more, and opens the rest", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const gone = handle("gone.ihorse", { getFile: async () => { throw new DOMException("", "NotFoundError"); } });
    const open = vi.fn(async () => "photo:ok");
    listenForLaunchedFiles(open, launchWith([gone, handle("ok.ihorse")]).win);
    await settle();
    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0][0].name).toBe("ok.ihorse");
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});
