// Files the operating system hands the installed app (Night 4, ADR-117 §6):
// they open in order through the funnel, and each project goes in with its
// file attached, so the photo it becomes saves back into it (open.ts keeps it).
import { describe, expect, it, vi } from "vitest";
import { takeFileHandle } from "./fileHandles";
import { listenForLaunchedFiles } from "./launch";
import type { ProjectFileHandle } from "./saveTarget";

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

  it("opens each file in order, each project with its file attached", async () => {
    const a = handle("a.ihorse");
    const b = handle("b.ihorse");
    const opened: File[] = [];
    const { win } = launchWith([a, b]);
    expect(
      listenForLaunchedFiles(async (f) => {
        opened.push(f);
        await settle();
      }, win),
    ).toBe(true);
    await vi.waitFor(() => expect(opened).toHaveLength(2));
    expect(opened.map((f) => f.name)).toEqual(["a.ihorse", "b.ihorse"]);
    expect(await takeFileHandle(opened[0])).toBe(a);
    expect(await takeFileHandle(opened[1])).toBe(b);
  });

  it("attaches nothing to a file that isn't a project: saving a project over it would change what it is", async () => {
    const opened: File[] = [];
    listenForLaunchedFiles(async (f) => void opened.push(f), launchWith([handle("photo.png")]).win);
    await vi.waitFor(() => expect(opened).toHaveLength(1));
    expect(await takeFileHandle(opened[0])).toBeNull();
  });

  it("skips a file that can't be read any more, and opens the rest", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const gone = handle("gone.ihorse", { getFile: async () => { throw new DOMException("", "NotFoundError"); } });
    const open = vi.fn(async () => undefined);
    listenForLaunchedFiles(open, launchWith([gone, handle("ok.ihorse")]).win);
    await settle();
    expect(open).toHaveBeenCalledTimes(1);
    expect((open.mock.calls[0] as unknown as [File])[0].name).toBe("ok.ihorse");
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});
