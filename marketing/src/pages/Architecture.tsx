import { useState, type CSSProperties, type ReactNode } from "react";
import { DownloadIcon } from "../components/Icons";
import { GITHUB_URL, external } from "../config";
import { RELEASES } from "../data/releases";
import { KEY_LABEL, TABLES, type Table } from "../data/schema";

/* /architecture — the system drawn as a set of schematic sheets: grid paper,
 * a title block, solid boxes for what runs in your tab, dashed boxes for a
 * server, and a cut line between them. The tier filter dims every part a
 * given kind of user never touches — the page's argument, made pressable. */

type Tier = "all" | "demo" | "free" | "pro";

const FILTERS: { key: Tier; label: string; sub: string }[] = [
  { key: "all", label: "Full architecture", sub: "every plane" },
  { key: "demo", label: "Logged out", sub: "browser only" },
  { key: "free", label: "Logged in", sub: "+ sync & shares" },
  { key: "pro", label: "Paid", sub: "+ AI passes" },
];

/* ⚠️ THE DEMO NOTE IS A FACTUAL CLAIM. Measure it before changing it.
 *
 * It said "No account, no network" for months while it was false, for two
 * reasons: `app/index.html` linked fonts.googleapis.com (fixed in v8.72, faces
 * are self-hosted now), and Clerk's SDK initializes on load even signed out
 * (still true — measured on production 2026-09-11: 7 requests to the Clerk
 * instance and 2 to clerk-telemetry.com before any interaction). What IS true,
 * and worth claiming, is that no PHOTO leaves the browser.
 *
 * To re-measure: load the app logged out and read
 * `performance.getEntriesByType("resource")` for origins that are not ours. */
const NOTES: Record<Tier, string> = {
  all: "Everything, including the parts that aren’t built yet.",
  demo: "No account, and no photo ever goes to a server — every edit runs on your machine. Clerk's SDK still calls its own servers on load, so it isn't a zero-network page. The dashed plane stays shut, apart from one Beta: Pair a phone asks the server to introduce your phone to this browser, and the photos then go straight between the two. Voice commands (Beta) go to your browser's own speech service, not to us, and never carry a photo. This is the editor everyone gets, and it is the whole editor.",
  free: "Signing in adds sync, history and share links, and as Betas, a trash for share links and sending photos from your phone. The AI proxy stays dark: nothing is sent to Replicate on this tier.",
  pro: "Everything that ships today. Paid is the only entitlement where a photo of yours reaches an inference server. An admin is entitled to all of this by role, not by purchase.",
};

/** The release the drawing is checked against: the newest one. */
const LATEST = RELEASES[0];
const [Y, M, D] = LATEST.date.split("-");
const AS_OF = `${LATEST.version}, ${M}-${D}-${Y}`;

/* Facts read from the editor's source, by hand: the marketing build cannot
 * reach app/ or src/. Check them when the drawing is checked.
 *   STORES      app/src/stores/use*Store.ts
 *   OP_FORMAT   OP_FORMAT_VERSION in src/ops.rs
 *   ENGINE_KB   the shipped wasm, 1,037,939 B since v9.91 (docs/Change-summary.md)
 *   TOOL_MODULES  app/src/features/tools/toolModules.ts registers 5 */
const STORES = [
  "UI",
  "view",
  "tool",
  "gallery",
  "annotation",
  "guides",
  "perspective",
  "text box",
  "corner focus",
  "export limit",
  "batch crop",
  "batch group",
  "batch redact",
  "batch resize",
  "batch strip info",
  "batch view",
  "history branches",
  "undo history",
  "look",
  "screenshot compare",
  "SVG source",
  "ZIP recipes",
];
const OP_FORMAT = 18;
const ENGINE_KB = "1,038";
const TOOL_MODULES = 5;

/** [title, sub, tiers] — tiers is a space-separated list of who ever touches it. */
type Part = [string, string, string] | [string, string, string, "soon"];

const EDGE: Part[] = [
  ["Clerk", "identity", "free pro"],
  ["Convex", "settings across devices · entitlements · gallery", "free pro"],
  ["AI proxy → Replicate", "the server holds the provider key", "pro"],
  ["Share delivery", "ShareViewer · view counts, timestamps only", "free pro"],
  ["Transfer inbox", "Beta · phone → your computer · owner-only", "free pro"],
  [
    "Pair a phone",
    "Beta · the server introduces the two · photos go device to device over WebRTC",
    "demo free pro",
  ],
  [
    "Browser speech service",
    "Beta · Voice commands · one phrase of audio to Google, Microsoft or Apple · never a photo, never our server",
    "demo free pro",
  ],
];

