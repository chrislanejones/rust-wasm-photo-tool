# Image Horse

![Image Horse](public/IH-Hero-Image-September-2026.webp)

**Live:** [imagehorse.app](https://imagehorse.app/) &nbsp;·&nbsp; **Editor:** [edit.imagehorse.app](https://edit.imagehorse.app/) &nbsp;·&nbsp; [![CI](https://github.com/chrislanejones/rust-wasm-photo-tool/actions/workflows/ci.yml/badge.svg)](https://github.com/chrislanejones/rust-wasm-photo-tool/actions/workflows/ci.yml)

Image Horse is an easy-to-use **image annotation and photo editor that runs in your browser**. Mark up a screenshot, clean up a photo or resize a whole folder of images without installing an app.

## Who is this for?

Image Horse is for people who want better annotation and photo editing tools in their browser, especially when privacy and ease of use matter.

- **Support teams and technical writers** can turn a screenshot into a walkthrough with arrows, numbered pins and labels.
- **Designers, developers and reviewers** can circle a layout issue and add a note exactly where something needs to change.
- **Photographers, small businesses and everyday users** can crop photos, clean up distractions and resize a group of images for sharing.

**Your files stay on your device during local editing.** You can annotate, crop and compress without an account or an upload. The editor stores work in this browser on this device. See [what can leave your device](https://imagehorse.app/privacy-policy) when you use features such as cloud sync, sharing or server-based AI.

[Open Image Horse](https://edit.imagehorse.app/) · [Explore the tools](https://imagehorse.app/features)

> Previously called **Clone Stamp App** — the app grew well beyond its origins as a single clone stamp tool.

## Quick start

Needs Node + [pnpm](https://pnpm.io/), and the Rust toolchain plus
[`wasm-pack`](https://rustwasm.github.io/wasm-pack/) to build the engine.

```bash
pnpm install
pnpm run build:wasm   # compile the Rust engine -> pkg/  (required before first run)
pnpm run dev          # editor at localhost:5173
```

`pnpm run build` bundles whatever is already in `pkg/` — it does **not** rebuild the
engine. After changing anything under `src/`, run `build:wasm` again, or use
`pnpm run build:all` to do both. A stale `pkg/` looks exactly like a broken feature.

To test a change, run one command. `pnpm gate` reads what changed, picks a
risk lane (L0 docs and styles up to L3 formats, CI and dependencies), runs only
the checks that lane needs, and skips any check that already passed on the same
files. `pnpm doctor` checks the machine first; `pnpm test:e2e:smoke` is the
nine-test end-to-end smoke run. Lanes, commands and what each costs →
**[18. Testing and the gate](docs/18-Testing.md)**; the rules every agent
follows → **[AGENTS.md](AGENTS.md)**.

```bash
pnpm doctor           # machine prerequisites against the repo's pins
pnpm gate             # test this change: classify, run its lane, one report
pnpm dev:playground   # panels and right-click menus on their own, no photo, no engine
```

Convex and Clerk are optional: with no keys set the app runs fully logged-out,
which is a supported path and not a degraded one. Full setup, deploy notes and
environment variables → **[1. Getting Started](docs/01-Getting-Started.md)**.

## Documentation

The docs read like a book: numbered chapters, each linking to the next.
Start at **[the Contents](docs/README.md)**, or jump in:

1. **[Getting Started](docs/01-Getting-Started.md)** — install it, run the app and the marketing site, set up Convex, deploy.
2. **[Architecture](docs/02-Architecture.md)** — how it fits together: layers and compositing, why one WASM binary, the Rust ↔ Convex bridge.
3. **[File Map](docs/03-File-Map.md)** — where everything lives, in both the Rust crate (`src/`) and the React app (`app/src/`).
4. **[Features](docs/04-Features.md)** — what it can actually do, end to end.
5. **[Keyboard Shortcuts](docs/05-Keyboard-Shortcuts.md)** — every binding. The in-app modal (`Alt + /`) is authoritative for the tool digits; this mirrors it.
6. **[UI](docs/06.0-UI.md)** — the UI rules, what the UI is built from, and the UI work that shipped. Sections 6.1–6.3 are the rules, the inventory and the exceptions.
7. **[OpenRaster (.ora)](docs/07-OpenRaster.md)** — layered interchange with Krita, GIMP and friends: how import/export work, and why this format.
8. **[Architecture Decisions (ADRs)](docs/adr/INDEX.md)** — why the design is the way it is: one record per decision that would be expensive to reverse, with what was rejected and what would make it wrong.
9. **[MCP](docs/09-MCP.md)** — connecting Claude or Cursor to your Image Horse account: the tools, the limits, and what turns it on.
10. **[AI Reference Storage](docs/10-AI-Reference-Storage.md)** — how a Create AI Image job owns the images you attach, and when they're deleted.
11. **[CI](docs/11-CI.md)** — the workflow jobs, the deploy sentinel, the static guardrails, and the local git hooks.
12. **[Deploying](docs/12-Deploying.md)** — the two Vercel projects, the prerender step that makes the marketing site indexable, DNS, and how the editor came off Netlify.
13. **[Vercel Builds](docs/13-Vercel-Builds.md)** — which pushes each Vercel project skips building, and why.
14. **[The AppShell Refactor](docs/14-AppShell-Refactor.md)** — how the biggest files get smaller.
15. **[The Engine Worker](docs/15.0-Engine-Worker.md)** — why the image engine runs in a web worker, and the three notes that got it there.
16. **[Accessibility](docs/16-Accessibility.md)** — keyboard, focus, screen-reader names and announcements, reduced motion: what the editor does and how it's tested.
17. **[Plugins](docs/08-Plugins.md)** — features from outside the app, added from Settings → Plugins and kept on the device; this is how to add one and how to write one. Photoshop `.psd` is built in and needs none.
18. **[Testing and the gate](docs/18-Testing.md)** — `pnpm gate`, the four risk lanes, the browser harness and the smoke suite, and what each costs.
19. **[Voice Commands](docs/19-Voice-Commands.md)** — the mic and Alt+M: which commands it runs, where the audio goes in each browser, and the off switch.
20. **[Modern Chrome & Web Platform Features](docs/20-Modern-Chrome-Web-Platform.md)** — new browser APIs, on-device speech, GPU experiments, future capabilities, and the fallbacks that keep Image Horse working across browsers.
21. **[The Image Horse Project File (.ihorse)](docs/21-Ihorse-Project-Format.md)** — save a photo you can keep editing on another device: layers, live text, shapes, arrows and pins, masks and overlays, and what the file reveals that the picture hides.
22. **[Native PSD Support](docs/22-Native-PSD-Plan.md)** — how Photoshop files became a built-in format, and the night that is still a plan.
23. **[Time Machine](docs/23-Time-Machine-Plan.md)** — saving the branches History forks keeps, so they survive a reload (Beta).
24. **[Remove Without the Static](docs/24-Remove-Fill-Plan.md)** — how Remove fills a selection cleanly and turns a whole background white. Built, in v10.4.
25. **[Localization](docs/25-Localization-Plan.md)** — the editor and the website in US and British English, Spanish and French.

## Tech Stack

Pixel operations run locally in **Rust compiled to WebAssembly**. The UI is
**React + TypeScript** with **Zustand** stores. Originals and edits are kept in
the browser's **IndexedDB**; **Convex** adds optional cloud persistence. The
**batch editor** works across a whole gallery in one pass: stamp a logo, apply
text, bulk-rename by pattern, or name every photo from what is in it with a
local describer that needs no account and has no per-image cost.

- **Rust** — WASM processing layer (`wasm-bindgen`, `png` crate, `ab_glyph` fonts, SIMD128 kernels)
- **React 19** — UI framework (19.3.x, pinned through the pnpm catalog)
- **TypeScript** — Type safety
- **Zustand** — Client state management (UI / tool / gallery stores; IndexedDB-persisted prefs)
- **Vite** — Build tool with WASM support (`vite-plugin-wasm` + top-level await)
- **Tailwind CSS v4** — Utility styling via semantic design tokens; core utilities only, variants via cva
- **Radix UI** — Accessible primitives (Dialog, Tooltip, Context Menu)
- **Framer Motion** — Panel animations
- **Lucide React** — Icons
- **Sonner** — Toast notifications
- **emoji-mart** — Emoji picker (stamp tool)
- **JSZip** — Client-side ZIP (batch export)
- **libheif-js** — HEIC/HEIF decoding for the HEIC import Beta (LGPL-3.0, WASM). Loaded inside the codec worker only when a HEIC is opened; notice in [docs/THIRD-PARTY-NOTICES.md](docs/THIRD-PARTY-NOTICES.md)
- **IndexedDB** — Local-first storage (originals, edits, gallery); **Dexie** content layer + Zustand persist adapter
- **Convex** — Real-time database + auth + serverless functions
- **Clerk** — Authentication, wired to Convex through `ConvexProviderWithClerk` (`convex/react-clerk`)
- **Stripe** — Payments / billing, called over raw REST from Convex (no SDK dependency)
- **Replicate** — AI image models (background removal, restore) via Convex

## The marketing site

`marketing/` — the site at **[imagehorse.app](https://imagehorse.app/)**:
home, tool pages, architecture, features, pricing, Trail Log and what is in the works. Vite + React 19 + react-router,
plain CSS off the tokens in `src/tokens.css` (no Tailwind, no UI library).
The marketing Vercel project uses Root Directory `marketing` and
`marketing/vercel.json`, publishing `marketing/dist`. The root `vercel.json`
builds the editor at **edit.imagehorse.app**. See [marketing/README.md](marketing/README.md).

```bash
pnpm run dev:marketing      # local
pnpm run build:marketing    # production → marketing/dist
node marketing/scripts/gen-trail-data.mjs   # refresh the derived data (see below)
```

Its numbers are derived, never typed. `src/data/commits.ts` (the Trail Log's
commit squares) and `src/data/features.ts` come from `git log` and
`docs/04-Features.md` via `scripts/gen-trail-data.mjs` — **run it on every release**,
or the graph quietly keeps drawing last month. `src/data/releases.ts` is the
changelog itself, so that one is hand-written: add the new release at the top.

## Changelog

Latest release below. Full dated history → **[docs/Change-summary.md](docs/Change-summary.md)**.

### v10.18 — 2027-01-02

**Export shows you four qualities side by side and saves a photo at several sizes for a web page, and the status bar says which project file a photo is saved in.**

In Export, **Compare qualities** shows the same detail at quality 50, 70, 80
and 90 with each file's real size, and **Responsive set** saves one photo at
several widths as a ZIP. Resize & Compress can set scale and quality from one
grid. The status bar names a photo's `.ihorse` file and says when your edits
aren't in it yet, and Ctrl+S asks before it writes over a file that changed
somewhere else. **Recent projects** lists the last ten project files, so one
click opens a file again (Chrome and Edge). An opened file with clear margins,
such as an icon, keeps its own size when you export it, and an edit made just
before a reload is kept, on photos with several layers too. The website now
says that Photoshop files open in the editor, which they have since v10.3.

**The saved format changes** (op log v19 → v20). After a rollback to v10.17 a
photo keeps its edit, but one opened there loses its clear margins for good.

Full release notes: [Change Summary](docs/Change-summary.md) ·
[Trail Log](https://imagehorse.app/trail-log).

## At the back

The **[Change Summary](docs/Change-summary.md)** (every release, dated),
the **[Parking Lot](docs/PARKING_LOT.md)** of known problems, and an
**[archive](docs/archive/README.md)** of superseded notes, each one saying
what went stale about it.

## License

MIT
