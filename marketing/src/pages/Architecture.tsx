import { useState, type CSSProperties, type ReactNode } from "react";
import { PageOpening, TakeAway } from "../components/site/PageOpening";
import { GITHUB_URL } from "../config";
import { RELEASES } from "../data/releases";
import { KEY_LABEL, TABLES, type Table } from "../data/schema";
import { architecture } from "../i18n/en-US/architecture";
import Rich from "../i18n/Rich";
import { formatDay, formatNumber, words } from "../i18n/words";

/* /architecture — the system drawn as a set of schematic sheets: grid paper,
 * a title block, solid boxes for what runs in your tab, dashed boxes for a
 * server, and a cut line between them. The tier filter dims every part a
 * given kind of user never touches — the page's argument, made pressable.
 *
 * The words are in i18n/en-US/architecture.ts, by the ids below. Names of
 * files, modules, tables and products are here: they are the same everywhere. */

type Key = keyof typeof architecture.messages;
/** The ids of the dictionary's `<Prefix>.<id>.<Suffix>` lines. */
type IdsOf<Prefix extends string, Suffix extends string> = Key extends infer K
  ? K extends `${Prefix}.${infer Id}.${Suffix}`
    ? Id
    : never
  : never;

type Tier = "all" | "demo" | "free" | "pro";

const FILTERS: Tier[] = ["all", "demo", "free", "pro"];

/* ⚠️ THE DEMO NOTE ("note.demo") IS A FACTUAL CLAIM, in every language. Measure
 * it before changing it.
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

/** The release the drawing is checked against: the newest one. */
const LATEST = RELEASES[0];

/* Facts read from the editor's source, by hand: the marketing build cannot
 * reach app/ or src/. Check them when the drawing is checked.
 *   STORES      app/src/stores/use*Store.ts
 *   OP_FORMAT   OP_FORMAT_VERSION in src/ops.rs
 *   ENGINE_KB   the shipped wasm, 1,126,651 B on 2027-01-02 (scripts/deploy-sentinel.sh prints it)
 *   TOOL_MODULES  app/src/features/tools/toolModules.ts registers 5 */
const STORES = [
  "ui",
  "view",
  "tool",
  "gallery",
  "annotation",
  "guides",
  "perspective",
  "textBox",
  "cornerFocus",
  "exportLimit",
  "batchCrop",
  "batchGroup",
  "batchRedact",
  "batchResize",
  "batchStrip",
  "batchView",
  "branches",
  "undo",
  "look",
  "compare",
  "svg",
  "zip",
] as const;
const OP_FORMAT = 19;
const ENGINE_KB = 1127;
const TOOL_MODULES = 5;

/** What a part's line may quote. */
const FACTS = { stores: STORES.length, opFormat: OP_FORMAT };

/** `title` when the part's name is a word: it is the dictionary's
 *  `part.<id>.title`. Else `name`, the same in every language. `line` is the
 *  same for the text under it, for a list of model names. `tiers` is a
 *  space-separated list of who ever touches it. */
type Part = {
  tiers: string;
  soon?: boolean;
} & ({ id: IdsOf<"part", "title">; name?: undefined } | { id: IdsOf<"part", "sub">; name: string }) &
  ({ id: IdsOf<"part", "sub">; line?: undefined } | { line: string });

const EVERYONE = "demo free pro";
const SIGNED_IN = "free pro";

const EDGE: Part[] = [
  { id: "clerk", name: "Clerk", tiers: SIGNED_IN },
  { id: "convex", name: "Convex", tiers: SIGNED_IN },
  { id: "proxy", tiers: "pro" },
  { id: "share", tiers: SIGNED_IN },
  { id: "inbox", tiers: SIGNED_IN },
  { id: "pair", tiers: EVERYONE },
  { id: "speech", tiers: EVERYONE },
];

interface Group {
  id: "client" | "wasm" | "identity" | "functions" | "storage" | "ai" | "events";
  /** narrowest a part may get before the grid wraps */
  min: string;
  /** `ui` = runs in your tab, `wasm` = the Rust engine, `net` = a server */
  surface: "ui" | "wasm" | "net";
  mono?: boolean;
  items: Part[];
}

