// The per-context half of the e2e backend guard: block and record every
// forbidden request and websocket ONE browser context makes. The auto fixture
// in ./test.ts runs it on the test's own context; a spec that opens a second
// context with `browser.newContext()` (which the fixture never sees) runs it
// on that one too. Rules: ./backend.ts.
import type { BrowserContext, Page } from "@playwright/test";
import { forbiddenRequestReason } from "./backend";

/**
 * Guard `context`: abort every forbidden request before it reaches the
 * network, and record each forbidden request and websocket URL. Returns the
 * check for the end of the test, which stops watching and throws if anything
 * was recorded.
 */
export async function guardContext(context: BrowserContext): Promise<() => void> {
  const hits: string[] = [];
  const record = (kind: string, url: string) => {
    const reason = forbiddenRequestReason(url);
    if (reason) hits.push(`${kind} ${url} — ${reason}`);
  };
  // Block as well as record, so a forbidden request never reaches the
  // network even in a spec that does not route traffic itself. A spec's
  // own page.route runs first; this catches what it lets through.
  await context.route(
    (url) => forbiddenRequestReason(url.href) !== null,
    (route) => route.abort("blockedbyclient"),
  );
  // `request` fires for every request, including ones a route then aborts.
  const onRequest = (req: { method(): string; url(): string }) => record(req.method(), req.url());
  const watchPage = (page: Page) => page.on("websocket", (ws) => record("WEBSOCKET", ws.url()));
  context.on("request", onRequest);
  context.pages().forEach(watchPage);
  context.on("page", watchPage);

  return () => {
    context.off("request", onRequest);
    context.off("page", watchPage);
    if (hits.length > 0) {
      throw new Error(
        `[e2e backend guard] this test reached for a real backend (${hits.length}):\n  ` +
          hits.join("\n  ") +
          `\ne2e runs must never touch a real Convex deployment or upload anything.`,
      );
    }
  };
}
