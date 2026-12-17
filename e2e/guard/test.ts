// Every e2e spec imports `test` and `expect` from HERE, not from
// @playwright/test (global-setup.ts fails the run otherwise). The auto fixture
// below watches every request and websocket the browser context opens; a
// request to a real Convex deployment or to the Convex upload path is ABORTED
// and fails the test with the URL and the reason. Rules: ./backend.ts; the
// per-context guard (also for a context a spec opens itself): ./context.ts.
import { test as base, expect } from "@playwright/test";
import { guardContext } from "./context";

export const test = base.extend<{ backendGuard: void; cpuThrottle: void }>({
  // E2E_CPU_THROTTLE=4 runs every test with the CPU slowed 4× (CDP), which is
  // how a timing spec proves it waits on STATE rather than on a clock: a fixed
  // wait that is long enough on a laptop is short at 4×. Unset = no throttle,
  // so the normal suite and CI are unchanged. A spec that sets its own rate
  // (gallery-loading-state at 30×) overrides it for that test.
  cpuThrottle: [
    async ({ page }, use) => {
      const rate = Number(process.env.E2E_CPU_THROTTLE ?? 1);
      if (rate > 1) {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate });
      }
      await use();
    },
    { auto: true },
  ],
  backendGuard: [
    async ({ context }, use) => {
      const check = await guardContext(context);
      await use();
      check();
    },
    { auto: true },
  ],
});

export { expect };