const GROUPS: Group[] = [
  {
    id: "client",
    min: "16rem",
    surface: "ui",
    items: [
      { id: "react", tiers: EVERYONE },
      { id: "canvas", tiers: EVERYONE },
      { id: "state", tiers: EVERYONE },
    ],
  },
  {
    id: "wasm",
    min: "14rem",
    surface: "wasm",
    items: [
      { id: "core", name: "core · layer", tiers: EVERYONE },
      { id: "paint", name: "paint · effects", tiers: EVERYONE },
      { id: "annotations", name: "annotations · selection", tiers: EVERYONE },
      { id: "stamp", name: "stamp · transform", tiers: EVERYONE },
      { id: "filters", name: "filters", tiers: EVERYONE },
      { id: "levels", name: "levels · presets · adjust", tiers: EVERYONE },
      { id: "perspective", name: "perspective", tiers: EVERYONE },
      { id: "drawing", name: "drawing · text · fonts", tiers: EVERYONE },
      { id: "describe", name: "describe", tiers: EVERYONE },
      { id: "diff", name: "diff · dhash · look · auto tone", tiers: EVERYONE },
      { id: "codec", name: "codec · history", tiers: EVERYONE },
      { id: "exif", name: "exif", tiers: EVERYONE },
      { id: "ops", name: "ops · tiles · patchmatch", tiers: EVERYONE },
      { id: "simd", name: "simd", tiers: EVERYONE },
    ],
  },
  {
    id: "identity",
    min: "12rem",
    surface: "net",
    items: [
      { id: "clerkAuth", name: "Clerk Auth", tiers: SIGNED_IN },
      { id: "loggedOut", tiers: "demo" },
      { id: "loggedIn", tiers: "free" },
      { id: "paid", tiers: "pro" },
      { id: "admin", tiers: "pro" },
    ],
  },
  {
    id: "functions",
    min: "12rem",
    surface: "net",
    mono: true,
    items: [
      { id: "users", name: "users.ts", tiers: SIGNED_IN },
      { id: "entitlement", name: "entitlement.ts", tiers: SIGNED_IN },
      { id: "photoEdits", name: "photoEdits.ts", tiers: SIGNED_IN },
      { id: "ai", name: "ai.ts", tiers: "pro" },
      { id: "aiJobs", name: "aiJobs.ts", tiers: "pro" },
      { id: "aiJobFiles", name: "aiJobFiles.ts", tiers: "pro" },
      { id: "shares", name: "shares.ts", tiers: SIGNED_IN },
      { id: "trash", name: "trash.ts", tiers: SIGNED_IN },
      { id: "transfers", name: "transfers.ts", tiers: SIGNED_IN },
      { id: "pairSessions", name: "pairSessions.ts", tiers: EVERYONE },
      { id: "storageUsage", name: "storageUsage.ts", tiers: SIGNED_IN },
      { id: "mcp", name: "mcp*.ts", tiers: SIGNED_IN },
      { id: "textHistory", name: "textHistory.ts", tiers: SIGNED_IN },
      { id: "sync", name: "sync.ts", tiers: SIGNED_IN },
      { id: "userColors", name: "userColors.ts", tiers: SIGNED_IN },
      { id: "stripe", name: "stripe.ts · subscriptions.ts", tiers: SIGNED_IN },
      { id: "http", name: "http.ts", tiers: "pro" },
    ],
  },
  {
    id: "storage",
    min: "16rem",
    surface: "wasm",
    items: [
      { id: "indexedDb", name: "IndexedDB (Dexie)", tiers: EVERYONE },
      { id: "fileStorage", name: "Convex File Storage", tiers: SIGNED_IN },
    ],
  },
  {
    id: "ai",
    min: "12rem",
    surface: "net",
    mono: true,
    items: [
      { id: "rembg", name: "cjwbw/rembg", tiers: "pro" },
      { id: "ocr", name: "text-extract-ocr", tiers: "pro" },
      { id: "removeObject", name: "remove-object", tiers: "pro" },
      {
        id: "create",
        line: "Flux Schnell · Dev · 1.1 Pro · Kontext Pro · SD 3.5 Large · Ideogram v3 Turbo",
        tiers: "pro",
      },
      { id: "upscale", name: "Real-ESRGAN", tiers: "planned", soon: true },
    ],
  },
  {
    id: "events",
    min: "16rem",
    surface: "net",
    items: [
      { id: "stripeHook", tiers: "pro" },
      { id: "replicateHook", tiers: "pro" },
    ],
  },
];

/** A part's name and the line under it, in the reader's language. */
function partWords(part: Part) {
  const t = words(architecture);
  return {
    title: part.name === undefined ? t(`part.${part.id}.title`) : part.name,
    sub: part.line === undefined ? t(`part.${part.id}.sub`, FACTS) : part.line,
  };
}

