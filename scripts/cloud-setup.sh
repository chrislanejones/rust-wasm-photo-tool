#!/usr/bin/env bash
# One command for a fresh Claude Code cloud box (or a laptop): the four things
# every cloud morning lost 30–60 minutes to, each done only if it isn't
# already. Safe to run twice; the second run says it changed nothing.
#
#   bash scripts/cloud-setup.sh            # do what's missing
#   bash scripts/cloud-setup.sh --dry-run  # say what it would do, change nothing
#
# Run with `bash`, not `./`: core.fileMode is false here, so the exec bit
# isn't committed (see the guardrails note on push-all-remotes.sh).
#
# What it does, in order (from the 11-26 and 11-28 day logs):
#   1. git fetch origin master, and print origin/master. A fresh clone's local
#      `master` was eight releases stale on 11-28.
#   2. pnpm install, only if node_modules is missing.
#   3. wasm-pack at the pinned version (scripts/build-wasm.sh), if missing.
#   4. binaryen (wasm-opt) at the pinned version, into the folder build-wasm.sh
#      already searches, if wasm-pack's own download can't get it (its
#      downloader doesn't use the cloud proxy's CA; curl does).
#   5. Playwright: if the Chromium build the repo's Playwright wants isn't
#      installed but another one is, a PLAYWRIGHT_BROWSERS_PATH folder that
#      links the wanted name to the installed build, and the export line.
#   6. pkg/: built from THIS checkout's engine source, unless it already was.
#      Prints its size and sha256 either way.
#   7. Preflight: origin/master's production deployment (queried by ?sha=,
#      since Vercel renamed the environment and ?environment=Production returns
#      a September record) and its CI runs. Read-only.
set -uo pipefail

DRY=0
case "${1:-}" in
  --dry-run|-n) DRY=1 ;;
  "") ;;
  -h|--help) sed -n '2,27p' "$0"; exit 0 ;;
  *) echo "unknown option: $1 (try --dry-run)" >&2; exit 2 ;;
esac

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

# The pins live in build-wasm.sh; read them, don't copy them.
WASM_PACK_VERSION="$(sed -n 's/^WASM_PACK_VERSION="\(.*\)"/\1/p' scripts/build-wasm.sh)"
WASM_OPT_VERSION="$(sed -n 's/^WASM_OPT_VERSION="\(.*\)"/\1/p' scripts/build-wasm.sh)"
WASM_CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/.wasm-pack"
BINARYEN_DIR="$WASM_CACHE/wasm-opt-manual$WASM_OPT_VERSION"
PW_SHIM="${XDG_CACHE_HOME:-$HOME/.cache}/ih-playwright-browsers"
STAMP="pkg/.cloud-setup-source"

changed=0
problems=0
say()  { printf '%s\n' "$*"; }
if [ -t 1 ]; then G=$'\033[32m' Y=$'\033[33m' R=$'\033[31m' N=$'\033[0m'; else G="" Y="" R="" N=""; fi
ok()   { printf '  %sok%s    %s\n' "$G" "$N" "$*"; }
todo() { printf '  %sdo%s    %s\n' "$Y" "$N" "$*"; }
warn() { printf '  %s!!%s    %s\n' "$R" "$N" "$*"; problems=$((problems + 1)); }
# run <description> <command...>: does it (or, with --dry-run, only says so;
# the description is what a dry run prints, so it names the real command).
run() {
  local what="$1"; shift
  todo "$what"
  changed=$((changed + 1))
  [ "$DRY" = 1 ] && return 0
  "$@"
}

say "cloud-setup in $ROOT$([ "$DRY" = 1 ] && echo ' (dry run)')"

# ── 1. origin/master ─────────────────────────────────────────────────────────
say "1. origin/master"
if [ "$DRY" = 1 ]; then
  todo "git fetch origin master (a fetch is never 'already done')"
else
  git fetch -q origin master || warn "git fetch origin master failed"
fi
om="$(git rev-parse --short origin/master 2>/dev/null || echo '?')"
ok "origin/master = $om ($(git log -1 --format='%s' origin/master 2>/dev/null | cut -c1-70))"
lm="$(git rev-parse --short master 2>/dev/null || echo 'none')"
if [ "$lm" != "none" ] && [ "$lm" != "$om" ]; then
  behind="$(git rev-list --count master..origin/master 2>/dev/null || echo '?')"
  say "        note: local master is $lm, $behind behind origin/master. Branch from origin/master."
fi

