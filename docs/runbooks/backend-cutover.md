# Moving the live editor to the production backend

For Chris. Nothing here has been done. Every command in **Checks** only reads. The commands in **The order**
that change something say so.

Take a quiet hour. Read it once to the end before starting.

## Where things are

| | Backend | Who uses it | How it is deployed |
| --- | --- | --- | --- |
| **The live editor** | `brave-ant-608` (Convex calls it "dev") | Every real account: 4 users, 34 edits, 5 shares on 12-30-2026 | By hand (docs/12-Deploying.md) |
| **CI** | `pastel-alligator-180` ("prod") | Nobody | Every merge to `master` |

So a merged backend change passes every check and reaches nobody. `scripts/live-backend-check.mjs` (#788) reads
the address out of the JavaScript the site serves, and CI warns on every run while the two differ.

**Sign-in is already on production.** Read from the live site on 12-31-2026: it uses Clerk's production instance,
`clerk.imagehorse.app`. That matters, because every account row is found by its Clerk id. The site keeps the same
Clerk, so the ids keep matching and people keep their photos. **Do not change `VITE_CLERK_PUBLISHABLE_KEY` during
this move.**

## What differs

| | `brave-ant-608` | `pastel-alligator-180` | To check |
| --- | --- | --- | --- |
| **Functions** | Whatever was last pushed by hand. On 12-30 it had no `storageUsage`, `transfers`, `trash`, `mcp`, `pairSessions` or `aiJobFiles` | `master` | Check 2 |
| **Schema** | Older, plus eight tables the schema does not name (`authAccounts`, `authRateLimits`, `authRefreshTokens`, `authSessions`, `authVerificationCodes`, `authVerifiers`, `userProfiles`, `session_edits`), noted as empty when they were filed | `master` | Check 3 |
| **Sign-in issuers** | From `convex/auth.config.ts`: `clerk.imagehorse.app` and two development ones | The same file | Sign in after the switch |
| **Scheduled jobs** | None | None. All five are written and commented out in `convex/crons.ts` | |
| **Server variables** | Set by hand | Set by hand, may be missing | Check 4 |
| **Files** | The backups, share pictures and AI frames | None | Check 3 |
| **Web address** | `brave-ant-608.convex.site` | `pastel-alligator-180.convex.site` | Stripe, below |

The server variables the code reads. Names only; the values are in the Convex dashboard:

| Name | Without it |
| --- | --- |
| `REPLICATE_API_TOKEN` | The AI tools fail |
| `REPLICATE_WEBHOOK_SIGNING_SECRET` | AI jobs start and never finish: the reply is refused |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Payments are not recorded |
| `ADMIN_EMAILS` (or the older `ADMIN_EMAIL`) | Nobody is an admin |
| `MCP_ENDPOINT_ENABLED`, `MCP_AUTH_ISSUER` | The AI-app connection stays off, which is how it should start |

`CONVEX_SITE_URL` is set by Convex itself. AI replies use it, so they follow the move on their own. **Stripe does
not:** its webhook points at one address, set in Stripe's dashboard.

## What moves

An export holds the tables and, when asked, the files. An import keeps every row's id and every file's id, so an
account still points at its own edits, shares and pictures.

| | In the export | If it were left behind |
| --- | --- | --- |
| Accounts (`users`), with settings and plan | yes | Signing in makes a new, empty, free account |
| Edit backups (`photo_edits` and files) | yes | The browser's own copy still opens; the backup is gone |
| Share links (`shares`, `share_views` and files) | yes | **Every link already sent stops working** |
| Synced settings, saved colors, recent texts | yes | Reset. A device pushes its own settings again |
| Phone inbox (`transfers`) | yes, if the table is there | Waiting photos are lost |
| Subscriptions | yes | Someone paying shows as free |
| Storage counter (`storage_usage`) | only if it was ever filled | The 207 backfill fills it, below |
| Server variables, scheduled jobs in flight | **no** | Set them by hand. A share link's end-date job is not moved, but the link still stops on time: the date is checked when it is opened |

### Two questions only you can answer

1. **Move the accounts, or start fresh?** Moving is the safe one. Fresh is quicker, and is only right if the 4
   accounts are all yours or test ones and none of the 5 links matters.
2. **Is a pause of about 15 minutes acceptable?** It is what makes going back simple.

## The order

Steps marked **changes** write something. Do not skip a check before one of them.

1. **Bring the old backend up to `master` first (changes the live backend).** Then both sides have one schema, and
   the export fits. Back up, then push, as docs/12-Deploying.md says. Leave it a day if you can.
2. **Set the server variables on `pastel-alligator-180` (changes).** In its dashboard, from the list above.
   Then Check 4 on both: the names should match.
3. **Freeze writes (changes).** There is no switch for this in the app. In the Convex dashboard, open
   `brave-ant-608`, Settings, and pause the deployment. Editing goes on working, because photos live in the
   browser; saving online, sharing and the AI tools stop. **A paused deployment may refuse the export too. Try
   it once before the day.** If it does, export without pausing, on a quiet evening, and accept that anything
   saved online between the export and step 7 stays behind.
4. **Export (reads).**

   ```bash
   CONVEX_DEPLOYMENT=dev:brave-ant-608 pnpm exec convex export --include-file-storage --path ~/brave-ant-608-cutover.zip
   ```

   Keep this file. It has everyone's photos in it: do not put it in the repo or a shared folder.
5. **Import (changes; `--replace-all` empties `pastel-alligator-180` first).** Run Check 3 on it before this. It
   should hold no accounts. If it does, stop: somebody is using it.

   ```bash
   pnpm exec convex import --prod --replace-all ~/brave-ant-608-cutover.zip
   ```

   Read the question it asks before saying yes. It must name `pastel-alligator-180`.
6. **Verify.** Check 3 on both. Every count must match, and `_storage` too. If one does not, stop here. Nothing
   has switched, so unpausing the old backend puts everything back.
7. **Switch the site (changes).** In Vercel, project `image-horse`, set `VITE_CONVEX_URL` for Production to
   `https://pastel-alligator-180.convex.cloud`. Write the old value down first. Then redeploy the current
   production deployment: the address is built into the JavaScript, so nothing changes until a new build is live.
8. **Move Stripe's webhook (changes)**, if payments are on: the address is
   `https://pastel-alligator-180.convex.site/stripe-webhook`. A new endpoint in Stripe has a new signing secret, so
   `STRIPE_WEBHOOK_SECRET` changes with it.
9. **Smoke test.** Check 1, then by hand: sign in; your settings are there; open an old share link; save an edit
   and see it in Check 3; make a share link and open it in a private window; run one AI tool and see it finish.
10. **Unfreeze.** There is nothing to unpause on the new side. **Leave `brave-ant-608` paused.** Tabs that were
    open all along still point at it and would save there; a reload fixes them.

## Going back

One step: put the old `VITE_CONVEX_URL` back in Vercel and redeploy (or roll back to the deployment before the
switch), and unpause `brave-ant-608`.

| When | What going back costs |
| --- | --- |
| Before step 7 | Nothing |
| The first minutes after it | Whatever was saved online since |
| Days later | Every new account, share link and backup since the switch. They would have to be exported and moved back |

So it is a real way out on the day, and not after about a day. Keep the export and the paused deployment for 30
days, then decide.

## The 207 backfill

It counts each account's stored bytes, which the storage limit reads. It has not run on the real accounts. Run it
**after the switch**, on production. An account without a count is summed from its rows until then, so nothing is
wrong in between.

First a dry run, which writes nothing:

```bash
pnpm exec convex run --prod storageUsage:backfillStoredBytes '{}'
```

Then the same with `'{"apply": true}'` (**changes**: only the counter table), then the dry run again. It should
report 0 mismatches. While `isDone` is false, run it again with the `cursor` it prints.

## Afterward

- Drop `--warn` from `live-backend-check` in `.github/workflows/ci.yml`, so a mismatch fails.
- Change docs/12-Deploying.md, "The Convex deployment", and close the PARKING_LOT entry. The hand push is over.
- The two development issuers in `convex/auth.config.ts` can go from production. They let a development sign-in be
  accepted there. Its own small change, later.

## Checks

All of these read. None writes.

- [ ] **1. Which backend is the live site on?** Exit 0 means production.

  ```bash
  node scripts/live-backend-check.mjs --expect-deployment https://pastel-alligator-180.convex.cloud
  ```

- [ ] **2. Does each backend have every function in the repo?** The first is `brave-ant-608`, the second production.

  ```bash
  CONVEX_DEPLOYMENT=dev:brave-ant-608 node scripts/convex-deploy-check.mjs
  ```

  ```bash
  node scripts/convex-deploy-check.mjs --prod
  ```

- [ ] **3. How many rows and files?** Run it on both and compare. It prints counts, never contents. A table the
  deployment does not have reads 0. Past a few thousand rows Convex stops it; use the dashboard's counts then.

  ```bash
  pnpm exec convex run --deployment brave-ant-608 --inline-query 'const n = {}; for (const t of ["users","subscriptions","recent_texts","user_colors","photo_edits","shares","share_views","transfers","sync_docs","storage_usage","ai_jobs","mcp_calls","pair_sessions"]) n[t] = (await ctx.db.query(t).collect()).length; n._storage = (await ctx.db.system.query("_storage").collect()).length; return n;'
  ```

  ```bash
  pnpm exec convex run --prod --inline-query 'const n = {}; for (const t of ["users","subscriptions","recent_texts","user_colors","photo_edits","shares","share_views","transfers","sync_docs","storage_usage","ai_jobs","mcp_calls","pair_sessions"]) n[t] = (await ctx.db.query(t).collect()).length; n._storage = (await ctx.db.system.query("_storage").collect()).length; return n;'
  ```

- [ ] **4. Are the server variables set on both?** Names only.

  ```bash
  pnpm exec convex env list --names-only --deployment brave-ant-608
  ```

  ```bash
  pnpm exec convex env list --names-only --prod
  ```

- [ ] **5. Does the export have the files in it?** Lists names, opens nothing.

  ```bash
  unzip -l ~/brave-ant-608-cutover.zip | tail -40
  ```

**Not tried.** This was written without a key to either backend. The commands' options were read from the
installed Convex CLI (1.51.0), but none was run against a deployment. Three things to learn on a first try: whether
a paused deployment can be exported, whether Check 3 accepts a table the old backend lacks, and that production has
no rows.
