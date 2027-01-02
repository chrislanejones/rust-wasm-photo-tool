# Taking the service worker back

For Chris. The worker is a Beta switch, off by default ([ADR-130](../adr/130-the-service-worker-ships-behind-a-switch-and-a-new-build-takes-over-when-nothing-is-open.md)).
Use this when a release is bad and some browsers have the worker.

**A Vercel rollback to a release from before the worker does not reach those browsers.** That release has no
`/sw.js`, so the site answers the address with `index.html`. The browser refuses it as a worker and keeps opening
the build it already has. Everyone without the switch is fine after an ordinary rollback.

Going back to a release that **has** the worker is an ordinary update, and works.

## For one person

Settings › Beta › **Open without a connection** › Off, then reload twice. The first reload removes the worker; the
second loads from the site. If Settings won't open: open `https://edit.imagehorse.app/?beta=none`. That turns
every Beta off and removes the worker; reload once more to load from the site. Type it whole: added after a `#/…` address it does nothing.

## For everyone: a kill build

1. On the release that is live, or on the older one you want, set `VITE_ENABLE_SW=kill` for the Production build of
   the `image-horse` project in Vercel, and redeploy **without the build cache**.
   An older release must be new enough to know `kill` (v7.44 or later); its kill worker reloads a page even with a
   photo open.
2. Check it: `curl -s https://edit.imagehorse.app/sw.js | head -1` says
   `// Image Horse: removes the service worker`. A kill build of a release from before ADR-130 says
   `// Image Horse self-destructing service worker` instead.
3. Leave it for **at least one whole release**, longer if in doubt. It reaches a browser only when that browser opens
   Image Horse, and nobody has measured how long the last one takes (ADR-049, gate 2).
4. Then remove the variable. Only now may a release from before the worker go live. **Anyone who did not open Image Horse
   while the kill build was up still has the worker**, and stays on the build it kept. They need the steps under
   "For one person".

What a kill build does to someone who has the worker:

| They have | What happens |
| --- | --- |
| The app opening, or open with no photo | The worker and its copy go, and the page reloads from the site |
| A photo open | The worker goes and the page is left alone. The copy goes the next time it loads |
| No worker | Nothing |

Photos and edits are not in the copy. They are in IndexedDB, which none of this touches.

## Proving it

```bash
pnpm run test:e2e:sw
```

builds a release, the next one and a kill build, and runs all of the above. For a new worker release, also run the
drill against a real older build: `e2e/archive/rollback-drill-sw.config.ts` says how.