# ── 2. node_modules ──────────────────────────────────────────────────────────
say "2. pnpm install"
if [ -d node_modules ] && [ -d app/node_modules ]; then
  ok "node_modules present"
else
  run "pnpm install --frozen-lockfile" pnpm install --frozen-lockfile || warn "pnpm install failed"
fi

# ── 3. wasm-pack ─────────────────────────────────────────────────────────────
say "3. wasm-pack $WASM_PACK_VERSION"
have_wp="$(wasm-pack --version 2>/dev/null | awk '{print $2}')"
if [ "$have_wp" = "$WASM_PACK_VERSION" ]; then
  ok "wasm-pack $have_wp"
elif [ -n "$have_wp" ]; then
  warn "wasm-pack is $have_wp, pinned is $WASM_PACK_VERSION. Not replacing it here; fix: cargo install wasm-pack --version $WASM_PACK_VERSION --locked --force"
else
  run "cargo install wasm-pack --version $WASM_PACK_VERSION --locked (about 4 min)" \
    cargo install wasm-pack --version "$WASM_PACK_VERSION" --locked || warn "cargo install wasm-pack failed"
fi

# ── 4. binaryen ──────────────────────────────────────────────────────────────
say "4. binaryen $WASM_OPT_VERSION (wasm-opt)"
found_wo=""
for cand in "$WASM_CACHE"/wasm-opt-*/bin/wasm-opt; do
  [ -x "$cand" ] || continue
  v="$("$cand" --version 2>/dev/null | grep -oE 'version [0-9]+' | awk '{print $2}')"
  if [ "$v" = "$WASM_OPT_VERSION" ]; then found_wo="$cand"; break; fi
done
if [ -n "$found_wo" ]; then
  ok "wasm-opt $WASM_OPT_VERSION cached at $found_wo"
else
  url="https://github.com/WebAssembly/binaryen/releases/download/version_${WASM_OPT_VERSION}/binaryen-version_${WASM_OPT_VERSION}-x86_64-linux.tar.gz"
  fetch_binaryen() {
    mkdir -p "$BINARYEN_DIR" &&
      curl -fsSL "$url" | tar -xz -C "$BINARYEN_DIR" --strip-components=1 &&
      "$BINARYEN_DIR/bin/wasm-opt" --version
  }
  run "curl binaryen $WASM_OPT_VERSION from GitHub into $BINARYEN_DIR (curl uses the proxy CA)" fetch_binaryen \
    || warn "binaryen download failed; wasm-pack will try its own (which fails behind the cloud proxy)"
fi

# ── 5. Playwright's Chromium ─────────────────────────────────────────────────
say "5. Playwright Chromium"
want="$(node -e '
  const fs = require("fs"), path = require("path");
  try {
    const t = fs.realpathSync("node_modules/@playwright/test");
    const pw = fs.realpathSync(path.join(t, "..", "..", "playwright"));
    const core = fs.realpathSync(path.join(pw, "..", "playwright-core"));
    const b = JSON.parse(fs.readFileSync(path.join(core, "browsers.json"), "utf8"));
    const r = b.browsers.find((x) => x.name === "chromium-headless-shell") || b.browsers.find((x) => x.name === "chromium");
    process.stdout.write(String(r.revision));
  } catch { process.stdout.write(""); }
' 2>/dev/null)"
pw_home="${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}"
if [ -z "$want" ] && [ "$DRY" = 1 ] && [ ! -d node_modules ]; then
  todo "checked after pnpm install (step 2), which a dry run doesn't do"
elif [ -z "$want" ]; then
  warn "can't read the Chromium revision the repo's Playwright wants (node_modules missing?)"
elif [ -d "$pw_home/chromium_headless_shell-$want" ] || [ -d "$pw_home/chromium-$want" ]; then
  ok "chromium $want installed in $pw_home"
  [ "$pw_home" = "$PW_SHIM" ] && say "        (that's this script's shim folder; keep the export below in your shell)"
