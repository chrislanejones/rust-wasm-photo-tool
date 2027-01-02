# Convex backend

The optional cloud half of [Image Horse](../README.md). **The app must work with all of this switched off** — Convex and Clerk are enhancements, never requirements. Anything added here needs a working logged-out path.

Editing is local: pixels go through the Rust/WASM engine and originals live in the browser's IndexedDB. Convex holds accounts, billing, sharing and the AI job queue — not your images, unless you sign in and ask it to.

## Tables (`schema.ts`)

| Table | Holds |
| --- | --- |
| `users` | the Clerk-backed account row, including `tier` (`free` \| `pro` \| `team`) |
| `subscriptions` | Stripe subscription state, keyed back to a `users` id |
| `recent_texts` | the text tool's reuse list — each string with the font family / size / weight / color it was last used at |
| `user_colors` | the global "+" palette — one row per saved swatch, newest first, capped at 32. Anonymous users keep the same list in localStorage; this is where it lives once they sign in |
| `photo_edits` | per-photo canvas archive: canvas dimensions plus a `_storage` id — the bytes live in Convex file storage, not in the row. What makes a signed-in user's edit state survive across devices |
| `shares` | share-link tokens and their expiry |
| `share_views` | one row per counted view of a share link: the share id and a timestamp, nothing that identifies the viewer. Feeds the owner's 30-day view sparkline; rows go with their share |
| `sync_docs` | synced settings: one row per (user, key) holding a JSON blob (`prefs`, `ui`, `tools`), with a server-assigned `rev` that every write is checked against. Not the photo archive |
| `transfers` | photos sent from a phone, waiting in the Inbox (the `transfer` Beta). Each has a 7-day expiry date, but the job that removes an expired one isn't scheduled, so it stays until it is added or deleted |
| `pair_sessions` | the handshake that introduces a phone and a computer: no user id, no file name, no photo. Each row deletes itself when it expires |
| `mcp_calls` | one row per tool call that was let through, for the rate limit and Recent activity. A refused call leaves no row. Never the token, the arguments or the answer |
| `storage_usage` | one row per user: the stored bytes the quota reads |
| `ai_jobs` | the Replicate job queue rows the client subscribes to |

## Functions

- **`users.ts` / `auth.ts` / `auth.config.ts`** — identity. `auth.config.ts` declares the trusted Clerk **issuers**; Convex validates tokens by fetching Clerk's JWKS, so no signing key is ever stored here.
- **`subscriptions.ts` / `stripe.ts`** — billing. Stripe is called over **raw REST, no SDK**; `stripe.ts` creates Checkout and Customer Portal sessions.
- **`ai.ts` / `aiJobs.ts` / `testReplicate.ts`** — the Replicate job queue: dispatch, poll, and the job rows the client subscribes to.
- **`textHistory.ts` / `userColors.ts` / `photoEdits.ts` / `sync.ts`** — per-user persistence: recent texts, the saved palette, canvas archives, and synced settings.
- **`shares.ts` / `trash.ts`** — share links, and the trash for deleted ones (the `trash` Beta). The window is 7 days, or 30 on Pro, but the purge isn't scheduled, so a link stays in the trash until someone deletes it there.
- **`transfers.ts`** — photos sent from a phone to the editor's Inbox.
- **`pairSessions.ts` / `pairLimits.ts`** — pairing a phone by QR code. It runs without sign-in, so every field is capped.
- **`entitlement.ts` / `aiCaps.ts`** — who may use what, by plan: one rule, shared with the app.
- **`storageQuota.ts` / `storageUsage.ts` / `storedFiles.ts` / `storageOrphans.ts`** — the storage quota, its per-user counter, the one place a row's file is deleted, and finding files nothing points at.
- **`mcp*.ts`** — the MCP endpoint for AI apps (ADR-095). Off until the deployment turns it on; until then every route answers 404.
- **`crons.ts`** — registers **no** jobs today. Five are written and commented out: the trash purge, the orphaned-storage sweep, AI job files, the transfer Inbox's expiry and the MCP call log. Nothing expires by itself until a person turns them on.
- **`http.ts` / `router.ts`** — the two webhook endpoints, `/replicate-webhook` and `/stripe-webhook`, which verify signatures before touching data, and the MCP routes.

## Working on this

Read **`_generated/ai/guidelines.md` first** — it overrides general Convex knowledge with the rules this deployment actually follows.

```bash
pnpm exec convex dev          # watch + push to your dev deployment
pnpm exec convex dev --once   # push once
pnpm exec convex codegen      # regenerate _generated/ (CI checks this for drift)
pnpm test:convex              # backend tests: convex/*.test.ts on convex-test's in-memory backend
```

Test files sit beside the functions as `*.test.ts`; the Convex bundler skips any file name with more than one dot, so they are never deployed.

⚠️ **Never run `pnpm exec convex env list` — it prints every secret in the deployment to your terminal.** Use `pnpm exec convex env get <NAME>` for a single value. This has already caused one credential exposure.

⚠️ **`convex deploy` targets a different deployment than the one production talks to.** Confirm which deployment you are pointed at before running it; the prod app and local dev do not share a Clerk instance either, so "signed in locally" proves nothing about prod.

CI runs `convex codegen` plus a `_generated` drift check, but only when the `CONVEX_DEPLOY_KEY` repo secret is set — use a preview/CI key, never prod. Without it the job prints "skipped" and stays green. See [docs/11-CI.md](../docs/11-CI.md).
