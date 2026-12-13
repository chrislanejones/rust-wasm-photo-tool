#!/usr/bin/env node
// branch-report — one row per origin branch (except master and Dependabot):
// is its work on master, was it superseded, who last touched it, which PR it
// had, and what to do with it: delete, keep, or ask Chris.
//
// It only READS. It never deletes, pushes or fetches: run
// `git fetch origin --prune` first. The markdown it prints ends with one
// ready-to-run block of `git push origin --delete …` lines, one per branch
// suggested for deletion, for a person to read and run.
//
// Usage:
//   pnpm branches                 # markdown to stdout
//   pnpm branches --json          # rows as JSON
//   pnpm branches --no-gh         # skip PR lookups (offline)
//   pnpm branches --base origin/main
//
// "On master" is decided on the full history, so a shallow clone is refused
// (`git fetch --unshallow`). Three tests, cheapest first:
//   merged     the tip is an ancestor of master (a merge or fast-forward).
//   on master  `git merge-tree --write-tree master <tip>` gives master's own
//              tree: merging the branch now would change nothing, which is
//              how a squash merge looks once master has the same content.
//   patches    every commit on the branch has a patch-equivalent on master
//              (`git cherry`), for a rebase-merged branch.
// "Superseded" means its PR was merged (or closed) and master has moved on
// over the same files, so merging the leftover would undo later work: the
// merge-tree either conflicts or changes files master changed since.
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const BASE = opt("--base", "origin/master");
const USE_GH = !flag("--no-gh");
const AS_JSON = flag("--json");
const NOW = Date.now();
// A branch with work not on master and a commit newer than this is kept.
const RECENT_DAYS = Number(opt("--recent-days", "14"));

