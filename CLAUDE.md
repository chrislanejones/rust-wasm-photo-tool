# Claude

Follow [AGENTS.md](AGENTS.md). It is the shared instruction source for every
agent; this file holds only what is specific to Claude.

- Finish ordinary work with one `pnpm gate`. Do not also run the checks it ran
  by hand, and do not run it again unless you changed something since.
- Commit and PR text: describe what changed and the gate's lane and result. No
  model identifiers in commits, PRs or code.
- When a step was skipped or a check is red, say so plainly with the output.

## A release commit

A cloud session has none of Chris's desktop release hooks, so it does these by
hand. Title: `release: vX.Y — <headline>`. Feature PRs touch none of this.

Update the first three every time. `marketing/README.md` names the latest
version, so it goes stale whenever a release skips it, and the release gate does
not check it.

| File | What changes |
| --- | --- |
| **`README.md`** | Replace the `### vX.Y — YYYY-MM-DD` section: the latest release only |
| **`docs/Change-summary.md`** | Add `## vX.Y Change Summary — YYYY-MM-DD` at the bottom |
| **`marketing/README.md`** | The "Latest: **vX.Y — YYYY-MM-DD**" line near the top |
| `marketing/src/data/releases.ts` | A new entry at the top of `RELEASES` (`version`, `date`, `headline`, `tryIt`, `entries`) |
| `marketing/src/data/commits.ts` | Never by hand: `node marketing/scripts/gen-trail-data.mjs` |
| `docs/04-Features.md` | Only if a feature was added or changed |
| `docs/PARKING_LOT.md` | Only if something was parked or finished |
| `docs/day-logs/YYYY-MM-DD.md` | Every release: one file for each day since the last log that had master commits, by each commit's author time in Eastern time (not the Trail Log squares, which count a PR's own commits on their own days). Work up to midnight goes in that evening's file; work after midnight goes in the new day's. Add `-night` to the name when that day's file exists or an open PR edits it |

`gen-trail-data.mjs` also rewrites `squash-prs.json`, `features.ts`,
`source-dates.json` and `app/src/lib/celebrationStats.ts`: commit whichever
changed. Run it before the gate, on full history (`git fetch --unshallow --tags`
when `git rev-parse --is-shallow-repository` says `true`), with the local
`master` at `origin/master`. Where `gh pr view` is refused (GraphQL), answer it
from the REST API (`repos/{owner}/{repo}/pulls/N` and `…/commits`) rather than
running `--offline`, which counts every new squash on its merge day.

Dates in these files stay `YYYY-MM-DD`; a release is dated by its tag's day in
Eastern time. After the merge, and only with Chris's approval: `pnpm
release:check` on that exact commit, then tag it, push the tag to GitHub and
Codeberg, and publish the GitHub Release.
