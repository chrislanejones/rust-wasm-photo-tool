# Image Horse marketing site

The public site at [imagehorse.app](https://imagehorse.app/). Vite, React and
plain CSS, with every route prerendered for search and sharing.

Run from the repository root:

```bash
pnpm run dev:marketing
pnpm run build:marketing
node marketing/scripts/gen-trail-data.mjs
```

The Vercel marketing project has Root Directory `marketing` and reads
[`vercel.json`](vercel.json), publishing `dist`. The repository's root Vercel
configuration builds the editor at edit.imagehorse.app.

## How the site is put together

The December 2026 redesign ("paper, ink, and a line you can trust"). The
design rules are on the site itself, at `/design-system#site`.

- `src/App.tsx` wraps every route in the same shell:
  `components/site/SiteHeader.tsx` (the bar, the Tools and Learn panels, the
  phone menu) and `components/site/SiteFooter.tsx`.
- `src/site/nav.ts` is the site map: the tool groups, the Learn pages and the
  footer columns. The header, the phone menu, the footer, `/tools` and
  `/sitemap` all read it. A new page also needs its entry in `src/seo.ts`
  (title, description, sitemap, prerender) and `src/routes.ts`.
- `src/i18n/` holds the text of the 33 pages that exist in four languages
  (`/`, `/en-gb`, `/es`, `/fr`): `en-US/<page>.ts` is the source, and a new key
  does not build until `es/` and `fr/` have it. Links use `src/i18n/Link.tsx`.
  `docs/25-Localization-Plan.md` (Night 3, as built) says how to add a page.
- `src/site/flags.ts` holds the product facts the copy depends on
  (`PSD_IN_EDITOR`, `PRO_OPEN`). Flip one in the PR that ships the feature.
- `src/site/season.ts` turns the Christmas dressing on and off.
- Each page is `src/pages/<Page>.tsx` with its rules in `src/pages/<Page>.css`.
  Every stylesheet is imported once, in `src/main.tsx`, so the prerendered HTML
  links all of them before the page hydrates. CSS is global: page classes
  carry a short page prefix.
- `src/site.css` holds the shared pieces (the tab on a box's edge, the header,
  menu and footer) and the responsive classes every page uses (`ih-pad-2xl`,
  `ih-opening`, `ih-h1`, `ih-grid-22`, …).
- `components/site/PageOpening.tsx` is the opening `/architecture` and
  `/design-system` share: headline with its tiles under it on the left, the
  lede with a "Take it with you" box under it on the right (`.ih-open`,
  `.ih-tile`, `.ih-take` in `site.css`).
- The take-away files are committed, not built. After a change to the page
  they draw, rebuild and re-run the script: `public/system-architecture.pdf`
  from `gen:mermaid-pdf`, `public/design-system.pdf` (both tabs) from
  `node marketing/scripts/gen-design-system-pdf.mjs`, which prints `dist/` and
  so needs `pnpm -C marketing run build` first. Its `--html <file>` writes the same two
  tabs as one self-contained page for a Figma import.

## Release routine

Update the latest release in [../README.md](../README.md), append the dated
history in [../docs/Change-summary.md](../docs/Change-summary.md), and add the
release at the top of [src/data/releases.ts](src/data/releases.ts). Those
release entries drive the Trail Log's annual and monthly counts and highlights.

Run the generator after landing the actual commits on `master`. It refreshes
[src/data/commits.ts](src/data/commits.ts), the GitHub-style squares in every
Trail Log view; the feature list; in-app celebration totals; and sitemap dates.
Commit dates come from the original author dates. Recheck the generated data
after the release commit, before pushing, so today's square includes it too.

Refresh [src/data/featureCards.ts](src/data/featureCards.ts) and
[../docs/04-Features.md](../docs/04-Features.md) when behavior changes. Keep
[src/data/comingSoon.ts](src/data/comingSoon.ts) honest: it feeds both
`/in-the-works` and the home page. Completed work belongs in the Trail Log;
work still under review stays in the register.

Latest: **v10.14 — 2026-12-30**, voice understands Spanish and French (Beta), and can crop, resize and
open Export; Ctrl+S saves a project into its own file; the blog comes in four languages; and the top bar
keeps its button groups at every width.
