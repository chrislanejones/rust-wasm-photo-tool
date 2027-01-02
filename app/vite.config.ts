import { defineConfig, type PluginOption } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import wasm from "vite-plugin-wasm";
import topLevelAwait from "vite-plugin-top-level-await";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";
import { readdirSync } from "fs";

// SPIKE (spike/coop-coep-clerk, ADR-009): opt-in COOP/COEP on the preview
// server, to test whether cross-origin isolation (needed for
// wasm-bindgen-rayon / SharedArrayBuffer) breaks Clerk sign-in.
// `vite preview` is the imagehorse-qc target (CLAUDE.md), so this must be
// a no-op unless SPIKE_COEP is explicitly set — set it to "require-corp"
// or "credentialless" to opt in; unset (the default) leaves preview
// headers untouched.
const spikeCoepMode = process.env.SPIKE_COEP;

// ─── Service worker (ADR-130) ───────────────────────────────────────────────
//
// Every build carries the worker; only a browser with the switch on (Settings ›
// Beta, off by default) registers it. VITE_ENABLE_SW=kill builds the way out: a
// /sw.js that removes itself, and pages that remove it too.
//
//   ⚠️ THE WAY BACK IS `kill`, NEVER AN OLDER BUILD. A release from before the
//   worker has no /sw.js, so the host answers that path with index.html; the
//   browser refuses it as a worker and goes on serving the build it has. Steps:
//   docs/runbooks/service-worker.md.
const SW_MODE: "beta" | "kill" = process.env.VITE_ENABLE_SW === "kill" ? "kill" : "beta";

// One hash per `vite build` invocation, carried by BOTH sides of the skew
// guard (lib/pwa/skew.ts): `define`d into the JS bundle as __IH_BUILD_HASH__
// AND written to version.json (network-only — globIgnores keeps it out of
// the precache), beside the list of files the editor pack is made of.
// Content-independence is fine here: the hash only ever compares to itself.
const BUILD_HASH = `${Date.now().toString(36)}-${Math.random()
  .toString(36)
  .slice(2, 8)}`;

const FONTS = path.resolve(__dirname, "public/fonts");

const versionManifestPlugin = (): PluginOption => ({
  name: "ih-version-manifest",
  apply: "build",
  generateBundle: {
    order: "post", // after the workers' own files are in the bundle
    handler(_options, bundle) {
      const wasm = Object.keys(bundle).filter((f) => f.endsWith(".wasm")).map((f) => `/${f}`);
      const engine = (f: string) => /\/stamp_tool_bg[^/]*$/.test(f);
      if (!wasm.some(engine)) this.error("version.json: no engine wasm in the bundle");
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({
          buildHash: BUILD_HASH,
          pack: [
            ...wasm.filter(engine),
            ...readdirSync(FONTS).filter((f) => f.endsWith(".ttf")).map((f) => `/fonts/${f}`),
          ],
          lazy: wasm.filter((f) => !engine(f)),
        }),
      });
      // Part of sw.js: which build a waiting worker is (public/sw-switch.js).
      this.emitFile({
        type: "asset",
        fileName: "sw-build.js",
        source: `self.IH_BUILD_HASH = ${JSON.stringify(BUILD_HASH)};\n`,
      });
    },
  },
});

// The kill build's /sw.js. At the URL every installed worker came from, because
// that is the one address a browser still asks when an old page is being served
// from the cache. It takes over at once, removes itself, and reloads each page
// UNLESS the page answers that a photo is open. That page keeps its files until
// it is next loaded, and the kill build's own page clears what is left
// (lib/pwa/swBoot.ts). No answer is a page too busy to say, which may have a photo
// open: left alone too. It loads from the site next time either way.
const KILL_SW_SOURCE = `// Image Horse: removes the service worker (docs/runbooks/service-worker.md).
self.addEventListener("install", () => {
  self.skipWaiting();
  // Asked only while installing, Chrome leaves the old worker its 30 idle
  // seconds first. Asked again once this one waits, it takes over at once.
  setTimeout(() => self.skipWaiting(), 1000);
});
const may = (client) => new Promise((resolve) => {
  // More than once: the page may not have run its first script yet.
  const ask = () => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => done(Boolean(e.data && e.data.may));
    client.postMessage({ type: "IH_MAY_RELOAD" }, [port2]);
  };
  const again = setInterval(ask, 500);
  const done = (yes) => { clearInterval(again); resolve(yes); };
  setTimeout(() => done(false), 5000);
  ask();
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: "window" });
    const answers = await Promise.all(clients.map(async (client) => {
      const yes = await may(client);
      // At once: a photo opened while another tab is being asked must not be lost.
      if (yes) client.navigate(client.url).catch(() => {});
      return yes;
    }));
    if (answers.every(Boolean)) {
      for (const key of await caches.keys()) await caches.delete(key);
    }
  })());
});
`;

const killSwPlugin = (): PluginOption => ({
  name: "ih-kill-sw",
  apply: "build",
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "sw.js", source: KILL_SW_SOURCE });
  },
});

