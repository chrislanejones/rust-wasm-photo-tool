// The per-context e2e backend guard (e2e/guard/context.ts), run on a fake
// BrowserContext: what it blocks, what it records, and that its end-of-test
// check throws only when something forbidden was seen. And the one spec that
// opens a second context itself (the op log v19 rollback drill) guards it.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { BrowserContext } from "@playwright/test";
import { describe, expect, it, vi } from "vitest";
import { guardContext } from "../../../e2e/guard/context";

type Listener = (arg: unknown) => void;

function fakePage() {
  const on: Record<string, Listener[]> = {};
  return {
    on: (ev: string, fn: Listener) => void (on[ev] ??= []).push(fn),
    openWebsocket: (url: string) => on.websocket?.forEach((fn) => fn({ url: () => url })),
  };
}

function fakeContext(existing = [fakePage()]) {
  const on: Record<string, Listener[]> = {};
  let route: { match: (u: URL) => boolean; handler: (r: { abort: (why: string) => unknown }) => unknown } | null = null;
  const ctx = {
    route: vi.fn(async (match: (u: URL) => boolean, handler: (r: { abort: (why: string) => unknown }) => unknown) => {
      route = { match, handler };
    }),
    on: (ev: string, fn: Listener) => void (on[ev] ??= []).push(fn),
    off: (ev: string, fn: Listener) => void (on[ev] = (on[ev] ?? []).filter((f) => f !== fn)),
    pages: () => existing,
  };
  return {
    context: ctx as unknown as BrowserContext,
    /** What the browser does for one request: the route runs, then `request` fires. */
    request(url: string, method = "GET") {
      let aborted: string | null = null;
      if (route?.match(new URL(url))) route.handler({ abort: (why: string) => (aborted = why) });
      on.request?.forEach((fn) => fn({ method: () => method, url: () => url }));
      return aborted;
    },
    openPage() {
      const p = fakePage();
      on.page?.forEach((fn) => fn(p));
      return p;
    },
    existing,
  };
}

describe("guardContext", () => {
  it("passes a context that only talks to allowed hosts", async () => {
    const f = fakeContext();
    const check = await guardContext(f.context);
    expect(f.request("http://localhost:4933/assets/index.js")).toBeNull();
    expect(f.request("https://smoke-placeholder-123.convex.cloud/api/1.42.0/sync")).toBeNull();
    expect(() => check()).not.toThrow();
  });

  it("aborts and reports a real Convex host and the upload path", async () => {
    const f = fakeContext();
    const check = await guardContext(f.context);
    expect(f.request("https://brave-ant-608.convex.cloud/api/query", "POST")).toBe("blockedbyclient");
    expect(f.request("http://localhost:4933/api/storage/upload?token=x", "POST")).toBe("blockedbyclient");
    expect(() => check()).toThrow(/reached for a real backend \(2\)[\s\S]*POST https:\/\/brave-ant-608/);
  });

  it("records websockets on pages open before and after it starts", async () => {
    const f = fakeContext();
    const check = await guardContext(f.context);
    f.existing[0]!.openWebsocket("wss://brave-ant-608.convex.cloud/api/1.42.0/sync");
    f.openPage().openWebsocket("wss://other-deploy-9.convex.cloud/api/sync");
    expect(() => check()).toThrow(/\(2\)[\s\S]*WEBSOCKET wss:\/\/brave-ant-608[\s\S]*WEBSOCKET wss:\/\/other-deploy-9/);
  });

  it("stops listening once checked", async () => {
    const f = fakeContext();
    const check = await guardContext(f.context);
    check();
    f.request("https://brave-ant-608.convex.cloud/api/query");
    expect(() => check()).not.toThrow();
  });
});

describe("the op log v19 rollback drill", () => {
  it("guards every context it opens itself", () => {
    const spec = readFileSync(resolve(__dirname, "../../../e2e/archive/rollback-drill-v19.spec.ts"), "utf8");
    const opened = spec.match(/browser\.newContext\(/g)?.length ?? 0;
    expect(opened).toBeGreaterThan(0);
    expect(spec.match(/guardContext\(/g)?.length ?? 0, "a browser.newContext() without guardContext()").toBe(opened);
  });
});
