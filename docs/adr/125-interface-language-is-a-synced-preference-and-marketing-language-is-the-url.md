# ADR-125: Interface language is a synced preference; marketing language is the URL
Date: 2026-12-23   Status: **Accepted** 2026-12-23 (Chris: recommended answers, start Night 1); the plan's questions 1, 3 and 4 answered 2026-12-28 (ADR checklist)   Relates to: ADR-118 (a format change its predecessor can still open), ADR-115 (voice), ADR-124 (format 4), [25 Localization Plan](../25-Localization-Plan.md)

## Questions for Chris

The rest of this ADR is written as if the recommended answer is chosen.

- [x] **1. What do existing users get on the day this ships?**
  - (a) **`"auto"`, same as new users** (recommended): a browser set to British English starts reading "colour". Settings changes it back.
  - (b) Existing users stay on en-US until they choose; only new users get `auto`.
- [x] **2. When someone picks a language on the website, does an editor they already use follow it?**
  - (a) **Only while the editor is on `auto`** (recommended): an explicit choice in Settings always wins.
  - (b) The latest choice on either side wins.

### From the localization plan (Chris, ADR checklist 2026-12-28)

The [plan's open questions](../25-Localization-Plan.md#open-questions-for-chris) 1, 3 and 4:

| Question | Pick | State |
| --- | --- | --- |
| 1. The flag for Spanish | "Keep the ES badge" | **v10.13 shipped Spain's civil flag instead**, from another session. **Kept, Spain's flag as shipped** (Chris, 2026-12-29, card `d28-flag`); this replaces the ES badge |
| 3. Blog posts, release notes and legal text | Stay English, as built. Changed for blog posts on 2026-12-29 (Chris): Spanish and French posts, their recordings in US English (#762); on 2026-12-31 (Chris) each post got a recording in its own language: British, Spanish and French, the US one stays for US English. Spanish and French legal pages are summaries that link to the English, which is the version that applies | Built |
| 4. The native read | Español and Français wear a Beta badge until a native speaker has read them, with a link to send corrections | Built (#737) |

## Context

The editor and the website are English only. Both need en-US, en-GB, es and
fr. They store things differently: the editor has `Preferences` (localStorage,
synced when signed in), the website is static files with no account.

Preferences are a saved format. `serializePreferences` writes an explicit,
append-only field list; a field missing from it is not persisted. The synced
document is at `PREFS_FORMAT` 4 (`reviewSections`, ADR-124).

## Decision

1. **Editor:** `Preferences.language: "auto" | "en-US" | "en-GB" | "es" | "fr"`,
   default `"auto"`. The stored and synced value is the choice, never what
   `auto` resolved to, so each device on `auto` resolves for itself.
2. **Resolving `auto`:** `ih_lang` cookie, then `navigator.languages`, then
   en-US. An unknown stored value normalizes to `"auto"`. `auto` resolves only
   to locales that are finished.
3. **Website:** the URL is the language. `/` is en-US; `/en-gb/`, `/es/` and
   `/fr/` are prerendered files. The site never redirects by browser language.
4. **Bridge:** `ih_lang` on `.imagehorse.app` holds one of the four locale
   codes and nothing else, for one year, `SameSite=Lax; Secure`. It is written
   only when a person picks a language. It is a hint, never the record. On a
   preview host that domain is refused, so the bridge does nothing there.
5. **Format:** `language` is appended last, and `PREFS_FORMAT` goes 4 → 5 in a
   release with no other format bump.

### What the release before does with it (ADR-118)

The first row is confirmed by the drill (`e2e/archive/rollback-drill-prefs5.spec.ts`);
the other two are read from the code and its unit tests.

| Where | A format-4 build after a rollback |
| --- | --- |
| This device | Opens the blob, ignores `language`, and drops it at the next settings change. The language falls back to `auto` after rolling forward. Nothing else is lost. |
| The account | Reads the format-5 row, but never writes over it: the server refuses and the client holds its change. Settings changes stop syncing until the newer build is back. |
| Another open tab | Ignores messages from the other format. |

That is "opens, drops `language`", which ADR-118 allows.

## Alternatives considered

- **Keep format 4 and just append the field.** Rejected: a second device on an
  older build would adopt the blob, drop `language` and push the result back
  over it. The same reason moved the format for `exportRecipes` and `textAlign`.
- **Store the language outside `Preferences`.** Rejected: no format bump, but
  the choice would not follow a signed-in person, which is the goal.
- **The cookie as the only record.** Rejected: it does not reach other devices,
  and clearing site data would reset a setting that lives in Settings.
- **One website URL per page, language from the cookie.** Rejected: crawlers
  send no cookie, so es and fr would never be indexed, and a shared link would
  read differently for each person.

## Pre-mortem (mandatory)

Six months on, someone picks Español on their phone and their laptop flips
back to English every few days. `language` was added to the interface and to
`normalize` but the format was not bumped, so an old tab on the laptop kept
pushing blobs without it. Warning sign: a PR that adds `language` and does not
touch `PREFS_FORMAT`. Mitigation: a round-trip test over every key of
`DEFAULT_PREFERENCES`, and the rollback drill.

## Consequences

- One more field to carry, and one prefs format bump used.
- The website builds up to four copies of each translated page.
- The privacy policy names `ih_lang` in the PR that first sets it.
- Adding a fifth language later is a new value in the list. A build that does
  not know it reads it as `auto`, so that change needs its own format bump.

## As built, week of 12-28-2026

The decision above held. What the week added to it:

| | As built |
| --- | --- |
| **Four languages** | en-US, en-GB, es and fr in the editor, on all 34 static pages and in the six blog posts. Each post's recording is in the page's language (en-US, en-GB, es, fr). A post with no recording in a language plays the US English one, and its player says so in Spanish and French |
| **Sign-in** | Clerk's window follows the app's language, with Clerk's own translations (#774) |
| **Numbers and keys** | `1,2 Mo`, `4,5 s`; Mayús, Maj, Intro, Entrée, as the keyboard prints them (#774) |
| **Beta** | Español and Français keep their badge until a native speaker has read them. Nobody has |
| **Corrections** | "Send a correction" opens Contact with the page, the line and its words filled in. They travel after the `#`, so they reach no server before Send (#789) |
| **Drift** | A check for one word per thing, one for a label that doesn't fit, one for a translation whose English moved ([docs/i18n](../i18n/README.md)) |

Still English in Spanish and French: the emoji picker, a new stamp's "APPROVED", layer names (saved in the photo),
the Feature Flags tab, the Trail Log's entries, and the 404 page without scripts.
