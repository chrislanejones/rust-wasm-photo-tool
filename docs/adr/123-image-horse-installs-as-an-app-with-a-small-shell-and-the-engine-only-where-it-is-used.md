# ADR-123: Image Horse installs as an app, with a small shell cached for everyone and the engine only where it is used
Date: 2026-12-22   Status: **Accepted** 2026-12-28 (Chris, ADR checklist 2026-12-28: Q1 (a), Q2 (a), Q3 (b), Q4 (a)). Q1 and Q2 shipped in v10.13; Q3 is built behind a switch, off (ADR-130, 2027-01-02); Q4 waits   Relates to: ADR-019 (service worker ships dark), ADR-049 (what activation would take), ADR-102 (Transfer), ADR-048 / ADR-122 (security headers), ADR-118 (a release its predecessor can still open)

## Questions for Chris

All four answered with the recommended option, so the rest of this ADR stands as written.

| Question | Pick | State |
| --- | --- | --- |
| 1. What ships first | (a) Manifest only (Chris, ADR checklist 2026-12-28) | Shipped in v10.13 (#721) |
| 2. When the app may suggest installing | (a) After the second visit, once an edit has been saved; once, dismissed for good (Chris, ADR checklist 2026-12-28) | Shipped in v10.13 (#721) |
| 3. Someone keeps saying No to an update | (b) Ask, and also switch over when the app opens with no photo open and no other tab (Chris, ADR checklist 2026-12-28) | Built, behind a switch that is off ([ADR-130](130-the-service-worker-ships-behind-a-switch-and-a-new-build-takes-over-when-nothing-is-open.md)) |
| 4. Android Share | (a) Yes, but last, as its own release (Chris, ADR checklist 2026-12-28) | Not built: needs the service worker |

- [x] **1. What ships first?**
  - (a) **Manifest only** (recommended): the app can be installed, gets its own window and icon, and still needs a connection to start. No service worker, so nothing to evict if it goes wrong.
  - (b) Manifest and service worker together: installs and works offline on day one, with the whole of ADR-049's risk in one release.
  - (c) Not now.
- [x] **2. When may the app suggest installing?**
  - (a) **After the second visit, once an edit has been saved** (recommended), one time, dismissed for good.
  - (b) Never by itself: only the button in Settings.
  - (c) After the first export.
- [x] **3. What happens when someone keeps saying No to an update?** (ADR-049's gate 3)
  - (a) Ask on every new build, never force (today's code).
  - (b) **Also switch over by itself when the app opens with no photo open and no other tab** (recommended): nobody is interrupted, nobody stays behind for months.
  - (c) Force after N refusals.
- [x] **4. Android Share → Image Horse: does it belong to this ADR's work?**
  - (a) **Yes, but last** (recommended), as its own release: it needs a service worker on phones, which 1(a) avoids at first.
  - (b) Drop it: Send from phone already does the job.

## Context

The editor already works without a server when signed out, which ADR-049
measured: with every third-party origin blocked, the production build boots,
opens files and edits. What is missing is a way to install it and to start it
with no connection.

What is true today (master `1bd58218`, v10.9):

- **No manifest in the editor.** `app/public` has `favicon.svg` and
  `Image-Horse-Logo.svg`; no PNG icon, no `apple-touch-icon`. The marketing
  site has a manifest, but with `display: browser`, for its own icon only.
- **The service worker is written and dark.** `VITE_ENABLE_SW` is unset, so no
  `sw.js` and no registration code reach the bundle. `1` turns it on, `kill`
  ships a worker that removes itself.
- **ADR-049's three gates:** gate 1 (run `e2e/sw/` in CI) is **done**: the
  "Service worker + keyless boot e2e" job runs it. Gate 2 (rehearse eviction,
  measure how long returning visitors take to come back) and gate 3 (choose an
  update path, question 3) are **open**.
- **Turned on as it is now, it would download the whole editor to phones.**
  Measured for this ADR with a `VITE_ENABLE_SW=1` build:

| In the precache today | Files | Raw | gzip |
|---|---|---|---|
| JavaScript | 28 | 5,441,420 B | 1,255,752 B |
| AVIF encoders (two builds) | 2 | 7,020,537 B | 2,270,832 B |
| Engine wasm | 1 | 1,100,564 B | 470,802 B |
| CSS, HTML, icons, UI fonts | 8 | 340,580 B | 144,439 B |
| **All** | **39** | **13,903,101 B** | **4,141,825 B** |

  ADR-019 priced this at about 3.6 MB raw. It has grown almost four times,
  half of it AVIF encoders. Phones never load the engine (`lib/engineGate.ts`,
  below 600 px), and a precache is all or nothing at install time, so it would
  undo that rule without a line of the phone's own code changing.
- **The engine's text fonts are not in it.** The precache takes `woff2`, and
  the fonts the engine draws text with are `/fonts/Liberation*.ttf`
  (`lib/engineFonts.ts`). They would be missing offline.

## Decision

**Image Horse becomes installable in three releases, each of which can be
turned off on its own: the manifest, then the service worker with a small
shell, then Android Share. The engine is cached only on a device that has
used it.**

### 1. Manifest

`app/public/manifest.webmanifest`, linked from `app/index.html`:

| Field | Value | Why |
|---|---|---|
| `name` / `short_name` | Image Horse / Image Horse | 11 characters fits under a home-screen icon |
| `id`, `start_url`, `scope` | `/` | The editor's own origin, `https://edit.imagehorse.app/`. `id` is set so a later `start_url` change is still the same app |
| `display` | `standalone` | Its own window, no address bar |
| `background_color` | `#121212` | The dark theme's, the default |
| `theme_color` | `#121212` | A manifest has one value. The two `<meta name="theme-color">` tags in `index.html` (dark `#121212`, light `#f3efe8`) keep covering light |
| `icons` | 192 and 512 PNG, plus a separate 512 `maskable` | See below |

**Icons.** The horse on its dark square, from `favicon.svg`. The maskable one
is its own file with the horse inside the middle 80 %: marketing reuses one
512 file for both, and a round Android mask can cut into it. iOS ignores the
manifest's icons, so `index.html` also gets a 180 px `apple-touch-icon.png`.
The V2 custom icons are for tools inside the app and are not used here.

The editor stays `noindex`. The marketing manifest does not change.

### 2. Install prompt

- **Always available:** Settings has an **Install app** row. It shows the
  browser's own dialog where there is one (`beforeinstallprompt`: Chrome, Edge,
  Android), and one line of instructions where there is not (Safari: Share or
  File, then Add to Home Screen or Dock). Hidden when already installed.
- **Suggested once** (question 2): never on a first visit, never over an open
  dialog, and only after an edit has been saved. Closing it is for good, kept
  per device in `localStorage`, not synced, so no prefs version changes.
- The browser's own banner is held back so it cannot appear over a first
  visit.

### 3. Service worker

It leaves "dark" only after ADR-049's gates 2 and 3. It then holds two things
instead of one:

| | What | Who gets it | Raw / gzip |
|---|---|---|---|
| **Shell** | HTML, CSS, JavaScript, UI fonts, icons | Everyone | about 5.8 MB / 1.4 MB |
| **Editor pack** | Engine wasm, the engine's `.ttf` fonts | Only a device where the engine has loaded | about 1.3 MB / 0.6 MB |

- **Below 600 px nothing precaches the engine.** The engine leaves
  `globPatterns`; the page fills the editor pack after `whenEngineWanted()`
  resolves, which on a phone it never does. `phone-no-engine.spec.ts` gets a
  row that reads Cache Storage as well as requests, on the `=1` build.
- **AVIF encoders are in neither.** They are cached the first time someone
  exports an AVIF. Offline before that, AVIF says it needs a connection.
  libheif stays out for the reason `vite.config.ts` already gives.
- **Updates** keep today's path: a new worker waits, `updatePrompt.ts` asks,
  Yes reloads. `skew.ts` still compares `version.json` with the running bundle.
  New: on a device with an editor pack, the prompt appears **only once the new
  build's pack is cached too**. Otherwise Yes, then a lost connection, would
  leave a new shell with no engine.
- **Still no runtime caching of anything else.** Clerk, Convex and share links
  pass straight through (ADR-019).

This replaces "precache-only": the pack is a second cache with its own
clean-up. That is the main cost of the phone rule.

### 4. Offline

| Works | Says it needs a connection |
|---|---|
| Opening the app, files, paste, new canvas | Sign-in, edit backup, settings sync |
| Every edit, undo, Time Machine | AI tools and Create AI Image |
| Export to PNG, JPEG, WebP, PSD, `.ihorse` | OCR (it has no offline mode; the text is read on a server) |
| The gallery on this device | Voice commands that use the browser's cloud recognizer |
| AVIF and HEIC **once used** on this device | Share links, Send from phone, pairing, sample images |

One sentence, the same for all: "This needs a connection." It appears where
the control is, and the control stays visible. `shared/networkPaths.ts`
already lists every path that leaves the device, so the list has one source.
Being offline is not the online switch being Off: the message must not send
people to a setting that would not help.

### 5. Android Share → Transfer (last, question 4)

`share_target` in the manifest: `POST`, `multipart/form-data`, accepting the
types `convex/transfers.ts` accepts (JPEG, PNG, WebP, AVIF, HEIC/HEIF, GIF,
SVG). A shared photo goes to the ADR-102 inbox, so it shows up in the editor on
the computer.

- **Signed in only**, and only with Send from phone available and the online
  switch On. Otherwise the phone page says which of the three is missing and
  keeps the photo until it is dismissed.
- The server keeps deciding size and type: 50 MB a file, 50 waiting photos.
- **It needs the service worker.** The POST arrives as a page load, and our
  static host answers every path with `index.html`, so the file would be lost.
  The generated worker cannot handle a POST; this needs a small handler of our
  own.
- Android with Chrome or another Chromium browser only. iOS has no equivalent.

### 6. Security headers

- **No directive is loosened.** `/sw.js` is covered by `worker-src 'self'`, the
  manifest by `default-src 'self'` (there is no `manifest-src`). When ADR-122's
  enforcing policy is written, it names `manifest-src 'self'` outright.
- **Not in the same release as an enforced CSP.** ADR-049 asks for the policy
  to be report-only when the worker first goes on, so a surprise is a report
  and not a blank page. If ADR-122's flip comes first, the worker needs its own
  driven session on a preview.
- `/sw.js` and the manifest must never be cached as immutable. They sit at the
  root, outside `/assets/`, so today's rule does not touch them. A test pins it.

### 7. Rollback (ADR-118)

| Release | If it goes wrong | What the older build does |
|---|---|---|
| Manifest | Remove the link and the file | Nothing to undo; an installed app keeps opening the site |
| Service worker | Ship `VITE_ENABLE_SW=kill` for at least one release, longer if gate 2's number says so. **Never just unset the flag** | See below |
| Android Share | Remove `share_target`; Android drops it when it next reads the manifest | The worker's handler is simply not called |

**A plain Vercel rollback is not a rollback once a worker is installed.** An
older, pre-worker build has no `/sw.js`; the site answers that path with
`index.html`. The browser rejects it as a worker script, keeps the installed
worker, and goes on serving the newer, broken build. So:

- from the first release with a worker on, the way back is a `kill` build,
  and the release checklist says so;
- the drill (new build with a worker → `kill` → older build, one origin) is
  green **before** the first release, and is gate 2's rehearsal;
- the worker stores no user data. Photos and edits are in IndexedDB, which
  neither the worker nor `kill` touches.

### 8. Size

**Target: nothing added to a first visit.** The manifest is a small file and
the browser reads the icons only to install. Registration already waits for
`load`; the install code sits behind a dynamic import. The shell download
happens after the page is usable, and a phone's is about 1.4 MB instead of
4.1 MB. The JavaScript is the part to watch: 3.8 MB of it is one file.

## Alternatives considered

- **Turn today's worker on as it is.** Rejected: 4.1 MB to every phone for an
  engine and encoders it never runs, and no text fonts offline.
- **No worker at all below 600 px.** The simplest way to keep the phone rule.
  Rejected only because Android Share needs one there; if question 4 is "drop
  it", this is the better design and the editor pack goes away.
- **Cache the engine when it is first requested, with a Workbox route.**
  Rejected: on a first visit the worker does not control the page yet, so the
  engine is missed until the second one, and an accepted update has no engine
  until the next connected load.
- **Wrap the site in a native app (Capacitor, Electron).** Rejected: two more
  things to build, sign and release for what the browser gives free.
- **`display: minimal-ui`.** Keeps a reload button, which matters in a stuck
  build. Rejected for `standalone`, given question 3's answer; reconsider if
  that is (a).

## Pre-mortem (mandatory)

It is June. A release with a bad engine went out with the worker on. We rolled
back in Vercel in five minutes, as always, and the site was fine for anyone
new. Everyone who had installed the app kept the bad build for two weeks,
because the rolled-back site had no `/sw.js` to tell them otherwise. In a
standalone window they had no address bar and no obvious way to reload.

What in this ADR stops it: `kill` is the documented way back and is rehearsed
first; question 3(b) moves idle apps on without a click; the manifest ships
alone, so installing is proven before caching is. **Warning sign:** any
rollback plan that says "redeploy the previous version" after a worker has
shipped.

The second most likely: a phone downloads the engine again because someone adds
a file type to `globPatterns`. The Cache Storage check in
`phone-no-engine.spec.ts` goes red first.

## Consequences

- Three small releases instead of one large one, and offline arrives second.
- Once the worker ships it is permanent in practice: every later release has
  to think about the build before it, and leaving takes a `kill` release.
- Two caches to keep in step instead of one list of files.
- `docs/02-Architecture.md` said `e2e/sw/` is not run in CI. It is now;
  corrected in this PR.

**Not checked for this ADR:** whether each browser offers to install with a
manifest and no worker (Chrome's rule has changed before), the maskable icon on
a real Android phone, and gate 2's number. The first is a check on a preview
before question 1(a) is built.