/** Fig. 3: one edit through the op-log pipeline (docs/02-Architecture.md). */
const PIPELINE = ["draw", "commit", "record", "save", "undo"] as const;

/** The decisions that shape these drawings, from docs/adr. */
const WHY: { id: IdsOf<"why", "q">; adr?: string }[] = [
  { id: "binary" },
  { id: "codecs" },
  { id: "undo", adr: "ADR-013" },
  { id: "fallback", adr: "ADR-005" },
  { id: "plugin", adr: "ADR-076" },
  { id: "switches", adr: "ADR-017" },
  { id: "checks" },
  { id: "deploys" },
];

/* Presentation only — which outside system a table belongs to. The fields,
 * types and indexes all come from data/schema.ts. */
type Badge = { name: string } | { key: "users" | "shares" | "shareViews" | "pairSessions" | "mcpCalls" };
const TABLE_BADGE: Record<string, Badge> = {
  users: { key: "users" },
  subscriptions: { name: "Stripe" },
  shares: { key: "shares" },
  share_views: { key: "shareViews" },
  ai_jobs: { name: "Replicate" },
  transfers: { name: "Beta" },
  pair_sessions: { key: "pairSessions" },
  mcp_calls: { key: "mcpCalls" },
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

const FIGS = ["map", "parts", "signal", "database"] as const;
type Fig = (typeof FIGS)[number];
const figNumber = (id: Fig) => FIGS.indexOf(id) + 1;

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
  id,
  heading,
  children,
}: {
  id: Fig;
  heading: ReactNode;
  children: ReactNode;
}) {
  const t = words(architecture);
  return (
    <header className="ar-head">
      <h2 className="ar-h2">
        <span className="ar-fig">
          {t("fig.head", { number: figNumber(id), title: t(`fig.${id}`) })}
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

function SchemaTable({ table, dim }: { table: Table; dim: string }) {
  const t = words(architecture);
  const [all, setAll] = useState(false);
  const fields = all ? table.fields : table.fields.slice(0, FIELDS_SHOWN);
  const more = table.fields.length - FIELDS_SHOWN;
  const id = `ar-tbl-${table.name}`;
  const badge = TABLE_BADGE[table.name];
  return (
    <article className={`ar-tbl${dim}`}>
      <h3>
        <DbIcon />
        <span>{table.name}</span>
        {badge && <em>{"name" in badge ? badge.name : t(`badge.${badge.key}`)}</em>}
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
          {all ? t("table.fewer") : t("table.more", { count: more })}
        </button>
      )}
      <p className="ar-idx">idx&nbsp; {table.indexes.join(" · ") || t("table.noIndexes")}</p>
    </article>
  );
}