interface Group {
  label: string;
  muted: string;
  /** narrowest a part may get before the grid wraps */
  min: string;
  /** `ui` = runs in your tab, `wasm` = the Rust engine, `net` = a server */
  surface: "ui" | "wasm" | "net";
  mono?: boolean;
  items: Part[];
}

const GROUPS: Group[] = [
  {
    label: "Client layer",
    muted: "runs entirely in the browser",
    min: "16rem",
    surface: "ui",
    items: [
      ["React App", "Vite + React 19 · Vercel static SPA", "demo free pro"],
      [
        "Canvas Engine",
        "Engine worker · zero-copy blit to an OffscreenCanvas",
        "demo free pro",
      ],
      [
        "Zustand State",
        `${STORES.length} stores · atomic selectors · prefs persisted to IndexedDB`,
        "demo free pro",
      ],
    ],
  },
  {
    label: "WASM processing layer",
    muted: "client-side Rust, one binary",
    min: "14rem",
    surface: "wasm",
    items: [
      [
        "core · layer",
        "ImageBuffer · layer stack · composite / mask",
        "demo free pro",
      ],
      [
        "paint · effects",
        "Brush / eraser / mask · blur / pixelate / redact",
        "demo free pro",
      ],
      [
        "annotations · selection",
        "Live text & shape overlays · magic-wand, edge-aware and lasso selection",
        "demo free pro",
      ],
      [
        "stamp · transform",
        "Clone brush · flip / rotate / resize / crop",
        "demo free pro",
      ],
      [
        "filters",
        "Brightness · contrast · saturation · shadows / highlights · sharpen · gaussian blur",
        "demo free pro",
      ],
      [
        "levels · presets · adjust",
        "Black / white / midtones · a preset is a stack of filters · Adjustments worked out from an untouched copy · one shared preview slot",
        "demo free pro",
      ],
      [
        "perspective",
        "Four-corner warp for a whole layer — pixels, text and shapes in one step, text still editable · homography solved in Rust",
        "demo free pro",
      ],
      [
        "drawing · text · fonts",
        "Arrows / shapes / bézier · 3 typefaces, registered at runtime, rasterized in Rust",
        "demo free pro",
      ],
      [
        "describe",
        "Local image description — names a photo from its content, no account",
        "demo free pro",
      ],
      [
        "diff · dhash · look · auto tone",
        "Compare two photos pixel by pixel · look-alike fingerprints in all 8 orientations for Find duplicates · Copy look read from the op log · Auto tone from the histogram",
        "demo free pro",
      ],
      [
        "codec · history",
        `PNG encode (Rust) · palette PNGs · undo snapshots · op log at format v${OP_FORMAT}`,
        "demo free pro",
      ],
      [
        "exif",
        "Camera info read, kept or stripped · checked byte for byte against the JavaScript way · Beta",
        "demo free pro",
      ],
      [
        "ops · tiles · patchmatch",
        "Op log · tile buffer · Magic Eraser fill",
        "demo free pro",
      ],
      ["simd", "v128/f32x4 kernels · scalar fallback", "demo free pro"],
    ],
  },
  {
    label: "Identity & entitlement",
    muted: "Clerk decides who; the server decides what",
    min: "12rem",
    surface: "net",
    items: [
      ["Clerk Auth", "identity provider", "free pro"],
      ["Logged out", "entitlement: none · anonymous · 12 photos", "demo"],
      ["Logged in", "entitlement: free · 24 photos", "free"],
      ["Paid", "entitlement: paid · pro or team tier · Stripe", "pro"],
      [
        "Admin",
        "a role, not a tier — entitled to paid, from ADMIN_EMAILS on the server",
        "pro",
      ],
    ],
  },
  {
    label: "Convex functions",
    muted: "signed-in only, apart from pairing",
    min: "12rem",
    surface: "net",
    mono: true,
    items: [
      [
        "users.ts",
        "account row · me() with tier, role and entitlement",
        "free pro",
      ],
      [
        "entitlement.ts",
        "the one ladder: none → free → paid · a preview may only take away",
        "free pro",
      ],
      ["photoEdits.ts", "save / getEdit", "free pro"],
      [
        "ai.ts",
        "dispatch to Replicate · 3 editing models, 6 image models",
        "pro",
      ],
      ["aiJobs.ts", "job status (useQuery) · daily and monthly caps", "pro"],
      [
        "aiJobFiles.ts",
        "AI files expire 7 days after the job · a dry run until switched on",
        "pro",
      ],
      ["shares.ts", "public share links · pause, view cap, expiry", "free pro"],
      [
        "trash.ts",
        "Beta share-link trash · 7 days free, 30 paid · purge is a dry run until switched on",
        "free pro",
      ],
      [
        "transfers.ts",
        "Beta phone → computer inbox · 50 photos, 50 MiB each",
        "free pro",
      ],
      [
        "pairSessions.ts",
        "Beta pairing · no sign-in, no user id · each row deletes itself after 5 or 30 minutes",
        "demo free pro",
      ],
      [
        "storageUsage.ts",
        "an exact count of each account's stored bytes",
        "free pro",
      ],
      [
        "mcp*.ts",
        "an MCP endpoint for AI apps · off by default, every route answers 404",
        "free pro",
      ],
      ["textHistory.ts", "recent texts", "free pro"],
      [
        "sync.ts",
        "settings across devices · compare-and-set on rev",
        "free pro",
      ],
      ["userColors.ts", "saved color palette · 32 per user", "free pro"],
      [
        "stripe.ts · subscriptions.ts",
        "checkout / portal · plan status",
        "free pro",
      ],
      ["http.ts", "webhook router · Replicate + Stripe, HMAC-verified", "pro"],
    ],
  },
  {
    label: "Storage",
    muted: "",
    min: "16rem",
    surface: "wasm",
    items: [
      [
        "IndexedDB (Dexie)",
        "Originals · SHA-256 content-addressed · your machine",
        "demo free pro",
      ],
      [
        "Convex File Storage",
        "Edit archives · shares · AI frames · phone transfers · a server",
        "free pro",
      ],
    ],
  },
  {
    label: "AI",
    muted: "Replicate, paid only",
    min: "12rem",
    surface: "net",
    mono: true,
    items: [
      ["cjwbw/rembg", "background removal", "pro"],
      ["text-extract-ocr", "text extract", "pro"],
      ["remove-object", "object removal (masked, LaMa)", "pro"],
      [
        "Create AI Image",
        "Flux Schnell · Dev · 1.1 Pro · Kontext Pro · SD 3.5 Large · Ideogram v3 Turbo",
        "pro",
      ],
      ["Real-ESRGAN", "4× upscale", "planned", "soon"],
    ],
  },
  {
    label: "Event handlers",
    muted: "webhooks",
    min: "16rem",
    surface: "net",
    items: [
      ["Stripe webhook", "subscription changes → subscriptions", "pro"],
      [
        "Replicate webhook",
        "AI complete → status + guarded reference cleanup",
        "pro",
      ],
    ],
  },
];

