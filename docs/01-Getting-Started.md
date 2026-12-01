# 1. Getting Started

[Contents](README.md) · [2. Architecture →](02-Architecture.md)

> See also: [Architecture](02-Architecture.md) · [File Map](03-File-Map.md) · [Keyboard Shortcuts](05-Keyboard-Shortcuts.md) · [Change Summary](Change-summary.md).

This is a **single pnpm workspace** (`app` + `marketing`) with shared dependency
versions declared in the `pnpm-workspace.yaml` catalog — so install once at the
root and run either package from there:

```bash
cd rust-wasm-photo-tool

# Build the WASM module (consumed by the app via a Vite alias → ./pkg)
pnpm build:wasm        # wasm-pack build --target web --out-dir pkg

# Install the whole workspace (resolves the catalog: deps)
pnpm install

# Start the editor app
pnpm dev               # → pnpm --filter stamp-tool dev

# Start the marketing site
pnpm dev:marketing     # → pnpm --filter photo-horse-marketing dev
```

**Deploying:** the **marketing site** deploys on **Vercel** with its **Root Directory set to `marketing/`** — Vercel reads `marketing/vercel.json` (`pnpm install` + `pnpm build`, output `dist`); pnpm resolves the workspace `catalog:` from the repo root. The **editor app** deploys on **Vercel** from the repo (git) root — the root `vercel.json` installs Rust + `wasm-pack`, builds the app, and publishes `www-dist` to **edit.imagehorse.app** (since v8.76). Netlify still builds the same tree from `netlify.toml` and is kept as the rollback path, so both hosts are live and only one is canonical.

## In Claude Code cloud (or any fresh clone)

A fresh cloud box is missing the same four things every time, and each cost a
morning 30 to 60 minutes. One script does all of them, and only the ones that
aren't done yet, so it's safe to run twice and safe on a laptop:

```bash
bash scripts/cloud-setup.sh            # do what's missing
bash scripts/cloud-setup.sh --dry-run  # say what it would do, change nothing
```

| Step | Why |
|---|---|
| `git fetch origin master`, print `origin/master` | A fresh clone's local `master` was eight releases stale (11-28). Branch from `origin/master` |
| `pnpm install`, if `node_modules` is missing | |
| `wasm-pack` at the pin in `scripts/build-wasm.sh`, if missing | `cargo install --locked`, about 4 min |
| binaryen at the pin, into `~/.cache/.wasm-pack/wasm-opt-manual<version>/`, if no cached one | wasm-pack's own download doesn't use the cloud proxy's CA, and a failed fetch leaves an unoptimized `pkg/`. `curl` does use it, and `build-wasm.sh` already searches that folder |
| A `PLAYWRIGHT_BROWSERS_PATH` folder, only if the Chromium build the repo's Playwright wants isn't installed | The box had 1243 and the repo wanted 1255 (11-28). The folder links the wanted name to the installed build; the script prints the `export` line to paste |
| `pnpm run build:wasm`, unless `pkg/` was already built from this checkout's engine source | A `pkg/` from another branch failed a PR's first run (11-28). Prints the size and sha256 |
| Preflight: `origin/master`'s production deployment and CI runs | Read-only. Queries `deployments?sha=`, not `?environment=Production` (see [12. Deploying](12-Deploying.md#checking-a-deployment-from-the-api)) |

It ends with "Changed nothing" on a box that's already set up, and exits
non-zero if it saw a problem it couldn't fix (each one is printed with `!!`).

## With Convex

```bash
# In a separate terminal from the app/ directory
pnpm exec convex dev
```

Set up `app/.env.local` (never committed — see `.gitignore`):

```
VITE_CONVEX_URL=https://your-deployment.convex.cloud
VITE_CLERK_PUBLISHABLE_KEY=pk_...
```

---

[Contents](README.md) · [2. Architecture →](02-Architecture.md)
