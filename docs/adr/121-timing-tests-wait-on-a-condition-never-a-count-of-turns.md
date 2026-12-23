# ADR-121: Timing tests wait on a condition, never a count of turns
Date: 2026-12-17   Status: **Accepted** 2026-12-20 (ADR checklist, recommended; revert this commit if Chris picks otherwise)   Relates to: AGENTS.md (no retries, no longer timeouts), docs/18-Testing.md

## Context

The flakes fixed in the last month had one cause between them: a test waited
a fixed amount (a number of event-loop turns, or milliseconds) and then read
state that had not arrived yet on a loaded machine.

- **#533, pairing.** `until` gave up after 50 × 40 event-loop turns. The
  WebCrypto work behind each pairing step resolves on Node's thread pool, so
  on a loaded box the loop ran out while the joiner was still `starting`.
  Red first: four copies pinned to one CPU failed 2 of 4. Green after waiting
  on the condition itself: 20 rounds × 4 copies, 0 failures.
- **#577, three e2e flakes.** Smoke read the canvas size once (the canvas
  belongs to the engine worker and can still say 300×150); the phone grid
  counted a "peak 0" that load makes non-zero by design; a callout spec read
  `placed` once while the leader was still following.
- **#575, text-align.** A fixed `waitForTimeout(7000)` before a reload,
  replaced by a wait on the saved state: 1.2 min → 39–46 s.

Still on master: 376 `waitForTimeout(` calls in 99 e2e files, and unit tests
that settle with `for (let i = 0; i < N; i++) await Promise.resolve()`
(`useTransforms.adjustDraft.test.ts`, `useViewerOriginal.test.ts`). Most of
them work today. Each is a guess about how fast a machine is.

## Decision

**A test that waits, waits for the thing it is about to assert.**

1. **E2E:** `expect.poll`, `expect(locator).toHave…`, `page.waitForFunction`
   or a wait on a saved state. `waitForTimeout` only where the test is about
   time itself (a debounce, an idle window) and the line says so.
2. **Unit:** `vi.waitFor` / `waitFor`, or fake timers with an explicit
   advance. Not a loop of `await Promise.resolve()` with a number in it.
3. **A wait that never succeeds is the test's own timeout,** not a give-up
   value read by the next line.
4. **Red under load.** A flake fix shows the failure first under CPU
   pressure (`taskset -c 0`, or Playwright's CPU throttle) and the pass under
   the same pressure, as #533 and #577 did.
5. **The old ones move when touched.** No sweep: a spec edited for any reason
   converts its fixed waits in that file. A guardrail counts
   `waitForTimeout(` in `e2e/` and the baseline only goes down (AGENTS.md:
   lower a baseline when you pay one down, never raise it).

## Alternatives considered

- **Retries.** Forbidden by AGENTS.md, and they hide the next real race.
- **Longer fixed waits.** Slower for everyone and still a guess; #575 shows
  the cost (7 s per reload).
- **A one-night sweep of all 376.** Rejected: a large L1/L3 diff of test-only
  edits with its own regression risk, for flakes most of which never fire.
  Decision 5 pays it down where people already are.

## Pre-mortem (mandatory)

Six months on, a spec waits "on a condition" that is also true before the
action ran (the old value already matched), so it passes without testing
anything. Mitigation: the condition names the new state (a revision that
moved, a count that changed from a value read first), and review asks what
the wait would see if the action did nothing.

## Consequences

- Fewer reruns, and a failure that does happen points at a real state.
- Tests get slightly longer to write; a helper per common wait (saved state,
  engine revision, worker canvas size) keeps it short.
- The guardrail adds one count; it starts at today's number.

## Accepted, 2026-12-20

Checked against master `c5dd305d`: the rule stands. The guardrail count it names is not built yet, and the number has grown since this was written: 394 `waitForTimeout(` in 102 e2e files today (376 in 99 on 12-17). Building that guardrail, at today's count, is the first follow-up.
