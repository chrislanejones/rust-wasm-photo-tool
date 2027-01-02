# ADR-130: The service worker ships behind a switch, and a new build takes over when nothing is open

- **Status:** **Accepted** 2027-01-02 (ADR checklist, d02-sw, recommended). The card had not been saved when this was built; Chris's plan for the day said to build the recommended pick. Built, off.
- **Date:** 2027-01-02
- **Deciders:** Chris
- **Relates to:** ADR-123 (questions 3 and 4, and §3's two caches, which this builds), ADR-019 (precache-only, build-time switch: **the switch part is replaced here**), ADR-049 (its three gates), ADR-064 (Betas), ADR-118 (a release its predecessor can still open)

## Context

On 12-28 Chris picked ADR-123's question 3 (b): an installed app asks before it
updates, as today, and also switches over by itself when it opens with no photo
and no other tab. That needs a service worker.

**There was one already.** ADR-019's has been in the code since v7.44 and never
on: a build-time variable (`VITE_ENABLE_SW=1`) kept it out of every release. It
could not be tried by one person, only turned on for everyone. Reading it for
this ADR found four faults that nobody could have met while it was off:

| Fault | What it would have done |
| --- | --- |
| The old-build check offered Yes = a plain reload | The worker answers that reload with the same old build, so the question comes back after every release |
| The kill worker reloaded every page | A photo being edited would be reloaded |
| A kill build registered its worker in every browser | Including the ones that never had it |
| The engine and the AVIF encoders were in the precache | 8 MB more on a phone that never loads them (ADR-123 measured this) |

## Decision

**Every build carries the worker. Only a browser whose owner turned the switch on
registers it. A new build takes over by itself only when there is nothing to
interrupt.**

### The switch

`serviceWorker`: Settings › Beta › **Open without a connection**, key
`ih_service_worker`, id `service-worker`. **Off.** Like every Beta, it is per
device and takes effect on the next load.

| | |
| --- | --- |
| **Off, never on** | Nothing is registered, requested or cached. The code that would is a separate file that is not downloaded |
| **Turned off after being on** | The next load removes the worker and its caches |

### What it caches

| Cache | What | Who |
| --- | --- | --- |
| **Shell** (Workbox precache) | HTML, JavaScript, CSS, icons, UI fonts: 53 files, 7.5 MB, 1.9 MB compressed | Everyone with the switch on |
| **Editor pack** (`ih-editor-pack`) | The engine and its text fonts: 7 files, 1.3 MB, 0.6 MB compressed | Only where the engine is wanted, so **never below 600 px** |
| The same pack | The AVIF encoders | After the first AVIF export |

Each build's files carry a hash in their name or are listed with one, so two
builds never share a file by mistake. `version.json` names the build and its
pack, and is always read from the network.

**Never cached:** a photo, an answer from Convex or Clerk, a share link, a sample
file, or any address on another site. Nothing but the files above has a route in
the worker; everything else goes past it. libheif (2 MB, ADR-087) stays out too,
so HEIC needs a connection in a browser that
can't read it itself (all but Safari).

### When a new build takes over

A new worker always waits. The page then does the first of these that fits:

| Situation | What happens |
| --- | --- |
| The new build's engine isn't on this device yet | Nothing. Tried again on the next open and every hour |
| The app has just opened, no photo, **nothing pressed yet**, no dialog, no shared picture, no pairing link, one tab | It switches and reloads, without asking |
| Another tab is open | Nothing, and no question. Tried again every hour |
| Anything else | It asks, as today. Yes switches, No leaves it for later |

"Nothing pressed yet" is stricter than the pick. Without it, a page that had been
open for a minute could reload under someone's hand.

The browser does the swap, and an old worker that is busy can hold it up. So the
switch without a question looks once more before it reloads: if a photo was
opened in between, it asks. On a device that edits,
neither happens while the site already has a build later than the one that waits:
its engine could no longer be fetched.

**Never:** a reload without a Yes while a photo is open, or any switch while
another tab is open. The **worker** counts the tabs (`clients.matchAll`, in
`public/sw-switch.js`) and refuses, so a fault in the page can't get round it.

**One exception, for recovery:** the site has a different build and no new worker is
coming, as when the new worker fails to install. (A rollback to a release from
before the worker is not such a case: it has no `version.json` to compare, so
nothing is asked. The runbook covers it.) The app then asks
even with two tabs open. Yes removes the worker and reloads that tab.

### Offline

The cached app opens, and a photo can be opened and edited. Sign-in, sharing, AI
tools and the rest say they can't connect, as they do today. ADR-123 §4's one
sentence for all of them is not built here.

### The kill switch

A build made with `VITE_ENABLE_SW=kill` removes the worker from every browser
that opens it. Its `/sw.js` removes itself, and its pages remove the worker and
its caches on load. A page with a photo open is not reloaded.

Its worker asks to take over twice. Asked only while it installs, Chrome let the
old worker sit out its idle time first, and the kill took 36 seconds; the drill
found it.

The plan called this file `sw-kill.js`. **It has to be `/sw.js`**: a browser
showing the old build runs the old build's code, and the only address it asks
the server about by itself is the one the worker came from.

Steps: [docs/runbooks/service-worker.md](../runbooks/service-worker.md).

### Rollback

**To a release from before the worker: kill first.** That release has no
`/sw.js`, the site answers with `index.html`, and the browser keeps the build it
has. Between releases that have the worker, a rollback is an ordinary update.
For everyone without the switch, nothing changes.

## ADR-049's three gates

| Gate | State |
| --- | --- |
| 1. Run `e2e/sw/` in CI | Done before this. Now three builds: a release, the next one, a kill build |
| 2. Rehearse the removal, and measure how long people take to come back | Rehearsed against a real build from before the worker (`e2e/archive/rollback-drill-sw.spec.ts`). **Not measured.** The switch is what makes that acceptable: the worker is only where someone asked for it |
| 3. Choose an update path | ADR-123 question 3 (b), above |

**Turning it on for everyone is a new decision**, and needs gate 2's number.

## Alternatives considered

- **Keep the build-time switch.** Rejected: it is on for everyone or no one.
- **Our own worker instead of Workbox's.** Needed for Android Share (ADR-123
  question 4), whose POST Workbox's can't take. Not needed for this.
- **Ask even with two tabs open, and refuse the Yes.** Rejected: a button that
  does nothing.
- **Let the page count tabs** (`useTabClaim`'s channel). Rejected: a frozen tab
  doesn't answer, and the worker knows without asking.

## Pre-mortem (mandatory)

It is June. Somebody turned the switch on in January, forgot it, and keeps two
tabs open all day. They have been on the January build ever since, because with a
second tab open the app neither switches nor asks. What limits it: closing the
second tab is enough, within the hour. **Warning sign:** a bug report about
something fixed releases ago. If it happens, ask with two tabs open as well, and
say to close the other one.

The second most likely: a bad release, a rollback in Vercel in five minutes as
always, and the few with the worker stay on the bad build. The runbook and the
comment at the top of `vite.config.ts`'s worker section say `kill` first.

## Consequences

- From the first release with this in it, every rollback has one more question:
  does the older release have the worker?
- Every build now writes `sw.js`, `sw-switch.js`, `sw-build.js` and `version.json`. They are
  requested only with the switch on.
- ADR-019's claim that a default build has no worker code in it ends here. What
  holds instead is that it registers, requests and caches nothing, and
  `e2e/no-sw-default.spec.ts` and `e2e/sw/` check that.

**Not checked:** Safari and Firefox, an app actually installed from a browser
(the tests are ordinary tabs), and a phone in the hand (360 px in Chromium was).
