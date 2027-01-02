// The one place that knows every runtime feature flag.
//
// Until now the seven `ih_*` switches were documented only in the comment at
// the top of whichever module read them, so "what flags exist and what am I
// running with?" had no answer short of grepping. This registry is that answer,
// and the Diagnostics Window renders it.
//
// IT DOES NOT REIMPLEMENT THE READS. Each entry points at the module's own
// exported predicate, so the panel cannot disagree with the behavior — a
// second copy of `getItem(...) !== "0"` here would be a new source of truth
// that silently drifts, which is the exact failure this repo keeps hitting.
// Adding a flag means adding a row here; the compiler will not force you, so
// this comment is the only guard.
//
// Two shapes exist and the difference matters when reading the panel:
//
//   • KILL SWITCH  — default ON, `"0"` disables. Used for things that shipped
//     and are now load-bearing; the switch exists so one profile can turn a
//     suspect subsystem off without a deploy.
//   • OPT-IN       — default OFF, `"1"` enables. Used for things that have not
//     earned trust yet.
//
// None of these is a user preference. The KILL switches exist so one profile
// can turn a suspect subsystem off. They DO have a surface now: Settings ›
// Feature Flags lists every row here with Disable / Enable (FeatureFlagsPanel,
// moved there from Diagnostics on 10-14-2026). This comment said they had no
// Settings UI on purpose until 12-05; docs/Feature-Flags.md is the inventory.
//
// The OPT-IN ones do have a surface now — Settings › Beta (ADR-064), the ring
// of invited people who see a thing before everyone. An opt-in entry carries
// its `beta` block below and NOTHING ELSE MOVES: the key, and the module's own
// predicate, stay here, so the pane cannot drift from the behavior the way a
// second registry would. `lib/beta.ts` reads this list and never names a key.
//
// Every one of these still needs a reload to take full effect — the reads
// happen at module init or on paths that have already run.

import { t } from "@/lib/i18n";
import { isWebBudgetEnabled } from "@/lib/webPerf";
import { isExifRustEnabled } from "@/lib/exif/rust";
import { isHistoryForksEnabled } from "@/lib/historyForks";
import { isHeicImportEnabled } from "@/lib/heicImport";
import { isOplogPersistenceEnabled } from "@/lib/oplogPersistence";
import { isOplogUndoEnabled } from "@/lib/tilesFlush";
import { isPatchmatchEnabled } from "@/lib/patchmatch";
import { isSelectionBoolEnabled } from "@/lib/selectionBool";
import { isSmartEdgeEnabled } from "@/lib/smartEdge";
import { isUploadRetryEnabled } from "@/lib/uploadBudget";
import { webgpuEnabled } from "@/lib/webgpu/detect";
import { engineWorkerEnabled } from "@/lib/engine/port";
import { isServiceWorkerOn } from "@/lib/pwa/swSwitch";

type FlagKind = "kill" | "optin";

/** What Settings › Beta shows for an opt-in flag. Its presence is what puts a
 *  flag in the ring; a flag without it is DevTools-only. The key and the read
 *  stay on the FeatureFlag itself — see the header. */
export interface BetaListing {
  /** URL-safe id, the spelling that goes in `?beta=`. */
  id: string;
  /** The name a person outside this repo would use. `label` above is the
   *  developer's name for the same thing, and the Diagnostics panel shows it. */
  label: string;
  /** One sentence: what it does, and what is unfinished about it. */
  blurb: string;
}

export interface FeatureFlag {
  /** The localStorage key, exactly as you would type it in DevTools. */
  key: string;
  label: string;
  kind: FlagKind;
  /** The module's OWN predicate — never a reimplementation. */
  isOn: () => boolean;
  /** One line: what turning this off (kill) or on (opt-in) actually does. */
  effect: string;
  /** Where it is read, so the panel can send you to the source. */
  source: string;
  /** Present ⇒ this opt-in is offered in Settings › Beta. Kill switches never
   *  carry one: turning a shipped subsystem off is not a beta feature. */
  beta?: BetaListing;
}