function git(argv, { allowFail = false } = {}) {
  try {
    return execFileSync("git", argv, {
      encoding: "utf8",
      maxBuffer: 64 << 20,
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (e) {
    if (allowFail) return { failed: true, status: e.status, stdout: String(e.stdout ?? "").trim() };
    throw e;
  }
}

if (git(["rev-parse", "--is-shallow-repository"]) === "true") {
  console.error("branch-report: this clone is shallow; run `git fetch --unshallow origin` first.");
  process.exit(1);
}

const remoteUrl = git(["remote", "get-url", "origin"]);
const repoSlug = (remoteUrl.match(/github\.com[:/](.+?)(?:\.git)?$/) || [])[1] ?? null;
const owner = repoSlug?.split("/")[0];

const baseTip = git(["rev-parse", BASE]);
const baseTree = git(["rev-parse", `${BASE}^{tree}`]);
const baseShort = BASE.replace(/^origin\//, "");

const refs = git([
  "for-each-ref",
  "refs/remotes/origin",
  "--format=%(refname:strip=3)%09%(objectname)%09%(committerdate:unix)%09%(contents:subject)",
])
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [name, sha, ts, ...subject] = line.split("\t");
    return { name, sha, ts: Number(ts), subject: subject.join("\t") };
  })
  .filter((r) => r.name !== "HEAD" && r.name !== baseShort && !r.name.startsWith("dependabot/"));

function sessionOf(sha) {
  const body = git(["log", "-1", "--format=%B", sha]);
  const m = body.match(/claude\.ai\/code\/(session_[A-Za-z0-9]+)/g);
  return m ? m[m.length - 1].replace("claude.ai/code/", "") : null;
}

function prsOf(name) {
  if (!USE_GH || !repoSlug) return null;
  try {
    const out = execFileSync(
      "gh",
      [
        "api",
        `repos/${repoSlug}/pulls?head=${owner}:${encodeURIComponent(name)}&state=all&per_page=100`,
        "--jq",
        ".[] | [.number, .state, (.merged_at // \"\"), .head.sha, .title] | @tsv",
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    ).trim();
    return out
      ? out.split("\n").map((l) => {
          const [number, state, mergedAt, headSha, ...title] = l.split("\t");
          return {
            number: Number(number),
            state,
            merged: Boolean(mergedAt),
            mergedAt,
            headSha,
            title: title.join("\t"),
          };
        })
      : [];
  } catch {
    return null; // unknown, not "none"
  }
}

const rows = refs.map((r) => {
  const mergeBase = git(["merge-base", BASE, r.sha], { allowFail: true });
  const ahead = Number(git(["rev-list", "--count", `${BASE}..${r.sha}`]));
  const behind = Number(git(["rev-list", "--count", `${r.sha}..${BASE}`]));
  const merged = ahead === 0;

  // Would merging it now change master at all?
  const mt = git(["merge-tree", "--write-tree", "--no-messages", BASE, r.sha], { allowFail: true });
  const conflicts = typeof mt === "object";
  const mtTree = conflicts ? null : mt.split("\n")[0];
  const onMaster = merged || mtTree === baseTree;

  // Rebase-merged: every commit has a patch-equivalent on master.
  const cherry = ahead > 0 && ahead <= 400 ? git(["cherry", BASE, r.sha]).split("\n").filter(Boolean) : [];
  const patchesOnMaster = ahead > 0 && cherry.length > 0 && cherry.every((l) => l.startsWith("-"));

  // Files the merge would change, and how many of those master changed since
  // the branch left it (the leftover would fight later work).
  let wouldChange = [];
  let fightsLater = 0;
  if (!onMaster && !conflicts && typeof mergeBase === "string") {
    wouldChange = git(["diff", "--name-only", baseTree, mtTree]).split("\n").filter(Boolean);
    const masterSince = new Set(
      git(["diff", "--name-only", mergeBase, baseTip]).split("\n").filter(Boolean),
    );
    fightsLater = wouldChange.filter((f) => masterSince.has(f)).length;
  }

  const prs = prsOf(r.name);
  // Commits on the branch after the newest merged PR's head: work the PR
  // never carried, so a merged PR alone does not make the branch spent.
  const mergedPrs = (prs ?? []).filter((p) => p.merged);
  const mergedPr = mergedPrs[0] ?? null; // the API lists newest first
  let afterPr = null;
  for (const p of mergedPrs) {
    // The PR's head may be gone (the branch was force-pushed after); then
    // count the branch's own commits made after the PR merged.
    let n = git(["rev-list", "--count", `${p.headSha}..${r.sha}`], { allowFail: true });
    if (typeof n !== "string") {
      n = git(["rev-list", "--count", `--since=${p.mergedAt}`, `${BASE}..${r.sha}`], { allowFail: true });
    }
    if (typeof n === "string") afterPr = afterPr === null ? Number(n) : Math.min(afterPr, Number(n));
  }
  const openPr = prs?.find((p) => p.state === "open") ?? null;
  const closedPr = prs?.find((p) => p.state === "closed" && !p.merged) ?? null;
  const superseded =
    !onMaster && !patchesOnMaster && Boolean(mergedPr || closedPr) && (conflicts || fightsLater > 0);

  const ageDays = Math.floor((NOW - r.ts * 1000) / 86400000);
  let suggest;
  let why;
  if (openPr) {
    suggest = "keep";
    why = `PR #${openPr.number} is open`;
  } else if (onMaster || patchesOnMaster) {
    suggest = "delete";
    why = merged
      ? "tip is on master"
      : patchesOnMaster
        ? "every commit has a twin on master"
        : "merging it would change nothing";
  } else if (mergedPr && superseded && afterPr === 0) {
    suggest = "delete";
    why = `PR #${mergedPr.number} merged with the tip; master has moved on over the same files`;
  } else if (mergedPr && afterPr !== null && afterPr > 0) {
    suggest = "ask Chris";
    why = `PR #${mergedPr.number} merged, then ${afterPr} more commit${afterPr === 1 ? "" : "s"} no PR carried`;
  } else if (ageDays <= RECENT_DAYS) {
    suggest = "keep";
    why = `unmerged work, last commit ${ageDays} d ago`;
  } else {
    suggest = "ask Chris";
    why = closedPr ? `PR #${closedPr.number} closed unmerged` : "unmerged work, no open PR";
  }

  return {
    branch: r.name,
    sha: r.sha.slice(0, 8),
    lastCommit: new Date(r.ts * 1000).toISOString().slice(0, 10),
    ageDays,
    subject: r.subject,
    session: sessionOf(r.sha),
    ahead,
    behind,
    merged,
    onMaster,
    patchesOnMaster,
    conflicts,
    filesNotOnMaster: wouldChange.length,
    superseded,
    commitsAfterMergedPr: afterPr,
    prs: prs === null ? null : prs.map((p) => `#${p.number} ${p.merged ? "merged" : p.state}`),
    suggest,
    why,
  };
});

if (AS_JSON) {
  console.log(JSON.stringify({ base: BASE, baseTip: baseTip.slice(0, 8), rows }, null, 2));
  process.exit(0);
}

// Markdown table cell text: escape the backslash FIRST, so the backslash
// added before each pipe is the only one that escapes anything.
const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/\|/g, "\\|");
const order = { delete: 0, "ask Chris": 1, keep: 2 };
rows.sort((a, b) => order[a.suggest] - order[b.suggest] || a.branch.localeCompare(b.branch));
const yes = (b) => (b ? "yes" : "no");
const count = (s) => rows.filter((r) => r.suggest === s).length;

const out = [];
out.push(
  `Base \`${BASE}\` at \`${baseTip.slice(0, 8)}\`. ${rows.length} branches (master and Dependabot left out): ` +
    `${count("delete")} delete, ${count("ask Chris")} ask Chris, ${count("keep")} keep.` +
    (USE_GH ? "" : " PR lookups skipped (--no-gh)."),
);
out.push("");
out.push(
  "| Branch | Suggest | Why | On master? | Superseded? | Ahead / behind | Last commit | Session | PR |",
);
out.push("|---|---|---|---|---|---|---|---|---|");
for (const r of rows) {
  const on = r.onMaster
    ? "yes"
    : r.patchesOnMaster
      ? "yes (patches)"
      : r.conflicts
        ? "no (conflicts)"
        : `no (${r.filesNotOnMaster} files)`;
  out.push(
    `| \`${r.branch}\` | **${r.suggest}** | ${esc(r.why)} | ${on} | ${yes(r.superseded)} | ${r.ahead} / ${r.behind} | ` +
      `${r.lastCommit} \`${r.sha}\` ${esc(String(r.subject).slice(0, 70))} | ${r.session ? `\`${r.session}\`` : "—"} | ` +
      `${r.prs === null ? "?" : r.prs.length ? r.prs.join(", ") : "none"} |`,
  );
}
out.push("");
out.push("Ready to run (the **delete** rows only; read the table first):");
out.push("");
out.push("```bash");
for (const r of rows.filter((x) => x.suggest === "delete")) out.push(`git push origin --delete ${r.branch}`);
out.push("```");
console.log(out.join("\n"));
