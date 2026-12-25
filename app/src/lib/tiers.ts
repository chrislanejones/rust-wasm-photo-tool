// app/src/lib/tiers.ts
//
// Single source of truth for per-tier capabilities. This is "how tiers are
// done": one config object keyed by account tier, and every feature reads its
// limit from here instead of hardcoding numbers in components.
//
// Tiers mirror the public pricing matrix on the marketing site
// (marketing/src/sections/Pricing.tsx). The gallery photo cap ALSO lives in
// Rust (`photo_limit` in src/lib.rs) for the WASM layer — keep the two in sync;
// `galleryLimit` here must equal what `photo_limit` returns.
// The storage caps are the SERVER's numbers — convex/storageQuota.ts enforces
// them from this same table, so the matrix and the refusal cannot disagree.
import { formatBytes, STORAGE_QUOTA_BYTES } from "../../../convex/entitlement";
import { t } from "@/lib/i18n";

/** Tier of the current user. Defined here — the tier table is the thing that
 *  gives the three values their meaning — and re-exported from
 *  `components/StatusBar` where it used to live, so no importer changed. */
export type UserMode = "demo" | "loggedIn" | "paid";

interface TierConfig {
  /** Switcher / UI label, e.g. "No Login". */
  label: string;
  /** Small qualifier, e.g. "anonymous" / "free" / "$10/mo". */
  tag: string;
  /** Photos loaded per session. Mirrors Rust `photo_limit`. */
  galleryLimit: number;
  /** Persistent file-storage cap in bytes; null = no persistence. */
  storageQuotaBytes: number | null;
  /** Display string for storage, e.g. "—" / "100 MB" / "5 GB". */
  storageLabel: string;
  /** Layers allowed per image. 0 = none, Infinity = unlimited. */
  layersPerImage: number;
  /** Compact layer display for a number box: "—" / "3" / "∞". */
  layersShort: string;
  /** Full layer display: "—" / "3 per image" / "unlimited". */
  layersLabel: string;
  /** Whether Replicate-backed AI tools are available. Paid only. */
  replicateAI: boolean;
}

export const TIERS: Record<UserMode, TierConfig> = {
  demo: {
    get label() {
      return t("account.superUser.tier.demo");
    },
    get tag() {
      return t("files.tier.anonymous");
    },
    galleryLimit: 12,
    storageQuotaBytes: null,
    storageLabel: "—",
    // Layers are a fundamental, purely client-side editing tool (the Rust
    // layer stack lives entirely in-memory / IndexedDB), so they are NOT
    // paywalled — the no-login tier gets the same allowance as Logged In.
    // Login/paid differentiate on CLOUD features (storage, gallery cap,
    // sharing, AI), not on local editing.
    //
    // 3 → 8 on 2026-08-18: three was a limit people hit while doing ordinary
    // work, which made it feel like a paywall rather than a ceiling. Paid goes
    // to 16 rather than Infinity — see the `paid` entry.
    layersPerImage: 8,
    layersShort: "8",
    get layersLabel() {
      return t("files.tier.layers", { limit: 8 });
    },
    replicateAI: false,
  },
  loggedIn: {
    get label() {
      return t("account.superUser.tier.loggedIn");
    },
    get tag() {
      return t("files.tier.free");
    },
    galleryLimit: 24,
    storageQuotaBytes: STORAGE_QUOTA_BYTES.free,
    storageLabel: formatBytes(STORAGE_QUOTA_BYTES.free),
    layersPerImage: 8,
    layersShort: "8",
    get layersLabel() {
      return t("files.tier.layers", { limit: 8 });
    },
    replicateAI: false,
  },
  paid: {
    get label() {
      return t("account.superUser.tier.paid");
    },
    get tag() {
      return t("files.tier.price");
    },
    galleryLimit: 100,
    storageQuotaBytes: STORAGE_QUOTA_BYTES.paid,
    storageLabel: formatBytes(STORAGE_QUOTA_BYTES.paid),
    // 16, NOT Infinity (changed 2026-08-18). Unlimited was never really
    // unlimited: an .ora export holds every layer's pixels at once, and wasm
    // memory never shrinks, so the tail of that promise landed on the paying
    // user as a tab that ran out of memory. A stated ceiling is the honest
    // version of a limit the machine was already imposing.
    layersPerImage: 16,
    layersShort: "16",
    get layersLabel() {
      return t("files.tier.layers", { limit: 16 });
    },
    replicateAI: true,
  },
};

/** Replicate AI is a Paid-only feature. */
export const hasReplicateAI = (mode: UserMode): boolean => TIERS[mode].replicateAI;

/** Convex `users.tier` → the UI's `UserMode`.
 *
 *  Two vocabularies exist for one concept: the server stores
 *  `"free" | "pro" | "team"` (convex/schema.ts) and the client gates on
 *  `"demo" | "loggedIn" | "paid"`. Nothing translated between them, which is
 *  how paid accounts ended up capped at free limits — see the fix in
 *  app/session/useUserMode.ts.
 *
 *  `undefined` ("not answered yet") deliberately maps to `loggedIn`, NOT
 *  `paid`: what is ALLOWED while the tier is unknown is the lower tier, so a
 *  free user never sees a flash of paid features. What the UI SHOWS meanwhile
 *  is a separate flag, `tierPending` (useUIStore): gates read it and wait
 *  instead of answering "free" to a paid user. The query is reactive, so a
 *  tier grant or upgrade flips the UI live with no reload. */
export function userModeForTier(tier: string | null | undefined): UserMode {
  return tier === "pro" || tier === "team" ? "paid" : "loggedIn";
}