export const FEATURE_FLAGS: FeatureFlag[] = [
  {
    key: "ih_mcp_connector",
    label: "MCP Connections preview",
    kind: "optin",
    isOn: () => rawFlagValue("ih_mcp_connector") === "1",
    effect: "Shows the Connections setup preview. Does not authorize account access: the server side is built and switched off (MCP_ENDPOINT_ENABLED, ADR-095).",
    source: "components/ConnectionsPane.tsx",
    beta: {
      id: "mcp-connector",
      get label() {
        return t("files.beta.connections.label");
      },
      get blurb() {
        return t("files.beta.connections.blurb");
      },
    },
  },
  {
    key: "ih_share_trash",
    label: "Trash for share links",
    kind: "optin",
    isOn: () => rawFlagValue("ih_share_trash") === "1",
    effect:
      "Settings › Shared: Delete moves a link to a Trash (free 7 days, paid 30) where it can be restored. Off keeps Delete immediate. The trash is on the server, so it needs sign-in (ADR-101).",
    source: "components/ShareTrash.tsx",
    beta: {
      id: "trash",
      get label() {
        return t("files.beta.trash.label");
      },
      get blurb() {
        return t("files.beta.trash.blurb");
      },
    },
  },
  {
    key: "ih_transfer",
    label: "Send photos from your phone",
    kind: "optin",
    isOn: () => rawFlagValue("ih_transfer") === "1",
    effect:
      "Phone: Settings gains Send to computer. Editor: the gallery shows an Inbox when photos are waiting. Both need sign-in and the online switch on that device; files wait 7 days (ADR-102).",
    source: "features/transfer/",
    beta: {
      id: "transfer",
      get label() {
        return t("files.beta.transfer.label");
      },
      get blurb() {
        return t("files.beta.transfer.blurb");
      },
    },
  },
  {
    key: "ih_pair",
    label: "Pair a phone",
    kind: "optin",
    isOn: () => rawFlagValue("ih_pair") === "1",
    effect:
      "Editor: the gallery gets Pair a phone, a QR code that connects a phone straight to this browser (WebRTC). The server only introduces the two; no account needed. Once paired, Send to phone and the phone's send move photos both ways over the data channel, never through the server. Off while everything stays in the browser (ADR-105).",
    source: "features/pair/",
    beta: {
      id: "pair",
      get label() {
        return t("files.beta.pair.label");
      },
      get blurb() {
        return t("files.beta.pair.blurb");
      },
    },
  },
  {
    key: "ih_oplog_undo",
    label: "Op-log undo",
    kind: "kill",
    isOn: isOplogUndoEnabled,
    effect: "Undo/redo replays the op log instead of snapshots. Recording happens either way; a hash mismatch already falls back on its own (ADR-013).",
    source: "lib/tilesFlush.ts",
  },
  {
    key: "ih_oplog_persist",
    label: "Op-log persistence",
    kind: "kill",
    isOn: isOplogPersistenceEnabled,
    effect: "Persists the op log to IndexedDB. Off makes the module inert and the older persistence carries everything (ADR-017).",
    source: "lib/oplogPersistence.ts",
  },
  {
    key: "ih_patchmatch",
    label: "Magic Eraser (PatchMatch)",
    kind: "kill",
    isOn: isPatchmatchEnabled,
    effect: "Remove Object. Off hides the feature entirely rather than failing at the call — also the fallback when an older cached wasm lacks the export.",
    source: "lib/patchmatch.ts",
  },
  {
    key: "ih_selection_bool",
    label: "Selection booleans",
    kind: "kill",
    isOn: isSelectionBoolEnabled,
    effect: "Add/subtract/intersect when combining selections. Off means each new selection replaces the last.",
    source: "lib/selectionBool.ts",
  },
  {
    key: "ih_upload_retry",
    label: "Deferred upload retry",
    kind: "kill",
    isOn: isUploadRetryEnabled,
    effect:
      "Re-attempts a cloud upload the rate limiter denied, once, after the interval expires. Off restores v7.67 behavior: a denied upload is skipped and never retried. The local copy is written either way, so this only affects cloud freshness.",
    source: "lib/uploadBudget.ts",
  },
  {
    key: "ih_smart_edge",
    label: "Smart Brush (edge-aware)",
    kind: "optin",
    isOn: isSmartEdgeEnabled,
    effect: "Edge-aware brush snapping. Kernels are tested and wired but the FEEL has never been signed off on a real canvas (ADR-014).",
    source: "lib/smartEdge.ts",
    beta: {
      id: "smart-brush",
      get label() {
        return t("files.beta.smartBrush.label");
      },
      get blurb() {
        return t("files.beta.smartBrush.blurb");
      },
    },
  },
  {
    key: "ih_exif_rust",
    label: "EXIF in Rust (PR #240)",
    kind: "optin",
    isOn: isExifRustEnabled,
    effect: "EXIF read / strip / transplant runs the Rust port (src/exif.rs) beside the TypeScript one; when they agree byte for byte the Rust bytes are used, when they differ the TypeScript bytes are used and the mismatch goes to Diagnostics.",
    source: "lib/exif/rust.ts",
    beta: {
      id: "exif-rust",
      get label() {
        return t("files.beta.photoInfo.label");
      },
      get blurb() {
        return t("files.beta.photoInfo.blurb");
      },
    },
  },
  {
    key: "ih_web_budget",
    label: "PageSpeed budget (PR #289)",
    kind: "optin",
    isOn: isWebBudgetEnabled,
    effect: "Auto Compress aims for each photo's own budget (width × height ÷ 6 bytes, Lighthouse's rule, kept between 28 KB and 1 MB) instead of a flat 200 KB. Resize & Compress shows Image weight against Google's limit for everyone since 10-07, so this switch no longer changes that panel. The never-grows guard is on for everyone either way.",
    source: "lib/webPerf.ts",
    beta: {
      id: "pagespeed-budget",
      get label() {
        return t("files.beta.pageSpeed.label");
      },
      get blurb() {
        return t("files.beta.pageSpeed.blurb");
      },
    },
  },
  {
    key: "ih_history_forks",
    label: "History forks (ADR-086)",
    kind: "optin",
    isOn: isHistoryForksEnabled,
    effect: "An edit after an undo keeps the undone steps as a branch (src/history.rs) instead of clearing them, listed under History in Review. Branches share the 512 MB undo budget and are dropped before any undo step, so on big photos they rarely survive. Branches are saved with the photo and come back after a reload (v10.7, ADR-113). Off clears redo exactly as before.",
    source: "lib/historyForks.ts",
    beta: {
      id: "history-forks",
      get label() {
        return t("files.beta.branches.label");
      },
      get blurb() {
        return t("files.beta.branches.blurb");
      },
    },
  },
  {
    key: "ih_heic_import",
    label: "HEIC import (ADR-087)",
    kind: "optin",
    isOn: isHeicImportEnabled,
    effect: "A .heic/.heif/.hif is decoded by libheif (LGPL-3.0, WASM) in the codec worker and re-encoded to WebP at the import boundary, EXIF carried over with Orientation reset to 1. libheif is a ~2 MB chunk fetched the first time a HEIC arrives, never otherwise. Safari decodes natively and skips it. Off: a .heic is filtered out or fails to decode exactly as before, and libheif is never requested.",
    source: "lib/heicImport.ts",
    beta: {
      id: "heic-import",
      get label() {
        return t("files.beta.heic.label");
      },
      get blurb() {
        return t("files.beta.heic.blurb");
      },
    },
  },
  {
    key: "ih_service_worker",
    label: "Service worker (ADR-130)",
    kind: "optin",
    isOn: isServiceWorkerOn,
    effect: "Registers /sw.js, which keeps the app's own files on this device so it opens with no connection, and lets a new build take over when the app opens with no photo and no other tab. Never caches photos, sign-in or server answers. Off: nothing is registered, and a worker left from before is removed on the next load.",
    source: "lib/pwa/swClient.ts",
    beta: {
      id: "service-worker",
      get label() {
        return t("files.beta.offline.label");
      },
      get blurb() {
        return t("files.beta.offline.blurb");
      },
    },
  },
  {
    key: "ih_engine_worker",
    label: "Engine in a Worker (ADR-024)",
    kind: "kill",
    isOn: engineWorkerEnabled,
    effect: "The engine runs on a background thread and draws the photo from there — heavy operations no longer block the interface (measured: 129–137 ms of blocking per sharpen down to 0). Off falls back to the main-thread engine: slower under load, never wrong. Takes effect on the next load, like every kill switch here.",
    source: "lib/engine/port.ts",
  },
  {
    key: "ih_webgpu",
    label: "WebGPU (Phase 0)",
    kind: "optin",
    isOn: webgpuEnabled,
    // ⚠️ This line said "no pixel in the app goes near the GPU yet" until
    // 09-22-2026. It had been true, and stopped being true when the whole-image
    // blur grew its GPU path in `useTransforms.ts` — the registry's own comment
    // asks for a row per flag and cannot notice a row going stale.
    effect: "Whole-image blur runs through WebGPU when the adapter is real hardware, and falls back to the CPU on any failure (useTransforms.ts, ADR-030). Also attaches the correctness harness, window.__ihGpuBlurSelfTest(). The effects BRUSH is always CPU — its dabs are below the transfer floor.",
    source: "lib/webgpu/detect.ts",
    beta: {
      id: "gpu-blur",
      get label() {
        return t("files.beta.gpuBlur.label");
      },
      get blurb() {
        return t("files.beta.gpuBlur.blurb");
      },
    },
  },
];

/** Raw stored value, or null when the key was never set. */
export function rawFlagValue(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Is this flag at its shipped default, or has this profile overridden it? */
export function isOverridden(flag: FeatureFlag): boolean {
  const raw = rawFlagValue(flag.key);
  if (raw === null) return false;
  return flag.kind === "kill" ? raw === "0" : raw === "1";
}

/** Set a flag to its non-default value, or clear the override. */
export function setFlagOverride(flag: FeatureFlag, override: boolean): void {
  try {
    if (!override) localStorage.removeItem(flag.key);
    else localStorage.setItem(flag.key, flag.kind === "kill" ? "0" : "1");
  } catch {
    /* storage blocked — the panel reports the read-back, so this shows up */
  }
}
