# 25. Localization: en-US, en-GB, es, fr (plan)

[← Remove Without the Static (plan)](24-Remove-Fill-Plan.md) · [Contents](README.md)

> **Status: built, and checked in four languages** (2026-12-31). What is left is under
> [Week of 12-28-2026](#week-of-12-28-2026-as-built).
> [ADR-125](adr/125-interface-language-is-a-synced-preference-and-marketing-language-is-the-url.md)
> is accepted. See Night [1](#night-1-as-built), [2](#night-2-as-built) and
> [3, as built](#night-3-as-built).

## Goal

One language choice that follows the person across both surfaces:

| Surface | Where the choice lives | How it's picked |
| --- | --- | --- |
| Editor (`edit.imagehorse.app`) | `Preferences.language` → localStorage `image-horse-prefs` + Settings sync (Convex) | Settings › General › **Language** |
| Marketing (`imagehorse.app`) | URL prefix (`/`, `/en-gb/`, `/es/`, `/fr/`) | Flag button in `SiteHeader` (and footer) |
| Bridge between them | Cookie `ih_lang` on `.imagehorse.app` | Set by either side; read on first visit |

Locales: `en-US` (source, default) · `en-GB` · `es` · `fr`.

## Design decisions (to confirm)

1. **No i18n library.** A small typed module in `shared/i18n/` (next to
   `networkPaths.ts`): `t(key, vars)`, plurals via `Intl.PluralRules`, numbers
   and dates via `Intl.NumberFormat` / `Intl.DateTimeFormat`. Keys come from
   the `en-US` dictionary type, so a missing or misspelt key is a type error.
   Works under the marketing SSR prerender with no async loading. Keeps the
   bundle close to zero.
2. **en-GB is an overlay, not a copy.** `en-GB.ts` holds only the words that
   differ (colour, centre, optimise, licence, grey, "Trash" → "Bin"…); every
   other key falls back to en-US. A test lists the overlay so it stays small.
3. **es and fr load on demand** (`import()` per locale) in the editor; the
   marketing prerender bundles each locale into its own pages.
4. **A parity test that can fail:** every key in en-US exists in es and fr,
   every `{var}` in a string exists in its translations, no translation is
   identical to the English unless it's on an allow-list (brand names, "PSD").
5. **What stays English (v1):** Privacy Policy and Terms (translated summary +
   "the English version governs" line, not a legal translation), voice
   commands (until 12-29-2026: [ADR-126](adr/126-voice-listens-in-the-interface-language-and-english-always-works.md) adds Spanish and French beside the English), file-format names,
   and the Trail Log release text.
6. **Flags:** SVG flags, never emoji (Windows renders emoji flags as letters).
   The flag is decoration; every option also says its language name in its
   own language (English (US), English (UK), Español, Français) because a
   flag names a country, not a language. Spanish flag: question 1.
7. **Number formatting:** KB/MB stay 1,000-based everywhere (2026-12-16
   decision); only the separator changes (`1,5 MB` in fr/es).
8. **Detection order:** saved pref → `ih_lang` cookie → `navigator.languages`
   (`en-GB`/`en-AU`/`en-IE`/`en-NZ` → en-GB; `es-*` → es; `fr-*` → fr) →
   en-US. Marketing never redirects by browser language (bad for SEO and
   annoying); it offers a one-time "¿Ver en español?" bar instead.
9. **Translations** drafted by Claude, marked `reviewed: false` per locale
   file, with a short glossary (`shared/i18n/GLOSSARY.md`) so "layer", "mask",
   "artboard", "stamp" are translated the same way everywhere. A native
   reviewer pass is a launch item, not a night item.

## Night 1: foundation + Settings › General (editor)

- ADR-125 accepted.
- `shared/i18n/`: `locales.ts`, `t.ts`, `format.ts` (bytes, numbers, dates),
  `en-US.ts`, `en-GB.ts` overlay, empty-but-typed `es.ts`/`fr.ts`.
- `Preferences.language` (default `"auto"` → detection order above) with a
  migration default, wired through Settings sync.
- Settings › General: **Language** row (`ToggleButtonGroup` or select, flag +
  native name). Live or on Apply: question 2; the default is the pane's Apply.
- `<html lang>` and `dir` set from the active locale.
- Extract strings for the app chrome only: top bar, Settings modal (all
  panes), main dialogs (New Canvas, Download, Delete All), toasts in
  `sonner` calls.
- Parity test + en-GB overlay test.
- Stop condition: `pnpm gate` green with the editor fully working in en-US
  and en-GB; es/fr can show English fallbacks.

### Night 1, as built

- The dictionaries are `shared/i18n/editor/en-US/*.ts` (four files, one per
  area), so the website never loads the editor's words. `en-GB.ts` has 17
  entries. The test finds American spellings by itself: a new "color" in en-US
  is red until en-GB has its line.
- `FINISHED_LOCALES` in `locales.ts` is the switch. Adding `"es"` offers it in
  Settings and makes the parity test demand every key.
- Moved to Night 2: loading es/fr with `import()`. Moved to Night 3: the
  `ih_lang` cookie, since nothing writes it before then.
- The rollback drill (`e2e/archive/rollback-drill-prefs5.spec.ts`) against the
  build before: it opens the preferences and drops only `language`.

Still English after Night 1, for Night 2 besides its own list below:

- Labels from registries: `*.feature.ts`, Beta features, feature flags, plugin
  manifests, tiers, recipe names and `describeRecipe`, shape names,
  `LOOK_KIND_LABEL`, `CAMERA_INFO_LABEL`.
- Text built in `lib/`: `removesIn`, `formatBytes` and the KB/MB helpers, the
  .psd/.ora/.ihorse error messages (they appear inside translated toasts).
- The "Settings › …" page name (`routeState.ts`), "… info" on the light bulbs
  (`info-tooltip.tsx`), the Sync pane's clock time, the network path rows in
  Security (`shared/networkPaths.ts`).

## Night 2: the rest of the editor + es/fr

- Extract tool panels (Enhance, Select, Create, Edit, Batch and their
  settings), tooltips, shortcut modal, context menus, empty states, a11y
  labels (`aria-label`s count: screen readers read them).
- Replace the hand-rolled `toLocale*` / `Intl` calls with `shared/i18n/format`.
- Draft es + fr from the glossary; parity test goes red-to-green.
- Overflow pass: French runs ~20% longer. Playwright screenshot sweep of the
  top bar, tool tiles and Settings in all four locales at 1040 px and phone
  width; fix truncation with layout, not smaller type.
- Mobile uploader + phone Settings (Appearance, Sync) get the Language row.
- Stop condition: gate green; no visible English in es/fr outside the
  "stays English" list.

### Night 2, as built

- Ten files in `shared/i18n/editor/en-US/`, about 3,200 messages. Spanish and
  French are complete and offered in Settings, on the desktop and the phone.
  Each is fetched only by a person who reads it. Both say `reviewed = false`:
  no native speaker has read them yet.
- `lib/i18n.ts` imports nothing from the app; `lib/language.ts` ties it to the
  preference. Preferences reach files that need `t`, so one module doing both
  was an import loop that broke startup.
- Workers never call `t`. A file reader's refusal crosses as a key and its
  variables (`lib/fileMessage.ts`) and becomes words on the main thread
  (`lib/fileText.ts`).
- History steps are translated for display only (`features/history/stepName.ts`);
  a test reads the engine's step names out of the Rust source.
- The palette answers to a command's English name in every language.
- Layout, not smaller type: the Language row wraps, a panel's full-width button
  wraps, and a counted pair gives up padding. Checked by a sweep of every tool,
  Settings tab and dialog at 1040 px, the top bar up to 1920 px, and the phone at
  390 and 320 px.

Stays English, besides decision 5: Voice's own bubble and help sheet (translated
12-29-2026, ADR-126), layer
names, stamp words (APPROVED), describe-tokens that end up in file names, the
emoji picker, the developer notes under Settings › Diagnostics, the Super User
card, share-page dates, and errors from the server.

## Night 3: marketing site + flag picker

- Locale-prefixed routes from `ROUTES` (`seo.ts`): one route list, four
  projections. `prerender.mjs` writes `dist/es/...`, `dist/fr/...`,
  `dist/en-gb/...`; the 404 page speaks each locale (finding F).
- `<link rel="alternate" hreflang>` for all four + `x-default`, localized
  `<title>`/description/OG text, `sitemap.xml` with alternates.
- `LanguagePicker` in `SiteHeader` (flag button → menu, keyboard and screen
  reader friendly, WCAG 2.1 AA) and a text version in `SiteFooter`. Picking
  sets `ih_lang` and moves to the same page in the new locale.
- "Open the editor" links carry the locale; the editor reads `ih_lang` on
  first launch.
- Translate pages: Home, Features, Pricing, About, Contact, Tools, format
  pages (.ora, .ihorse, .psd), Photopea comparison, Beta/Coming Soon, 404,
  Site map. Legal pages get summary + "English governs". Blog index notes
  posts are English.
- Vercel: confirm `vercel.json` serves `/es/` etc. with no rewrite that
  would soft-404.
- Stop condition: gate green; Lighthouse SEO 100 on one page per locale;
  hreflang validated.

### Night 3, as built

- `marketing/src/i18n/`. `locale.ts` reads the language from the address,
  `words.ts` gives a page its text, `en-US/<page>.ts` is the source and
  `es/`, `fr/`, `en-GB/` sit beside it. A page downloads its own words, in its
  own language only.
- 18 pages in four languages first; the 13 tool pages, Architecture and the
  Trail Log followed, and the Design System was the 34th and last. What is
  English only (a post not translated yet) keeps its plain address, and a link to it from a
  Spanish or French page carries a small "EN".
- A tool page's label, summary and opening paragraph are the menu's (`site.ts`);
  the rest is `toolPages.ts`. `data/toolPages.ts` holds only its shape.
- One document speaks one language. Changing it is a page load, so nothing on
  the site has to re-render in another language, and every choice in the picker
  is a plain link that works without scripts.
- A missing key is a type error. `prerender.mjs` stops on a lost `{variable}` or
  `<tag>`, on a line left in English (`i18n/same.ts` lists the ones that should
  be), and on a page that reads words it does not load.
- **A release never waits for a translation.** The feature cards and the
  What's coming entries change with releases, so a new one shows in English,
  marked `lang="en"`, until its lines are added to `es/` and `fr/`
  (`featureCards.ts`, `comingItems.ts`, and `featureNotes.ts` for the
  engineering lines and "Just shipped"). Rewording an English entry leaves its
  translations behind silently: update or delete them.
- `404.html` stays one English file, as finding F expected. A bad address under
  `/es/` is drawn again in Spanish in the browser, still with status 404.
  Without scripts it stays English; what that needs is under "The 404 without
  scripts" below.
- The picture shown when a page is shared is in the page's language. The English
  ones are committed (`gen-og-images.mjs`); the build draws the rest, the posts'
  too, from the translated titles (`scripts/og-cards.mjs`).
- The editor opened from a translated page gets `?lang=`. "Match browser" reads
  it for that tab, then `ih_lang`, then the browser (`app/src/lib/languageHint.ts`).
  A language picked in Settings always wins, and tells the website.
- `/es/` redirects to `/es`: `vercel.json` has `trailingSlash: false` and no
  catch-all rewrite, so canonical, sitemap and hreflang all say `/es`.
- Spanish and French legal pages are summaries that link to the English, which
  is the version that applies.

Stays English: the Trail Log's entries, screenshots, and the Design System's PDF.
Each narrated post has a recording in all four languages (2026-12-31).
No native speaker has read the Spanish or the French.

**Blog posts** (Chris, 2026-12-29) are in Spanish and French; British pages
show the US text respelled as it is drawn (`src/posts/British.tsx`: a list of
words, never code), and the build fails on an American spelling the list does
not have. British pages also swap a few American names (HomeGoods is
Homesense, Lowe's is B&Q), from the second list in that file. Spanish and
French say the point plainly and may be shorter than the English: no
sayings, neither the English ones word for word nor local ones in their
place; one everyday comparison per idea, if it works anywhere; every fact,
number, figure, link and section stays, and the same count of paragraphs,
which the build checks (Chris, 2026-12-30).
Each narrated post has its own recording in British English, Spanish and
French (Chris, 2026-12-31): `/audio/<folder>/<slug>.mp3`, listed in
`src/data/narrations.ts` with its minutes. A post with no recording in a
language plays the US English one, and the player says so in Spanish and French. A post's title, summary and section headings are in
`src/i18n/{es,fr}/posts.ts`, its body in `src/posts/{es,fr}/<slug>.tsx`. A new
post is English at its plain address until it is in `src/posts/translated.ts`.
The build fails when a translated body has other sections, links, figures or
table rows than the English, or a caption for a scene line that is gone. It
can't see a sentence that changed, so an edited post needs its two translations
edited too.

To add a page: write its text with `defineCopy`, add its path to `TRANSLATED`
(`locale.ts`), its words to `PAGE_WORDS` (`routes.ts`) and `overlays.ts`, and
its title and description to `es/seo.ts` and `fr/seo.ts`.

### The 404 without scripts: needs a hosting change, not built

A crawler, or a reader with scripts off, gets the English 404 at a bad address
under `/es`, `/fr` or `/en-gb`. Vercel serves only the root `404.html`, so a
translated one needs a rule in `marketing/vercel.json`, after the real files:

```json
"rewrites": [
  { "source": "/es/:path*", "destination": "/es/404", "statusCode": 404 },
  { "source": "/fr/:path*", "destination": "/fr/404", "statusCode": 404 },
  { "source": "/en-gb/:path*", "destination": "/en-gb/404", "statusCode": 404 }
]
```

- **The risk is a soft 404.** Without `statusCode` those pages answer 200, which
  is the bug the site removed its catch-all rewrite to fix. `statusCode` on a
  rewrite is in the types of `@vercel/routing-utils` (6.6.6) but not in the
  rewrite documentation, so prove it on a preview deployment first:
  `curl -I <preview>/es/nada` has to say 404.
- The prerender would write `es/404`, `fr/404` and `en-gb/404` with `noindex`,
  and the local preview server (`vite.config.ts`) would need the same rule.
- If a preview answers 200, leave it: one English 404 with the right status is
  better than a translated one search engines index.

## Night 6: tools for a native reader, as built (12-31-2026)

| Command | What it does | In the gate? |
| --- | --- | --- |
| `pnpm i18n:glossary` | One word per concept: 66 terms in `shared/i18n/glossary.ts`. A line that says one another way fails unless `glossaryAllowed.ts` lists it. `node scripts/i18n/glossary.mjs --list` prints what a native reader has to settle | Yes, it fails (`scripts/guardrails.sh`, so CI too) |
| `pnpm i18n:stale` | Translations whose English changed since they were stamped | Yes, as `WARN` lines; never a failure |
| `pnpm i18n:stamp [line…]` | Stamps new lines, or the named ones once their translation is right again (`shared/i18n/hashes.json`) | No |
| `e2e/i18n-fit.spec.ts` | Every tool, menu and Settings tab in es and fr: no label is cut off | Yes, with a change to a Spanish or French dictionary, and in the full suite |
| `pnpm i18n:pack` | Writes the reviewer's files and pictures, `docs/i18n/` | No |

**Changing English:** the gate lists the lines it made stale. Fix the translations or read them and find them
right, then `pnpm i18n:stamp <line>`. **A new line** needs `pnpm i18n:stamp` once it is translated.

**Corrections** come through the Contact page's Translation topic (`shared/i18n/correction.ts`): page, line, what it
says now, what it should say. The line's name is the one in the reviewer's files and in every check above.

## Week of 12-28-2026, as built

| Night of | What | Pull requests |
| --- | --- | --- |
| 12-28 | v10.13 out with the editor and 33 pages in four languages. Voice in Spanish and French. Trail Log dates | #749, #755, #759 |
| 12-29 | The blog in Spanish, French and British spelling, and its QC. The v10.14 train | #762, #764, #767, #770 |
| 12-30 | Voice hears more ways to say it. Sign-in, numbers, keys, the Design System page, share pictures. The posts in plain words | #766, #774, #775, #783 |
| 12-31, morning | Tools for a native reader, and corrections | #789 |
| 12-31, night | QC of everything in four languages, and one fix | `qc/1231`, `fix/qc-1231` |

**Left:**

- **A native reader**, for Spanish and for French. Everything they need is in [docs/i18n](i18n/README.md). Until then both
  stay Beta.
- 132 lines that say a glossary word another way. The reader settles them.
- The emoji picker, a new stamp's "APPROVED" and the Feature Flags tab are still English.
- No real recognizer has heard a Spanish or French command.
- The 404 without scripts, above.

## Checked against the code (master `7e42378b`)

What the plan above meets when it lands, read from the source, nothing built.

| | Found | What it means for the plan |
| --- | --- | --- |
| **A** | A field missing from `serializePreferences` is neither saved nor synced. `rulerUnit` shipped that way once. Synced prefs are at format 4 (`lib/sync/docs.ts`). | Night 1 touches four places: the interface, `normalize`, the **end** of `serializePreferences`, and `PREFS_FORMAT` 4 → 5. ADR-118 also asks for a rollback drill. ADR-125 has the details. |
| **B** | Every `toLocale*` / `Intl` call in `app/src` is pinned to `"en-US"` (26 matching lines, one a comment). Share-page dates are pinned **on purpose** (`ShareViewer.tsx`): the visitor is usually not the person who made the link. | Night 2 can't swap them all blindly. Default: leave the share page's date alone and list it as an exception. |
| **C** | `networkPaths.ts` says "no imports" so marketing never pulls the editor in. | `shared/i18n/` may import only from inside itself. |
| **D** | Default layer names ("Background", "Photo", "Layer 3") come from the Rust engine and are saved in the document. | Add them to "stays English": they are the user's data, and an engine change is L3. |
| **E** | Voice already picks its recognizer from `navigator.language`, English variants only. | Leave it alone: it must not follow the interface language while the grammar is English. (12-29-2026: the grammar has Spanish and French now, so it does: ADR-126.) |
| **F** | Vercel documents one `404.html`, at the root of the output. | `dist/es/404.html` can't be assumed to work. Keep one 404 page and choose its language from the path in the browser, unless a preview deployment proves otherwise. |
| **G** | The site has 34 static pages. Night 3's list leaves out the 13 tool landing pages, Architecture, Trail Log and Design System. | Default: those stay English and unprefixed in v1, with no `hreflang` pointing at pages that don't exist. The 13 landing pages are the search pages, so they are the first follow-up. |
| **H** | `seo.ts` has `inLanguage: "en"` in five places and `og:locale` `en_US` in two; both `index.html` files say `lang="en"`. | All become per-locale on Night 3. |
| **I** | The privacy policy says which cookies the site sets: Google Analytics' only. | `ih_lang` has to be named there in the PR that first sets it. |
| **J** | The UI fonts' `latin` files cover every Spanish and French letter, œ included. | No font work. |

One ordering risk: with `"auto"` as the default, Night 1 would show a French
browser a half-empty French. Until Night 2 is done, `auto` should resolve only
to en-US or en-GB, and the Language row should offer only those two.

## Open questions for Chris

All four are answered (1, 3 and 4 on the ADR checklist, 2026-12-28; recorded in
[ADR-125](adr/125-interface-language-is-a-synced-preference-and-marketing-language-is-the-url.md#from-the-localization-plan-chris-adr-checklist-2026-12-28)).

1. ~~Spanish flag: Mexico, Spain, or no flag for Spanish?~~ **Answered:** the pick
   was the ES badge, no flag. v10.13 shipped **Spain's civil flag**, and
   Chris kept it (2026-12-29, card `d28-flag`). This replaces the ES badge.
2. ~~Settings › Language: apply instantly, or wait for Apply?~~ **Answered:** Apply.
3. ~~OK for blog posts and legal text to stay English in v1?~~ **Answered:** yes,
   and release notes, as built. Blog posts were translated after all on 2026-12-29
   (Chris, [#762](https://github.com/chrislanejones/rust-wasm-photo-tool/pull/762)).
4. ~~Who does the native review for es / fr before launch?~~ **Answered:** both wear a
   Beta badge until a native speaker has read them, with a link to send corrections
   ([#737](https://github.com/chrislanejones/rust-wasm-photo-tool/pull/737)). A reader is still to be found.

---

[← Remove Without the Static (plan)](24-Remove-Fill-Plan.md) · [Contents](README.md)