/** Fig. 3: one edit through the op-log pipeline (docs/02-Architecture.md). */
const PIPELINE: [string, string, string][] = [
  [
    "UI plane",
    "You draw",
    "The stroke is handed to the engine worker, off the main thread.",
  ],
  [
    "Compute",
    "The engine commits",
    "Rust paints into one shared buffer. It is one WASM binary, so nothing is copied between modules.",
  ],
  [
    "Op log",
    "The edit is recorded",
    "Pixel ops record at commit points. Text and shapes are diffed when the picture is recomposited.",
  ],
  [
    "Persistence",
    "It is saved",
    "About 2 seconds after each flush: op chunks, PNG keyframes and a manifest, in one Dexie transaction.",
  ],
  [
    "Undo",
    "You change your mind",
    "The log replays only when the picture hashes byte-identical to it. Otherwise snapshot undo takes over: 50 steps, 512 MB.",
  ],
];

/** [question, answer, ADR] — the decisions that shape these drawings, from docs/adr. */
const WHY: [string, string, string?][] = [
  [
    "Why one WASM binary?",
    "Separate modules would copy the full pixel buffer across memory boundaries on every operation. One binary shares one buffer.",
  ],
  [
    "Why browser codecs for JPEG, WebP and AVIF?",
    "The browser already has hardware-accelerated encoders. Rust handles PNG, which is lossless and needed for pixel-perfect export.",
  ],
  [
    "Two undo mechanisms, one authoritative",
    "Snapshots are the base and the fallback. The op log replays when it can prove it still describes the document.",
    "ADR-013",
  ],
  [
    "The codec worker always has a fallback",
    "Export encoding and gallery thumbnails run in a worker. If it fails to start, every path falls back to the main thread silently.",
    "ADR-005",
  ],
  [
    "A plugin is a file you add",
    "It stays off until you add it and turn it on in Settings › Plugins, and it is kept in this browser.",
    "ADR-076",
  ],
  [
    "Kill switches stay in",
    "Tile flush, op-log undo and op-log persistence can each be switched off per profile until the codec has real production mileage.",
    "ADR-017",
  ],
  [
    "Checks scale with the risk",
    "One CI workflow picks a lane from what changed: L0 cosmetic up to L3 critical for undo, persistence and saved formats. Master and the nightly run are always L3.",
  ],
  [
    "Deploys build on push",
    "The editor and the marketing site are separate Vercel projects. CI mirrors those builds so a break fails there first.",
  ],
];