const swPlugins = (): PluginOption[] => {
  if (SW_MODE === "kill") return [killSwPlugin()];
  return [
    versionManifestPlugin(),
    VitePWA({
      // A new worker waits; lib/pwa/swClient.ts decides when it takes over.
      registerType: "prompt",
      // Registration is swClient's, behind the switch.
      injectRegister: false,
      // The plugin makes no manifest: the app's own is a static file,
      // public/manifest.webmanifest (ADR-123), and works with no worker.
      manifest: false,
      // Never in dev: HMR + a precache SW is stale-module misery.
      devOptions: { enabled: false },
      workbox: {
        // THE SHELL, for everyone with the switch on, phones included. No wasm:
        // a phone never loads the engine, and a precache is all or nothing.
        globPatterns: [
          "**/*.{js,css,html,svg,woff2}",
          "icon-*.png",
          "apple-touch-icon.png",
          "manifest.webmanifest",
        ],
        // version.json must always come from the network: a cached one could
        // never disagree with the cached build. libheif (ADR-087) is 2 MB that
        // only someone opening a HEIC needs. sw-switch.js and
        // sw-build.js are part of sw.js.
        globIgnores: ["**/version.json", "**/libheif-bundle-*.js", "sw-switch.js", "sw-build.js"],
        importScripts: ["/sw-build.js", "/sw-switch.js"],
        // SPA shell. Share links are `?v=<token>` on it. A path that names a
        // file (a sample, a license) is that file, not the app.
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/_vercel\//, /\/[^/]+\.[^/]+$/],
        // Workbox default is 2 MiB, which would silently drop the main bundle.
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
        skipWaiting: false,
        clientsClaim: false,
        // Old precaches from superseded builds are purged on activate.
        cleanupOutdatedCaches: true,
        // THE EDITOR PACK, the one thing cached outside the precache: this
        // build's own wasm and the engine's fonts, by name. Nothing else has a
        // route, so sign-in, Convex, share links and photos never pass through
        // a cache (ADR-019). swClient fills it where the engine is used.
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /^\/(assets\/[^/]+\.wasm|fonts\/Liberation[^/]+\.ttf)$/.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "ih-editor-pack",
              plugins: [
                {
                  // The host answers an unknown path with index.html and a 200.
                  cacheWillUpdate: async ({ response }) =>
                    response.status === 200 && !response.headers.get("content-type")?.includes("text/html")
                      ? response
                      : null,
                },
              ],
            },
          },
        ],
      },
    }),
  ];
};

export default defineConfig({
  plugins: [react(), tailwindcss(), wasm(), topLevelAwait(), ...swPlugins()],

  // ADR-024 a12.1 — MODULE workers, not IIFE.
  //
  // Vite's default `worker.format` is `"iife"`, and that only worked here
  // because nothing in the production graph imported the engine worker: it was
  // dead-code-eliminated before the bundler had to emit it. The moment
  // `lib/engine/port.ts` started importing `workerClient`, the build broke with
  //
  //   Invalid value "iife" for option "worker.format" —
  //   UMD and IIFE output formats are not supported for code-splitting builds
  //
  // because `engine.worker.ts` does `await import("stamp_tool")`, and a dynamic
  // import forces code-splitting, which IIFE cannot express.
  //
  // `"es"` is what both workers already assume: `codecWorkerClient.ts` and
  // `workerClient.ts` each construct theirs with `{ type: "module" }`. The
  // codec worker survived on IIFE only because it has no dynamic import, so its
  // single-chunk output happened to be valid as a module script too.
  worker: { format: "es" },
  define: {
    __IH_SW_MODE__: JSON.stringify(SW_MODE),
    __IH_BUILD_HASH__: JSON.stringify(BUILD_HASH),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@lib": path.resolve(__dirname, "./src/lib"),
      "@hooks": path.resolve(__dirname, "./src/hooks"),
      "@stores": path.resolve(__dirname, "./src/stores"),
      "@features": path.resolve(__dirname, "./src/features"),
      "@components": path.resolve(__dirname, "./src/components"),
      "@app": path.resolve(__dirname, "./src/app"),
      // Single source of truth for the WASM bundle: built once to ../pkg by
      // `pnpm run build:wasm` at the repo root. (server.fs.allow includes "..".)
      stamp_tool: path.resolve(__dirname, "../pkg/stamp_tool.js"),
    },
  },
  server: {
    // Bind all interfaces (0.0.0.0) so the dev server is reachable on the WSL2
    // IP from the Windows browser, not just 127.0.0.1 — WSL localhost-forwarding
    // can break under VPNs / mirrored networking. strictPort keeps it on 5173
    // rather than silently bumping to 5174 when a stale instance lingers.
    host: true,
    port: 5173,
    strictPort: true,
    fs: {
      allow: [".."],
    },
    historyApiFallback: true,
  },
  build: {
    outDir: "../www-dist",
    emptyOutDir: true,
  },
  preview: {
    ...(spikeCoepMode && {
      headers: {
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": spikeCoepMode,
      },
    }),
  },
});