else
  base="$HOME/.cache/ms-playwright"
  have="$(find "$base" -maxdepth 1 -name 'chromium_headless_shell-*' -printf '%f\n' 2>/dev/null | sed 's/.*-//' | sort -n | tail -1)"
  if [ -z "$have" ]; then
    warn "no Chromium installed at all; run: pnpm exec playwright install chromium"
  else
    make_shim() {
      mkdir -p "$PW_SHIM" || return 1
      local e name
      for e in "$base"/*; do
        name="$(basename "$e")"
        [ -e "$PW_SHIM/$name" ] || ln -s "$e" "$PW_SHIM/$name"
      done
      for kind in chromium chromium_headless_shell; do
        [ -e "$PW_SHIM/$kind-$want" ] || [ ! -d "$base/$kind-$have" ] || ln -s "$base/$kind-$have" "$PW_SHIM/$kind-$want"
      done
    }
    if [ -e "$PW_SHIM/chromium_headless_shell-$want" ]; then
      ok "shim already links chromium $want -> $have in $PW_SHIM"
    else
      run "ln -s: chromium $want -> installed $have, in $PW_SHIM" make_shim || warn "couldn't make $PW_SHIM"
    fi
    say "        Playwright wants $want, the box has $have. Before playwright, run:"
    say "          export PLAYWRIGHT_BROWSERS_PATH=$PW_SHIM"
  fi
fi

# ── 6. pkg/ from this checkout's engine source ───────────────────────────────
say "6. pkg/ (the wasm engine)"
source_id() {
  # The committed engine source, plus a flag if it has uncommitted edits.
  local tree dirty
  tree="$(git rev-parse HEAD:src 2>/dev/null)-$(git hash-object Cargo.toml Cargo.lock 2>/dev/null | tr '\n' '-')${IH_WASM_FEATURES-tiles,patchmatch}"
  dirty="$(git status --porcelain -- src Cargo.toml Cargo.lock 2>/dev/null | head -1)"
  [ -n "$dirty" ] && tree="$tree-dirty-$(date +%s)"
  printf '%s' "$tree"
}
sid="$(source_id)"
if [ -f pkg/stamp_tool_bg.wasm ] && [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$sid" ]; then
  ok "pkg/ was built from this checkout's engine source"
else
  reason="missing"
  [ -f pkg/stamp_tool_bg.wasm ] && reason="built from other source (or by hand)"
  build_pkg() { pnpm run build:wasm && printf '%s' "$sid" > "$STAMP"; }
  run "pnpm run build:wasm (pkg/ $reason)" build_pkg || warn "build:wasm failed"
fi
if [ -f pkg/stamp_tool_bg.wasm ]; then
  say "        pkg/stamp_tool_bg.wasm: $(wc -c < pkg/stamp_tool_bg.wasm | tr -d ' ') B, sha256 $(sha256sum pkg/stamp_tool_bg.wasm | cut -c1-16)…"
fi

# ── 7. preflight (read-only) ─────────────────────────────────────────────────
say "7. preflight for origin/master"
sha="$(git rev-parse origin/master 2>/dev/null)"
if ! command -v gh >/dev/null; then
  warn "gh not installed; can't check the deployment or CI"
elif [ -n "$sha" ]; then
  repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner 2>/dev/null)"
  if [ -z "$repo" ]; then
    warn "gh can't see the repo (not logged in?)"
  else
    deps="$(gh api "repos/$repo/deployments?sha=$sha" --jq '.[] | "\(.id)\t\(.environment)"' 2>/dev/null)"
    if [ -z "$deps" ]; then
      warn "no deployment for ${sha:0:7} yet (or the API is unreachable)"
    else
      while IFS=$'\t' read -r id env; do
        st="$(gh api "repos/$repo/deployments/$id/statuses" --jq '.[0].state' 2>/dev/null)"
        if [ "$st" = "success" ]; then ok "$env: $st"; else warn "$env: ${st:-unknown}"; fi
      done <<< "$deps"
    fi
    runs="$(gh run list --commit "$sha" --json name,conclusion,status --jq '.[] | "\(.name)\t\(.status)\t\(.conclusion)"' 2>/dev/null)"
    if [ -z "$runs" ]; then
      warn "no CI runs found for ${sha:0:7}"
    else
      while IFS=$'\t' read -r name status concl; do
        if [ "$concl" = "success" ]; then ok "CI $name: $concl"; else warn "CI $name: $status ${concl}"; fi
      done <<< "$runs"
    fi
  fi
fi

# ── summary ──────────────────────────────────────────────────────────────────
say ""
if [ "$DRY" = 1 ]; then
  say "Dry run: would change $changed thing(s); $problems problem(s) seen."
elif [ "$changed" = 0 ]; then
  say "Changed nothing: everything was already in place. $problems problem(s) seen."
else
  say "Changed $changed thing(s). $problems problem(s) seen. Run it again to confirm it changes nothing."
fi
[ "$problems" = 0 ]