/* Presentation only — which outside system a table belongs to. The fields,
 * types and indexes all come from data/schema.ts. */
const TABLE_BADGE: Record<string, string> = {
  users: "Clerk-synced",
  subscriptions: "Stripe",
  shares: "public read",
  share_views: "new · timestamps only",
  ai_jobs: "Replicate",
  transfers: "Beta",
  pair_sessions: "Beta · no user",
  mcp_calls: "off by default",
};

const RELS: [string, string, string][] = [
  ["users", "1:1", "subscriptions"],
  ["users", "1:∞", "photo_edits"],
  ["users", "1:∞", "recent_texts"],
  ["users", "1:∞", "sync_docs"],
  ["users", "1:∞", "user_colors"],
  ["users", "1:∞", "shares"],
  ["shares", "1:∞", "share_views"],
  ["users", "1:∞", "ai_jobs"],
  ["users", "1:∞", "transfers"],
  ["users", "1:1", "storage_usage"],
  ["users", "1:∞", "mcp_calls"],
];

// A relationship is only drawn when both ends are tables the schema actually
// documents, so the list can never point at a table the grid below lacks.
const KNOWN = new Set(TABLES.map((t) => t.name));
const SHOWN_RELS = RELS.filter(([a, , b]) => KNOWN.has(a) && KNOWN.has(b));

/** Fields a table shows before "+ N more fields". */
const FIELDS_SHOWN = 6;

const FIGS = ["System map", "Parts list", "Signal path", "Database"];
const fig = (title: string) => `${FIGS.indexOf(title) + 1}`;

/** The strip along the bottom of a sheet. The last cell sits at the right. */
function TitleBlock({ cells }: { cells: [string, string][] }) {
  return (
    <div className="ar-tb">
      {cells.map(([k, v]) => (
        <span key={k}>
          {k}
          <b>{v}</b>
        </span>
      ))}
    </div>
  );
}

function FigHead({
  title,
  heading,
  children,
}: {
  title: string;
  heading: ReactNode;
  children: ReactNode;
}) {
  return (
    <header className="ar-head">
      <h2 className="ar-h2">
        <span className="ar-fig">
          Fig. {fig(title)} · {title}
        </span>
        {heading}
      </h2>
      <p className="ar-deck">{children}</p>
    </header>
  );
}

function DbIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      style={{ flex: "none" }}
    >
      <ellipse cx="12" cy="5.5" rx="8" ry="3" />
      <path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13" />
      <path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </svg>
  );
}

function SchemaTable({ t, dim }: { t: Table; dim: string }) {
  const [all, setAll] = useState(false);
  const fields = all ? t.fields : t.fields.slice(0, FIELDS_SHOWN);
  const more = t.fields.length - FIELDS_SHOWN;
  const id = `ar-tbl-${t.name}`;
  return (
    <article className={`ar-tbl${dim}`}>
      <h3>
        <DbIcon />
        <span>{t.name}</span>
        {TABLE_BADGE[t.name] && <em>{TABLE_BADGE[t.name]}</em>}
      </h3>
      <div id={id}>
        {fields.map((f) => (
          <div className="ar-f" key={f.name}>
            <b>{f.key ? KEY_LABEL[f.key] : ""}</b>
            <span>{f.name}</span>
            <i>{f.type}</i>
          </div>
        ))}
      </div>
      {more > 0 && (
        <button
          type="button"
          className="ar-more"
          aria-expanded={all}
          aria-controls={id}
          onClick={() => setAll(!all)}
        >
          {all ? "Show fewer" : `+ ${more} more fields`}
        </button>
      )}
      <p className="ar-idx">idx&nbsp; {t.indexes.join(" · ") || "none"}</p>
    </article>
  );
}

