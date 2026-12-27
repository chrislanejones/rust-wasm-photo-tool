// app/src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App";
import { Analytics } from "@vercel/analytics/react";
import { initAnalytics } from "@/lib/analytics";
import { ConvexClerkProvider } from "@/components/ConvexClerkProvider";
import { setupServiceWorker } from "@/lib/pwa/swBoot";
import { holdInstallPrompt } from "@/lib/pwa/installPrompt";
import "./styles.css";
import { languageReady } from "@/lib/language";
import { installGpuBlurSelfTest } from "@/lib/webgpu/selfTest";
import { webgpuEnabled } from "@/lib/webgpu/detect";
import {
  installContentAudit,
  installArchiveCorruptionAudit,
  installRotatedTextAudit,
} from "@/lib/contentAuditInstall";
import { installSaveGuardProbe } from "@/lib/engineDocument";
import { applyBetaFromUrl } from "@/lib/beta";
import { captureInviteFromUrl } from "@/features/pair/invite";
import { hydrateInstalledPlugins } from "@/lib/plugins/state";
import { installUploadBudgetProbe } from "@/lib/uploadBudget";
import { installDroppedRejectionHandler } from "@/lib/engine/superseded";
import { primeRustExif } from "@/lib/exif/rust";
import { installActivityFetchTracker } from "@/lib/activity";

// Every request on the page feeds the status bar's loading indicator
// (lib/activity). Installed before anything else can fetch.
installActivityFetchTracker();

// `?beta=<id>` — an invite link opting this DEVICE into an experiment. Applied
// BEFORE anything reads a beta key (the WebGPU gate below is one), and before
// React renders, so a link works on the first paint rather than the second.
// See lib/beta.ts: it writes the same localStorage keys the features already
// read, then takes the parameter out of the URL.
applyBetaFromUrl();

// `#/pair/<secret>` — a phone opened from the computer's pairing QR code
// (ADR-105). Taken out of the address bar HERE, before the router, GA4's
// page_view and Vercel Analytics read the URL, so the secret stays in memory
// only. See features/pair/invite.ts.
captureInviteFromUrl();

// The plugins this device has added (Settings → Plugins) come out of
// IndexedDB once, here, so the Download dialog's picker has them on the first
// open rather than the second. Async and off the render path; a pane that
// mounts before this resolves subscribes and fills when it does.
void hydrateInstalledPlugins();

// GPU blur correctness harness (Phase 0, ADR-030). Installs a
// `window.__ihGpuBlurSelfTest()` that compares the WGSL blur against the CPU
// oracle. There is no WebGPU in jsdom, so a browser is the only honest place to
// run it. Attached in dev, or in any build with `ih_webgpu` switched on — it
// only defines a function, it never touches a pixel on its own.
// Same gate installs `window.__ihContentAudit()` — the read-only IndexedDB
// reachability audit, which likewise only defines a function.
if (import.meta.env.DEV || webgpuEnabled()) {
  installGpuBlurSelfTest();
  installContentAudit();
}

// `window.__ihSaveGuard()` — the archive-ownership guard's decision tally.
// Deliberately NOT behind the gate above: the re-measure that decides whether
// the guard works at all runs against a PRODUCTION build, and the guard's
// failure mode is being inert (allowing everything because ownership is
// unknown), which is invisible without these counts. Chris also needs it to
// check his own production profile. It defines a function that reads three
// integers and a string — no side effects, no cost.
installSaveGuardProbe();

// `window.__ihArchiveCorruptionAudit()` — read-only detection of archives that
// hold another photo's canvas. Ungated for the same reason: the archives worth
// checking are the ones on a real production profile, written by builds that
// shipped before the ownership guard existed. It reports and never repairs.
installArchiveCorruptionAudit();

// `window.__ihRotatedTextAudit()` — counts STORED rotated text annotations, the
// number ADR-050's migration go/no-go depends on. Ungated for the same reason
// as the line above: the archive worth counting is a real production profile,
// and this was first written behind the DEV gate, where it would have been
// present everywhere except there. Read-only, and it refuses to open the
// archive database at all unless `indexedDB.databases()` already lists it.
installRotatedTextAudit();

// `window.__ihUploadBudget()` — the cloud-upload rate limiter's state. Ungated
// for the same reason as the others: a limiter nobody can observe is
// indistinguishable from a broken one, and the runaway it guards against
// happens in production, not in dev.
installUploadBudgetProbe();
// A superseded engine request is "dropped", never an unhandled rejection (Plan C §3).
installDroppedRejectionHandler();
// Beta: load the engine's EXIF functions in the background (no-op unless on).
void primeRustExif();

// The browser's install dialog, held until someone asks for it (ADR-123).
holdInstallPrompt();

// No-op (statically eliminated) unless the build ran with VITE_ENABLE_SW set
// — the service worker ships dark. See vite.config.ts + lib/pwa/swBoot.ts.
setupServiceWorker();

// Google Analytics 4 (G-NVVF53KKNK). Injects its own loader — no inline script,
// so the CSP needs an origin rather than a second hand-maintained hash. See
// lib/analytics.ts for why this sits alongside @vercel/analytics rather than
// replacing it.
initAnalytics();

// Vercel Web Analytics. Mounted OUTSIDE ConvexClerkProvider on purpose: demo
// mode is the default path and must never depend on auth, so the pageview
// counter cannot sit inside a provider that goes inert when Clerk/Convex are
// absent. In production the script and its beacon are both same-origin
// (`/_vercel/insights/script.js` and `/_vercel/insights/event`), which is why
// the CSP needed no new origin — but see vercel.json: the SPA catch-all
// rewrite had to stop swallowing `/_vercel/*` first, or the script tag
// silently loads index.html and reports nothing.
// After the language: at once in English, else when its dictionary has loaded.
void languageReady.then(() => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <ConvexClerkProvider>
        <App />
      </ConvexClerkProvider>
      <Analytics />
    </React.StrictMode>,
  );
});
