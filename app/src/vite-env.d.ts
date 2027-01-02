/// <reference types="vite/client" />

// Build-time constants injected via `define` in vite.config.ts (mirrored in
// vitest.config.ts for the node test environment). "beta": the service worker is
// in the build and registered only with its switch on (ADR-130). "kill": a build
// that removes it from every browser (VITE_ENABLE_SW=kill).
declare const __IH_SW_MODE__: "beta" | "kill";
// Per-build hash for the skew guard (lib/pwa/skew.ts) — compared against the
// network-only version.json beside index.html.
declare const __IH_BUILD_HASH__: string;