export default function Architecture() {
  const t = words(architecture);
  const [tier, setTier] = useState<Tier>("all");
  const dim = (tiers: string) =>
    tier !== "all" && !tiers.split(/\s+/).includes(tier) ? " ar-dim" : "";

  return (
    <>
      <PageOpening
        eyebrow={t("eyebrow", { version: LATEST.version, date: formatDay(LATEST.date) })}
        title={t("title")}
        lede={t("lede")}
        tiles={
          <>
            <div
              role="group"
              aria-label={t("filter.label")}
              className="ih-tiles"
            >
              {FILTERS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`ih-tile${tier === id ? " ih-on" : ""}`}
                  aria-pressed={tier === id}
                  onClick={() => setTier(id)}
                >
                  <strong>{t(`filter.${id}`)}</strong>
                  <span>{t(`filter.${id}.sub`)}</span>
                </button>
              ))}
            </div>
            <p role="status" className="ar-note">
              {t(`note.${tier}`)}
            </p>
          </>
        }
        take={
          /* A download rather than a live render: mermaid's color parser
             rejects OKLCH outright, so theming it from these tokens would mean
             a second hex palette plus ~1MB of CDN to draw what the hand-built
             map below already says. The PDF is the same flowchart drawn and
             laid out on one page, for anyone without a mermaid renderer:
             scripts/gen-mermaid-pdf.mjs, which refuses to write a page where
             anything overlaps. */
          <TakeAway
            links={[
              {
                label: t("take.mermaid"),
                href: "/system-architecture.mermaid",
                download: "system-architecture.mermaid",
                type: "text/vnd.mermaid",
              },
              {
                label: t("take.pdf"),
                href: "/system-architecture.pdf",
                download: "system-architecture.pdf",
                type: "application/pdf",
              },
              {
                label: t("take.doc"),
                href: `${GITHUB_URL}/blob/master/docs/02-Architecture.md`,
                away: true,
              },
            ]}
            foot={t("take.foot")}
          />
        }
      />

      <section className="ih-pad-b2xl ar-map" aria-label={t("fig.map")}>
        <div className="ar-sheet">
          <div className="ar-sheet__in">
            {/* NOT "fully functional offline". A precache service worker is
                written and ships dark (ADR-049), so a cold load with no network
                still fails. Restore an offline claim only when the SW ships. */}
            <div className="ar-plane">
              <p className="ar-tab">
                <Rich text={t("browser.tab", { size: formatNumber(ENGINE_KB) })} tags={{ span: (s) => <span>{s}</span> }} />
              </p>
              <div className="ar-planes">
                <article className="ar-node ar-node--ui">
                  <span className="ar-term" aria-hidden="true" />
                  <h3>{t("ui.title")}</h3>
                  <p className="ar-node__sub">
                    React 19 · TypeScript · Vite · Tailwind v4
                  </p>
                  <ul className="ar-list">
                    <li>{t("ui.shell")}</li>
                    <li>{t("ui.registry", { count: TOOL_MODULES })}</li>
                    <li>{t("ui.hooks")}</li>
                    <li>
                      {t("ui.stores", {
                        count: STORES.length,
                        names: STORES.map((id) => t(`store.${id}`)).join(" · "),
                      })}
                    </li>
                  </ul>
                </article>
                <span className="ar-wire" aria-hidden="true" />
                <article className="ar-node ar-node--wasm">
                  <span className="ar-term" aria-hidden="true" />
                  <h3>{t("compute.title")}</h3>
                  <p className="ar-node__sub">{t("compute.sub")}</p>
                  <ul className="ar-list">
                    <li>
                      <Rich text={t("compute.engine")} tags={{ b: (s) => <strong>{s}</strong> }} />
                    </li>
                    <li>
                      <Rich text={t("compute.wasm")} tags={{ b: (s) => <strong>{s}</strong> }} />
                    </li>
                    <li>
                      <Rich text={t("compute.describer")} tags={{ b: (s) => <strong>{s}</strong> }} />
                    </li>
                    <li>{t("compute.codec")}</li>
                    <li>{t("compute.fonts")}</li>
                    <li className="ar-plan">{t("compute.rayon")}</li>
                    <li className="ar-plan">{t("compute.webgpu")}</li>
                  </ul>
                </article>
                <span className="ar-wire" aria-hidden="true" />
                <article className="ar-node ar-node--ui">
                  <span className="ar-term" aria-hidden="true" />
                  <h3>{t("persist.title")}</h3>
                  <p className="ar-node__sub">IndexedDB · Dexie</p>
                  <ul className="ar-list">
                    <li>{t("persist.originals")}</li>
                    <li>{t("persist.opLogs", { version: OP_FORMAT })}</li>
                    <li>{t("persist.manifest")}</li>
                    <li>{t("persist.cache")}</li>
                  </ul>
                </article>
              </div>
              <p className="ar-foot">{t("browser.foot")}</p>
            </div>

            <div className="ar-cut" aria-hidden="true">
              <span className="ar-cut__scissors">&#9986;</span>
              <span className="ar-cut__rule" />
              <span>{t("cut")}</span>
              <span className="ar-cut__rule" />
            </div>

            {/* Not dimmed as a whole: Pair a phone is open to a logged-out
                visitor, so each node dims itself instead. */}
            <div className="ar-plane ar-plane--net">
              <p className="ar-tab">
                <Rich text={t("network.tab")} tags={{ span: (s) => <span>{s}</span> }} />
              </p>
              <div className="ar-edge">
                {EDGE.map((part) => {
                  const { title, sub } = partWords(part);
                  return (
                    <article
                      key={part.id}
                      className={`ar-node ar-node--net${dim(part.tiers)}`}
                    >
                      <span className="ar-term" aria-hidden="true" />
                      <h3>{title}</h3>
                      <p>{sub}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
          <TitleBlock
            cells={[
              [t("strip.fig"), t("strip.fig.value", { number: figNumber("map"), total: FIGS.length })],
              [t("strip.title"), t("fig.map")],
              [t("strip.solid"), t("strip.solid.value")],
              [t("strip.dashed"), t("strip.dashed.value")],
              [t("strip.rev"), LATEST.version],
            ]}
          />
        </div>
      </section>

      <section className="ih-pad-2xl ar-section">
        <FigHead id="parts" heading={t("parts.heading")}>
          <Rich text={t("parts.deck")} tags={{ b: (s) => <strong>{s}</strong> }} />
        </FigHead>
        {GROUPS.map((g, i) => (
          <div key={g.id} className="ar-group">
            <div className="ar-group__head">
              <p className="ar-kicker">
                {t("parts.count", { group: i + 1, count: g.items.length })}
              </p>
              <h3>{t(`group.${g.id}`)}</h3>
              {g.id !== "storage" && <p className="ar-group__muted">{t(`group.${g.id}.sub`)}</p>}
            </div>
            <div
              className={`ar-group__grid${g.min === "16rem" ? " ih-grid-16" : ""}`}
              style={{ "--min": g.min } as CSSProperties}
            >
              {g.items.map((part) => {
                const { title, sub } = partWords(part);
                return (
                  <article
                    key={part.id}
                    className={`ar-chip ar-s-${g.surface}${g.mono ? " ar-mono" : ""}${dim(part.tiers)}`}
                  >
                    <h4>{title}</h4>
                    <p>{sub}</p>
                    {part.soon && <span className="ar-soon">{t("parts.soon")}</span>}
                  </article>
                );
              })}
            </div>
          </div>
        ))}
        <p className="ar-small">
          <Rich text={t("parts.foot")} tags={{ code: (s) => <code>{s}</code> }} />
        </p>
      </section>

      <section className="ih-pad-2xl ar-section">
        <FigHead id="signal" heading={t("signal.heading")}>
          {t("signal.deck")}
        </FigHead>
        <div className="ar-sheet">
          <ol className="ar-path">
            {PIPELINE.map((id, i) => (
              <li key={id} className="ar-path__step">
                {i > 0 && <span className="ar-wire" aria-hidden="true" />}
                <article className="ar-node ar-node--step">
                  <p className="ar-kicker">
                    {String(i + 1).padStart(2, "0")} · {t(`step.${id}.stage`)}
                  </p>
                  <h3>{t(`step.${id}.title`)}</h3>
                  <p>{t(`step.${id}.text`)}</p>
                </article>
              </li>
            ))}
          </ol>
          <TitleBlock
            cells={[
              [t("strip.fig"), t("strip.fig.value", { number: figNumber("signal"), total: FIGS.length })],
              [t("strip.title"), t("strip.pipeline")],
              [t("strip.calls"), t("strip.calls.value")],
              [t("strip.since"), "v7.36"],
            ]}
          />
        </div>
        <div className="ar-why__head">
          <h3>{t("why.title")}</h3>
          <p className="ar-small">
            <Rich text={t("why.deck")} tags={{ code: (s) => <code>{s}</code> }} />
          </p>
        </div>
        <div className="ar-why ih-grid-16">
          {WHY.map(({ id, adr }) => (
            <article key={id} className="ar-chip ar-s-ui">
              <h4>{t(`why.${id}.q`)}</h4>
              <p>{t(`why.${id}.a`)}</p>
              {adr && <p className="ar-adr">{adr}</p>}
            </article>
          ))}
        </div>
      </section>

      <section id="schema" className="ih-pad-2xl ar-section">
        <FigHead id="database" heading={t("schema.heading")}>
          <Rich text={t("schema.deck")} tags={{ code: (s) => <code>{s}</code> }} />
        </FigHead>
        <div className="ar-sheet ar-rels">
          <span className="ar-root">
            <DbIcon /> users
          </span>
          <span className="ar-rels__wire" aria-hidden="true" />
          <ul className="ar-rels__list" aria-label={t("schema.relations")}>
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
          {TABLES.map((table) => (
            <SchemaTable key={table.name} table={table} dim={dim(table.tiers)} />
          ))}
        </div>
      </section>

      {/* The argument, then the source that backs it. The files to take away
          sit in the opening. */}
      <section className="ih-pad-2xl ar-section ar-coda-sec">
        <div className="ar-coda__text">
          <h2 className="ar-h2 ar-h2--sm">{t("coda.title")}</h2>
          <p className="ar-coda__lede">{t("coda.lede")}</p>
          <p className="ar-small">
            <Rich text={t("coda.source")} tags={{ code: (s) => <code>{s}</code> }} />
          </p>
        </div>
      </section>
    </>
  );
}