export default function Architecture() {
  const [tier, setTier] = useState<Tier>("all");
  const dim = (tiers: string) =>
    tier !== "all" && !tiers.split(/\s+/).includes(tier) ? " ar-dim" : "";

  return (
    <>
      <header className="ih-opening ar-opening">
        <div className="ar-opening__lead">
          <p className="ar-eyebrow">Architecture · as of {AS_OF}</p>
          <h1 className="ih-h1 ar-h1">
            One half is the editor. The other half is optional.
          </h1>
        </div>
        <p className="ar-lede">
          Everything inside the solid box runs in your tab. Cut the dashed box
          off entirely and what&rsquo;s left is still a complete image editor
          &mdash; that isn&rsquo;t a fallback mode, it&rsquo;s the free editor
          everyone gets.
        </p>
      </header>

      <section
        className="ar-filter"
        aria-label="Show the architecture for one kind of user"
      >
        <div
          role="group"
          aria-label="Show the architecture for one kind of user"
          className="ar-tiles"
        >
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`ar-tile${tier === f.key ? " ar-on" : ""}`}
              aria-pressed={tier === f.key}
              onClick={() => setTier(f.key)}
            >
              <strong>{f.label}</strong>
              <span>{f.sub}</span>
            </button>
          ))}
        </div>
        <p role="status" className="ar-note">
          {NOTES[tier]}
        </p>
      </section>

      <section className="ih-pad-b2xl ar-map" aria-label="System map">
        <div className="ar-sheet">
          <div className="ar-sheet__in">
            {/* NOT "fully functional offline". A precache service worker is
                written and ships dark (ADR-049), so a cold load with no network
                still fails. Restore an offline claim only when the SW ships. */}
            <div className="ar-plane">
              <p className="ar-tab">
                Browser{" "}
                <span>
                  no server in the edit path · one {ENGINE_KB} KB engine
                </span>
              </p>
              <div className="ar-planes">
                <article className="ar-node ar-node--ui">
                  <span className="ar-term" aria-hidden="true" />
                  <h3>UI plane</h3>
                  <p className="ar-node__sub">
                    React 19 · TypeScript · Vite · Tailwind v4
                  </p>
                  <ul className="ar-list">
                    <li>AppShell: composition and layout only</li>
                    <li>
                      Tool registry: {TOOL_MODULES} modules registered; routing
                      still hand-wired in AppShell
                    </li>
                    <li>
                      Session hooks: image · selection · canvas · mask · resize
                      &amp; compress · shapes
                    </li>
                    <li>
                      {STORES.length} Zustand stores: {STORES.join(" · ")}
                    </li>
                  </ul>
                </article>
                <span className="ar-wire" aria-hidden="true" />
                <article className="ar-node ar-node--wasm">
                  <span className="ar-term" aria-hidden="true" />
                  <h3>Compute plane</h3>
                  <p className="ar-node__sub">where the pixels are touched</p>
                  <ul className="ar-list">
                    <li>
                      <strong>Engine worker</strong>: the engine and the canvas
                      both live here, off the main thread. Main-thread blocking
                      per heavy op: 129&ndash;137 ms &rarr; 0.
                    </li>
                    <li>
                      <strong>WASM engine, stamp_tool</strong>: kernels,
                      TileBuffer, OpLog, PatchMatch
                    </li>
                    <li>
                      <strong>Local describer</strong>: names a photo from
                      what&rsquo;s in it, inside the engine. No account, no
                      per-image cost.
                    </li>
                    <li>Codec worker: WebP/JPEG encode · gallery thumbnails</li>
                    <li>
                      Fonts: three families served as static files, registered
                      with the engine at runtime
                    </li>
                    <li className="ar-plan">
                      rayon worker pool: tried and dropped, 8&ndash;31&times;
                      slower than the single-threaded kernel
                    </li>
                    <li className="ar-plan">
                      WebGPU backend: the whole-image blur, behind a Beta
                      switch, back to the CPU on any failure
                    </li>
                  </ul>
                </article>
                <span className="ar-wire" aria-hidden="true" />
                <article className="ar-node ar-node--ui">
                  <span className="ar-term" aria-hidden="true" />
                  <h3>Persistence plane</h3>
                  <p className="ar-node__sub">IndexedDB · Dexie</p>
                  <ul className="ar-list">
                    <li>originals: content-addressed (SHA-256), immutable</li>
                    <li>
                      opLogs + keyframes: the op format is at v{OP_FORMAT}
                    </li>
                    <li>gallery manifest</li>
                    <li>renderCache: disposable</li>
                  </ul>
                </article>
              </div>
              <p className="ar-foot">
                Plus localStorage for lightweight prefs, and a sync layer over
                both: a BroadcastChannel keeps every tab on this device in step,
                and, only when signed in, Convex carries the same three
                documents to your other devices. Your photos are not in it.
              </p>
            </div>

            <div className="ar-cut" aria-hidden="true">
              <span className="ar-cut__scissors">&#9986;</span>
              <span className="ar-cut__rule" />
              <span>sever here &mdash; the editor still works</span>
              <span className="ar-cut__rule" />
            </div>

            {/* Not dimmed as a whole: Pair a phone is open to a logged-out
                visitor, so each node dims itself instead. */}
            <div className="ar-plane ar-plane--net">
              <p className="ar-tab">
                Network{" "}
                <span>
                  optional, additive only · the only place a photo of yours can
                  travel
                </span>
              </p>
              <div className="ar-edge">
                {EDGE.map(([title, sub, tiers]) => (
                  <article
                    key={title}
                    className={`ar-node ar-node--net${dim(tiers)}`}
                  >
                    <span className="ar-term" aria-hidden="true" />
                    <h3>{title}</h3>
                    <p>{sub}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
          <TitleBlock
            cells={[
              ["Fig.", `${fig("System map")} of ${FIGS.length}`],
              ["Title", "System map"],
              ["Solid line", "Runs in your tab"],
              ["Dashed line", "A server, optional"],
              ["Rev", LATEST.version],
            ]}
          />
        </div>
      </section>

      <section className="ih-pad-2xl ar-section">
        <FigHead title="Parts list" heading="What’s in each plane">
          Three words, kept apart since v8.90: a <strong>tier</strong> is what
          an account paid for, a <strong>role</strong> is what a person is
          trusted to do, and an <strong>entitlement</strong> is what this
          session may use. The server decides all three.
        </FigHead>
        {GROUPS.map((g, i) => (
          <div key={g.label} className="ar-group">
            <div className="ar-group__head">
              <p className="ar-kicker">
                A{i + 1} · {g.items.length} parts
              </p>
              <h3>{g.label}</h3>
              {g.muted && <p className="ar-group__muted">{g.muted}</p>}
            </div>
            <div
              className={`ar-group__grid${g.min === "16rem" ? " ih-grid-16" : ""}`}
              style={{ "--min": g.min } as CSSProperties}
            >
              {g.items.map(([title, sub, tiers, soon]) => (
                <article
                  key={title}
                  className={`ar-chip ar-s-${g.surface}${g.mono ? " ar-mono" : ""}${dim(tiers)}`}
                >
                  <h4>{title}</h4>
                  <p>{sub}</p>
                  {soon && <span className="ar-soon">soon</span>}
                </article>
              ))}
            </div>
          </div>
        ))}
        <p className="ar-small">
          Clerk sign-in isn&rsquo;t a webhook here. The client calls{" "}
          <code>users.upsert</code> once Convex&rsquo;s own auth bridge comes
          up, and that is what actually creates the <code>users</code> row. Who
          is an admin is read from <code>ADMIN_EMAILS</code> on the deployment,
          never from the browser.
        </p>
      </section>

      <section className="ih-pad-2xl ar-section">
        <FigHead title="Signal path" heading="One edit, start to finish.">
          Every step below happens in your tab. The op-log pipeline has been
          live since v7.36, and no stage can strand the editor: when the log
          can&rsquo;t vouch for itself, the older snapshot undo carries on.
        </FigHead>
        <div className="ar-sheet">
          <ol className="ar-path">
            {PIPELINE.map(([stage, title, text], i) => (
              <li key={stage} className="ar-path__step">
                {i > 0 && <span className="ar-wire" aria-hidden="true" />}
                <article className="ar-node ar-node--step">
                  <p className="ar-kicker">
                    {String(i + 1).padStart(2, "0")} · {stage}
                  </p>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              </li>
            ))}
          </ol>
          <TitleBlock
            cells={[
              ["Fig.", `${fig("Signal path")} of ${FIGS.length}`],
              ["Title", "Op-log pipeline"],
              ["Server calls", "None"],
              ["Live since", "v7.36"],
            ]}
          />
        </div>
        <div className="ar-why__head">
          <h3>Why it&rsquo;s built this way</h3>
          <p className="ar-small">
            More than 110 decision records sit in <code>docs/adr</code>. These
            shape the drawings on this page.
          </p>
        </div>
        <div className="ar-why ih-grid-16">
          {WHY.map(([q, a, adr]) => (
            <article key={q} className="ar-chip ar-s-ui">
              <h4>{q}</h4>
              <p>{a}</p>
              {adr && <p className="ar-adr">{adr}</p>}
            </article>
          ))}
        </div>
      </section>

      <section id="schema" className="ih-pad-2xl ar-section">
        <FigHead
          title="Database"
          heading="What the server keeps, table by table."
        >
          Every table the app reads or writes, with its fields and indexes. Each
          row hangs straight off <code>users</code>, keyed by the editor&rsquo;s
          own <code>photoKey</code>, except a pairing, which belongs to nobody
          and lasts 35 minutes at most. Never a pixel: edited images stay in the
          browser that made them.
        </FigHead>
        <div className="ar-sheet ar-rels">
          <span className="ar-root">
            <DbIcon /> users
          </span>
          <span className="ar-rels__wire" aria-hidden="true" />
          <ul className="ar-rels__list" aria-label="Entity relationships">
            {SHOWN_RELS.map(([a, card, b]) => (
              <li key={`${a}-${b}`} className="ar-rel">
                <b>{card}</b>
                {a === "users" ? "" : `${a} → `}
                {b}
              </li>
            ))}
          </ul>
        </div>
        <div className="ar-tables">
          {TABLES.map((t) => (
            <SchemaTable key={t.name} t={t} dim={dim(t.tiers)} />
          ))}
        </div>
      </section>

      {/* The argument, then the source that backs it, then both ways out. */}
      <section className="ih-pad-2xl ar-section ar-coda-sec">
        <div className="ar-coda__text">
          <h2 className="ar-h2 ar-h2--sm">Why draw it this way</h2>
          <p className="ar-coda__lede">
            Because the boundary is the product. An editor that needs a server
            is an editor that can be switched off, rate-limited, or quietly
            trained on. The dashed box buys you sync, sharing and the AI passes
            &mdash; and it is the only place a photo of yours can travel. Signed
            out, you never cross it.
          </p>
          <p className="ar-small">
            The map above is drawn by hand from{" "}
            <code>system-architecture.mermaid</code>, the flowchart the repo
            ships. Render the original wherever you like.
          </p>
        </div>
        <div className="ar-take">
          <p className="ih-tab">Take it with you</p>
          {/* A download rather than a live render: mermaid's color parser
              rejects OKLCH outright, so theming it from these tokens would
              mean a second hex palette plus ~1MB of CDN to draw what the
              hand-built map above already says. */}
          <a
            className="cta cta--ink"
            href="/system-architecture.mermaid"
            download="system-architecture.mermaid"
            type="text/vnd.mermaid"
          >
            <DownloadIcon size={16} /> Download the .mermaid source
          </a>
          {/* The same flowchart drawn and laid out on one page, for anyone
              without a mermaid renderer. Generated from the file above by
              scripts/gen-mermaid-pdf.mjs, which refuses to write a page where
              anything overlaps. */}
          <a
            className="cta cta--ink-outline"
            href="/system-architecture.pdf"
            download="system-architecture.pdf"
            type="application/pdf"
          >
            <DownloadIcon size={16} /> Download it as a PDF
          </a>
          <a
            className="cta cta--ink-outline"
            href={`${GITHUB_URL}/blob/master/docs/02-Architecture.md`}
            {...external}
          >
            Read the full architecture doc
          </a>
          <p className="ar-take__foot">
            flowchart TB · the dashed subgraph is the plane you can cut · the
            PDF is one page
          </p>
        </div>
      </section>
    </>
  );
}
