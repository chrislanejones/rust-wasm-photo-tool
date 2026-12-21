# ADR-122: Report-only security headers become enforced on evidence, not on a date
Date: 2026-12-17   Status: **Accepted** 2026-12-20 (ADR checklist, recommended; revert this commit if Chris picks otherwise)   Relates to: ADR-048 (headers ship, CSP report-only), ADR-115 (microphone for this origin), ADR-009 (COOP/COEP)

## Context

ADR-048 (2026-09-07) shipped the CSP as `Content-Security-Policy-Report-Only`
"until a human has driven a real editing session and read the report stream",
because nothing in this repo can catch a wrong CSP: the first signal is a
blank canvas on the live site. It named its own risk: report-only is
worthless if nobody reads the reports and flips it.

Three months on, both `vercel.json` and `marketing/vercel.json` still send
`Content-Security-Policy-Report-Only`, and neither policy has a `report-uri`
or `report-to` directive. Violations reach only the console of whoever has
DevTools open. There is no stream to read, so the condition for enforcing
can never be met as written. Meanwhile the headers keep changing (ADR-115
opened the microphone to this origin in `Permissions-Policy`; the app gained
lazy chunks, plugins and model downloads) with nothing checking the CSP
against real traffic.

## Decision

**A report-only header becomes enforced when three things are true, and the
PR that flips it shows all three.**

1. **Reports are collected.** The policy carries a reporting directive to an
   endpoint the project owns (a small Convex HTTP action or Vercel function
   that stores the directive, blocked URL and page, with no user data and a
   short retention). Without it, report-only is not a stage, it is off.
2. **A quiet window on real traffic.** Two weeks, including one release, in
   which every report is either fixed in the policy or explained (a browser
   extension, a known third party) in the PR.
3. **A driven session against the enforcing policy on a preview.** Open,
   edit with every engine path (brush, AI, export, voice), sign in and out,
   on the preview deployment with the enforcing header, before production.

Then it flips, on one site at a time (marketing first: less to break), and the
report endpoint stays on: an enforced CSP still reports.

The same rule covers any header that ships report-only later
(`Permissions-Policy-Report-Only`, `Cross-Origin-*-Report-Only`).

## Alternatives considered

- **Flip on a date.** Rejected: ADR-048's reason stands; a wrong CSP fails
  only in production, and a date carries no evidence.
- **Stay report-only.** That is today, and it protects nobody: a report-only
  CSP blocks nothing and, with no endpoint, tells nobody.
- **A third-party reporting service.** Possible, but it sends page URLs to
  another origin, which the privacy stance of ADR-115 and the pairing work
  argues against. Owning the endpoint is a few lines.

## Pre-mortem (mandatory)

Six months on, the enforced CSP blocks the libheif chunk or a plugin script
loaded only on a rare path, and those users see a broken import. The
two-week window never exercised it. Mitigation: decision 3 lists the lazy
paths by name (HEIC, PSD plugin, AI models, voice), the report endpoint keeps
running after the flip so the first block is seen, and the flip is one header
name in `vercel.json`, reverted by a redeploy.

## Consequences

- One new endpoint to own, with retention and rate limits.
- The CSP becomes a thing that is maintained: a new third-party origin is a
  policy change in the same PR.
- Follow-up: the report endpoint PR (code, its own PR), then the window, then
  the flip PR. None of it is started by this ADR.

## Accepted, 2026-12-20

Checked against master `c5dd305d`: both `vercel.json` and `marketing/vercel.json` still send `Content-Security-Policy-Report-Only` with no `report-uri` / `report-to`, so the situation this records is unchanged and none of the three conditions is met yet. Accepting it changes no header.
