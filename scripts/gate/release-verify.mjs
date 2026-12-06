#!/usr/bin/env node
// Did THIS commit pass full CI? (release-guard.yml, `pnpm release:check`)
//
//   node scripts/gate/release-verify.mjs [--sha <sha>] [--wait <minutes>]
//
// Passes only when a CI run triggered by a PUSH of exactly <sha> concluded
// success. A push run is always the full lane (ci.yml forces it), so this is
// "every check, on the commit being released". A nightly of an older commit,
// or a pull-request run of a merge preview, never counts. With --wait, an
// in-progress run is polled until it finishes or the time runs out.
import { execFileSync } from "node:child_process";
import { ROOT, git } from "./fingerprint.mjs";

const args = process.argv.slice(2);
const val = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const sha = val("--sha") || git(["rev-parse", "HEAD"]).trim();
const waitMin = Number(val("--wait") ?? 0);
const repo =
  process.env.GH_REPO ??
  git(["config", "--get", "remote.origin.url"])
    .trim()
    .replace(/^.*github\.com[:/]/, "")
    .replace(/\.git$/, "");

function runs() {
  try {
    const out = execFileSync(
      "gh",
      ["api", `repos/${repo}/actions/workflows/ci.yml/runs?head_sha=${sha}&event=push&per_page=20`, "--jq", ".workflow_runs[] | [.id, .status, .conclusion // \"\", .html_url] | @tsv"],
      { cwd: ROOT, encoding: "utf8" },
    );
    return out.trim().split("\n").filter(Boolean).map((l) => {
      const [id, status, conclusion, url] = l.split("\t");
      return { id, status, conclusion, url };
    });
  } catch (e) {
    console.error(`✗ could not ask GitHub about ${sha.slice(0, 8)} (gh api failed): ${String(e.message).split("\n")[0]}`);
    console.error("  release:check needs the GitHub CLI signed in (gh auth login), and the commit pushed.");
    process.exit(1);
  }
}

const deadline = Date.now() + waitMin * 60_000;
for (;;) {
  const rs = runs();
  const ok = rs.find((r) => r.status === "completed" && r.conclusion === "success");
  if (ok) {
    console.log(`✓ ${sha.slice(0, 8)} passed full CI on its own push run: ${ok.url}`);
    process.exit(0);
  }
  const pending = rs.find((r) => r.status !== "completed");
  if (pending && Date.now() < deadline) {
    console.log(`… CI for ${sha.slice(0, 8)} is ${pending.status} (${pending.url}); checking again in 60 s`);
    await new Promise((r) => setTimeout(r, 60_000));
    continue;
  }
  if (pending) console.error(`✗ CI for ${sha.slice(0, 8)} has not finished: ${pending.url}`);
  else if (rs.length) console.error(`✗ CI for ${sha.slice(0, 8)} did not pass: ${rs.map((r) => `${r.conclusion} ${r.url}`).join(", ")}`);
  else console.error(`✗ no push-triggered CI run exists for ${sha.slice(0, 8)}. Release only commits that were pushed to master and passed CI.`);
  process.exit(1);
}
