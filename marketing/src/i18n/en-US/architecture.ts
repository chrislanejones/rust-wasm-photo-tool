import { defineCopy } from "../words";

export const architecture = defineCopy("architecture", {
  // The opening.
  "eyebrow": "Architecture · as of {version}, {date}",
  "title": "One half is the editor. The other half is optional.",
  "lede":
    "Everything inside the solid box runs in your tab. Cut the dashed box off entirely and what’s left is still a complete image editor — that isn’t a fallback mode, it’s the free editor everyone gets.",

  // The tier filter. The notes are factual claims: see NOTES in Architecture.tsx.
  "filter.label": "Show the architecture for one kind of user",
  "filter.all": "Full architecture",
  "filter.all.sub": "every plane",
  "filter.demo": "Logged out",
  "filter.demo.sub": "browser only",
  "filter.free": "Logged in",
  "filter.free.sub": "+ sync & shares",
  "filter.pro": "Paid",
  "filter.pro.sub": "+ AI passes",
  "note.all": "Everything, including the parts that aren’t built yet.",
  "note.demo":
    "No account, and no photo ever goes to a server — every edit runs on your machine. Clerk's SDK still calls its own servers on load, so it isn't a zero-network page. The dashed plane stays shut, apart from one Beta: Pair a phone asks the server to introduce your phone to this browser, and the photos then go straight between the two. Voice commands (Beta) go to your browser's own speech service, not to us, and never carry a photo. This is the editor everyone gets, and it is the whole editor.",
  "note.free":
    "Signing in adds sync, history and share links, and as Betas, a trash for share links and sending photos from your phone. The AI proxy stays dark: nothing is sent to Replicate on this tier.",
  "note.pro":
    "Everything that ships today. Paid is the only entitlement where a photo of yours reaches an inference server. An admin is entitled to all of this by role, not by purchase.",

  "take.mermaid": "Download the .mermaid source",
  "take.pdf": "Download it as a PDF",
  "take.doc": "Read the full architecture doc",
  "take.foot": "flowchart TB · the dashed subgraph is the plane you can cut · the PDF is one page",

  // The figures and the strip along the foot of a sheet.
  "fig.head": "Fig. {number} · {title}",
  "fig.map": "System map",
  "fig.parts": "Parts list",
  "fig.signal": "Signal path",
  "fig.database": "Database",
  "strip.fig": "Fig.",
  "strip.fig.value": "{number} of {total}",
  "strip.title": "Title",
  "strip.solid": "Solid line",
  "strip.solid.value": "Runs in your tab",
  "strip.dashed": "Dashed line",
  "strip.dashed.value": "A server, optional",
  "strip.rev": "Rev",
  "strip.pipeline": "Op-log pipeline",
  "strip.calls": "Server calls",
  "strip.calls.value": "None",
  "strip.since": "Live since",

  // Fig. 1, the browser.
  "browser.tab": "Browser <span>no server in the edit path · one {size} KB engine</span>",
  "ui.title": "UI plane",
  "ui.shell": "AppShell: composition and layout only",
  "ui.registry": "Tool registry: {count} modules registered; routing still hand-wired in AppShell",
  "ui.hooks": "Session hooks: image · selection · canvas · mask · resize & compress · shapes",
  "ui.stores": "{count} Zustand stores: {names}",
  "store.ui": "UI",
  "store.view": "view",
  "store.tool": "tool",
  "store.gallery": "gallery",
  "store.annotation": "annotation",
  "store.guides": "guides",
  "store.perspective": "perspective",
  "store.textBox": "text box",
  "store.cornerFocus": "corner focus",
  "store.exportLimit": "export limit",
  "store.batchCrop": "batch crop",
  "store.batchGroup": "batch group",
  "store.batchRedact": "batch redact",
  "store.batchResize": "batch resize",
  "store.batchStrip": "batch strip info",
  "store.batchView": "batch view",
  "store.branches": "history branches",
  "store.undo": "undo history",
  "store.look": "look",
  "store.compare": "screenshot compare",
  "store.svg": "SVG source",
  "store.zip": "ZIP recipes",
  "compute.title": "Compute plane",
  "compute.sub": "where the pixels are touched",
  "compute.engine":
    "<b>Engine worker</b>: the engine and the canvas both live here, off the main thread. Main-thread blocking per heavy op: 129–137 ms → 0.",
  "compute.wasm": "<b>WASM engine, stamp_tool</b>: kernels, TileBuffer, OpLog, PatchMatch",
  "compute.describer":
    "<b>Local describer</b>: names a photo from what’s in it, inside the engine. No account, no per-image cost.",
  "compute.codec": "Codec worker: WebP/JPEG encode · gallery thumbnails",
  "compute.fonts": "Fonts: three families served as static files, registered with the engine at runtime",
  "compute.rayon": "rayon worker pool: tried and dropped, 8–31× slower than the single-threaded kernel",
  "compute.webgpu":
    "WebGPU backend: the whole-image blur, behind a Beta switch, back to the CPU on any failure",
  "persist.title": "Persistence plane",
  "persist.originals": "originals: content-addressed (SHA-256), immutable",
  "persist.opLogs": "opLogs + keyframes: the op format is at v{version}",
  "persist.manifest": "gallery manifest",
  "persist.cache": "renderCache: disposable",
  "browser.foot":
    "Plus localStorage for lightweight prefs, and a sync layer over both: a BroadcastChannel keeps every tab on this device in step, and, only when signed in, Convex carries the same three documents to your other devices. Your photos are not in it.",
  "cut": "sever here — the editor still works",

  // Fig. 1, the network.
  "network.tab": "Network <span>optional, additive only · the only place a photo of yours can travel</span>",
  "part.clerk.sub": "identity",
  "part.convex.sub": "settings across devices · entitlements · gallery",
  "part.proxy.title": "AI proxy → Replicate",
  "part.proxy.sub": "the server holds the provider key",
  "part.share.title": "Share delivery",
  "part.share.sub": "ShareViewer · view counts, timestamps only",
  "part.inbox.title": "Transfer inbox",
  "part.inbox.sub": "Beta · phone → your computer · owner-only",
  "part.pair.title": "Pair a phone",
  "part.pair.sub": "Beta · the server introduces the two · photos go device to device over WebRTC",
  "part.speech.title": "Browser speech service",
  "part.speech.sub":
    "Beta · Voice commands · one phrase of audio to Google, Microsoft or Apple · never a photo, never our server",

  // Fig. 2, the parts.
  "parts.heading": "What’s in each plane",
  "parts.deck":
    "Three words, kept apart since v8.90: a <b>tier</b> is what an account paid for, a <b>role</b> is what a person is trusted to do, and an <b>entitlement</b> is what this session may use. The server decides all three.",
  "parts.count": { one: "A{group} · {count} part", other: "A{group} · {count} parts" },
  "parts.soon": "soon",
  "parts.foot":
    "Clerk sign-in isn’t a webhook here. The client calls <code>users.upsert</code> once Convex’s own auth bridge comes up, and that is what actually creates the <code>users</code> row. Who is an admin is read from <code>ADMIN_EMAILS</code> on the deployment, never from the browser.",

  "group.client": "Client layer",
  "group.client.sub": "runs entirely in the browser",
  "part.react.title": "React App",
  "part.react.sub": "Vite + React 19 · Vercel static SPA",
  "part.canvas.title": "Canvas Engine",
  "part.canvas.sub": "Engine worker · zero-copy blit to an OffscreenCanvas",
  "part.state.title": "Zustand State",
  "part.state.sub": "{stores} stores · atomic selectors · prefs persisted to IndexedDB",

  "group.wasm": "WASM processing layer",
  "group.wasm.sub": "client-side Rust, one binary",
  "part.core.sub": "ImageBuffer · layer stack · composite / mask",
  "part.paint.sub": "Brush / eraser / mask · blur / pixelate / redact",
  "part.annotations.sub": "Live text & shape overlays · magic-wand, edge-aware and lasso selection",
  "part.stamp.sub": "Clone brush · flip / rotate / resize / crop",
  "part.filters.sub": "Brightness · contrast · saturation · shadows / highlights · sharpen · gaussian blur",
  "part.levels.sub":
    "Black / white / midtones · a preset is a stack of filters · Adjustments worked out from an untouched copy · one shared preview slot",
  "part.perspective.sub":
    "Four-corner warp for a whole layer — pixels, text and shapes in one step, text still editable · homography solved in Rust",
  "part.drawing.sub": "Arrows / shapes / bézier · 3 typefaces, registered at runtime, rasterized in Rust",
  "part.describe.sub": "Local image description — names a photo from its content, no account",
  "part.diff.sub":
    "Compare two photos pixel by pixel · look-alike fingerprints in all 8 orientations for Find duplicates · Copy look read from the op log · Auto tone from the histogram",
  "part.codec.sub": "PNG encode (Rust) · palette PNGs · undo snapshots · op log at format v{opFormat}",
  "part.exif.sub": "Camera info read, kept or stripped · checked byte for byte against the JavaScript way · Beta",
  "part.ops.sub": "Op log · tile buffer · Magic Eraser fill",
  "part.simd.sub": "v128/f32x4 kernels · scalar fallback",

  "group.identity": "Identity & entitlement",
  "group.identity.sub": "Clerk decides who; the server decides what",
  "part.clerkAuth.sub": "identity provider",
  "part.loggedOut.title": "Logged out",
  "part.loggedOut.sub": "entitlement: none · anonymous · 12 photos",
  "part.loggedIn.title": "Logged in",
  "part.loggedIn.sub": "entitlement: free · 24 photos",
  "part.paid.title": "Paid",
  "part.paid.sub": "entitlement: paid · pro or team tier · Stripe",
  "part.admin.title": "Admin",
  "part.admin.sub": "a role, not a tier — entitled to paid, from ADMIN_EMAILS on the server",

  "group.functions": "Convex functions",
  "group.functions.sub": "signed-in only, apart from pairing",
  "part.users.sub": "account row · me() with tier, role and entitlement",
  "part.entitlement.sub": "the one ladder: none → free → paid · a preview may only take away",
  "part.photoEdits.sub": "save / getEdit",
  "part.ai.sub": "dispatch to Replicate · 3 editing models, 6 image models",
  "part.aiJobs.sub": "job status (useQuery) · daily and monthly caps",
  "part.aiJobFiles.sub": "AI files expire 7 days after the job · a dry run until switched on",
  "part.shares.sub": "public share links · pause, view cap, expiry",
  "part.trash.sub": "Beta share-link trash · 7 days free, 30 paid · purge is a dry run until switched on",
  "part.transfers.sub": "Beta phone → computer inbox · 50 photos, 50 MB each",
  "part.pairSessions.sub": "Beta pairing · no sign-in, no user id · each row deletes itself after 5 or 30 minutes",
  "part.storageUsage.sub": "an exact count of each account's stored bytes",
  "part.mcp.sub": "an MCP endpoint for AI apps · off by default, every route answers 404",
  "part.textHistory.sub": "recent texts",
  "part.sync.sub": "settings across devices · compare-and-set on rev",
  "part.userColors.sub": "saved color palette · 32 per user",
  "part.stripe.sub": "checkout / portal · plan status",
  "part.http.sub": "webhook router · Replicate + Stripe, HMAC-verified",

  "group.storage": "Storage",
  "part.indexedDb.sub": "Originals · SHA-256 content-addressed · your machine",
  "part.fileStorage.sub": "Edit archives · shares · AI frames · phone transfers · a server",

  "group.ai": "AI",
  "group.ai.sub": "Replicate, paid only",
  "part.rembg.sub": "background removal",
  "part.ocr.sub": "text extract",
  "part.removeObject.sub": "object removal (masked, LaMa)",
  "part.create.title": "Create AI Image",
  "part.upscale.sub": "4× upscale",

  "group.events": "Event handlers",
  "group.events.sub": "webhooks",
  "part.stripeHook.title": "Stripe webhook",
  "part.stripeHook.sub": "subscription changes → subscriptions",
  "part.replicateHook.title": "Replicate webhook",
  "part.replicateHook.sub": "AI complete → status + guarded reference cleanup",

  // Fig. 3, one edit through the op-log pipeline.
  "signal.heading": "One edit, start to finish.",
  "signal.deck":
    "Every step below happens in your tab. The op-log pipeline has been live since v7.36, and no stage can strand the editor: when the log can’t vouch for itself, the older snapshot undo carries on.",
  "step.draw.stage": "UI plane",
  "step.draw.title": "You draw",
  "step.draw.text": "The stroke is handed to the engine worker, off the main thread.",
  "step.commit.stage": "Compute",
  "step.commit.title": "The engine commits",
  "step.commit.text":
    "Rust paints into one shared buffer. It is one WASM binary, so nothing is copied between modules.",
  "step.record.stage": "Op log",
  "step.record.title": "The edit is recorded",
  "step.record.text":
    "Pixel ops record at commit points. Text and shapes are diffed when the picture is recomposited.",
  "step.save.stage": "Persistence",
  "step.save.title": "It is saved",
  "step.save.text":
    "About 2 seconds after each flush: op chunks, PNG keyframes and a manifest, in one Dexie transaction.",
  "step.undo.stage": "Undo",
  "step.undo.title": "You change your mind",
  "step.undo.text":
    "The log replays only when the picture hashes byte-identical to it. Otherwise snapshot undo takes over: 50 steps, 512 MB.",

  "why.title": "Why it’s built this way",
  "why.deck":
    "More than 110 decision records sit in <code>docs/adr</code>. These shape the drawings on this page.",
  "why.binary.q": "Why one WASM binary?",
  "why.binary.a":
    "Separate modules would copy the full pixel buffer across memory boundaries on every operation. One binary shares one buffer.",
  "why.codecs.q": "Why browser codecs for JPEG, WebP and AVIF?",
  "why.codecs.a":
    "The browser already has hardware-accelerated encoders. Rust handles PNG, which is lossless and needed for pixel-perfect export.",
  "why.undo.q": "Two undo mechanisms, one authoritative",
  "why.undo.a":
    "Snapshots are the base and the fallback. The op log replays when it can prove it still describes the document.",
  "why.fallback.q": "The codec worker always has a fallback",
  "why.fallback.a":
    "Export encoding and gallery thumbnails run in a worker. If it fails to start, every path falls back to the main thread silently.",
  "why.plugin.q": "A plugin is a file you add",
  "why.plugin.a":
    "It stays off until you add it and turn it on in Settings › Plugins, and it is kept in this browser.",
  "why.switches.q": "Kill switches stay in",
  "why.switches.a":
    "Tile flush, op-log undo and op-log persistence can each be switched off per profile until the codec has real production mileage.",
  "why.checks.q": "Checks scale with the risk",
  "why.checks.a":
    "One CI workflow picks a lane from what changed: L0 cosmetic up to L3 critical for undo, persistence and saved formats. Master and the nightly run are always L3.",
  "why.deploys.q": "Deploys build on push",
  "why.deploys.a":
    "The editor and the marketing site are separate Vercel projects. CI mirrors those builds so a break fails there first.",

  // Fig. 4, the database.
  "schema.heading": "What the server keeps, table by table.",
  "schema.deck":
    "Every table the app reads or writes, with its fields and indexes. Every row belongs to a <code>users</code> row, except a pairing, which belongs to nobody and lasts 35 minutes at most. The tables hold no pixels, only pointers to files in storage. Signed out, nothing you edit is uploaded. Signed in, with online features on, storage can hold the latest copy of each photo you edit, a picture you share, a photo you send from your phone, and the images of an AI job. Signing out doesn’t delete them.",
  "schema.relations": "Entity relationships",
  "badge.users": "Clerk-synced",
  "badge.shares": "public read",
  "badge.shareViews": "new · timestamps only",
  "badge.pairSessions": "Beta · no user",
  "badge.mcpCalls": "off by default",
  "table.more": { one: "+ {count} more fields", other: "+ {count} more fields" },
  "table.fewer": "Show fewer",
  "table.noIndexes": "none",

  "coda.title": "Why draw it this way",
  "coda.lede":
    "Because the boundary is the product. An editor that needs a server is an editor that can be switched off, rate-limited, or quietly trained on. The dashed box buys you sync, sharing and the AI passes — and it is the only place a photo of yours can travel. Signed out, no photo of yours ever reaches a server.",
  "coda.source":
    "The map above is drawn by hand from <code>system-architecture.mermaid</code>, the flowchart the repo ships. Take the original from the box at the top of the page and render it wherever you like.",
});
