import { useState } from "react";
import { pricing } from "../i18n/en-US/pricing";
import { site } from "../i18n/en-US/site";
import { Link, editorUrl } from "../i18n/Link";
import { words } from "../i18n/words";
import { PRO_OPEN } from "../site/flags";

/* /pricing, ported from the 2026-12 mock-up.
 *
 * The tier limits below are the ones app/src/lib/tiers.ts enforces. A number
 * that changes there has to change here too, in every language: the numbers are
 * in i18n/{en-US,es,fr}/pricing.ts, and nothing reads them automatically.
 */

type TierKey = "demo" | "free" | "pro";
type Tier = "all" | TierKey;

type Key = keyof typeof pricing.messages;
type Of<P extends string> = Extract<Key, `${P}.${string}`>;

interface Card {
  key: TierKey;
  /** The tag says whether this tier costs us a server. */
  server: boolean;
  perks: Of<"perk">[];
  cta: Of<"tier">;
}

const CARDS: Card[] = [
  {
    key: "demo",
    server: false,
    perks: ["perk.tools", "perk.layers.8", "perk.gallery.12", "perk.browser", "perk.signup"],
    cta: "tier.demo.cta",
  },
  {
    key: "free",
    server: false,
    perks: ["perk.copy", "perk.originals", "perk.gallery.24", "perk.storage.100", "perk.layers.8"],
    cta: "tier.free.cta",
  },
  {
    key: "pro",
    server: true,
    perks: ["perk.storage.5", "perk.layers.16", "perk.removal", "perk.ocr", "perk.passes", "perk.gallery.100"],
    // Signups are not open (app/src/lib/billing.ts turns checkout off, and
    // convex/stripe.ts refuses it), so while PRO_OPEN is false this is a label,
    // not a link: a button that cannot do what it says is worse than none.
    cta: PRO_OPEN ? "tier.pro.cta" : "tier.pro.closed",
  },
];

const Y = "yes";
const N = "—";
type Cell = typeof Y | typeof N | Of<"cell">;

interface Row {
  feature: Of<"row">;
  sub?: Of<"row">;
  cells: [Cell, Cell, Cell];
}

const row = (feature: Row["feature"], cells: Row["cells"], sub?: Row["sub"]): Row => ({ feature, cells, sub });

/** The page shows `title` and `where` (it runs) apart. `id` is the jump link's
 *  target. */
const MATRIX: { id: string; title: Of<"group">; where?: Of<"group">; rows: Row[] }[] = [
  {
    id: "m-tools",
    title: "group.tools.title",
    where: "group.tools.where",
    rows: [
      row("row.clone", [Y, Y, Y]),
      row("row.brush", [Y, Y, Y]),
      row("row.stabilizer", [Y, Y, Y], "row.stabilizer.sub"),
      row("row.shapes", [Y, Y, Y]),
      row("row.pen", [Y, Y, Y], "row.pen.sub"),
      row("row.selection", [Y, Y, Y], "row.selection.sub"),
      row("row.perspective", [Y, Y, Y], "row.perspective.sub"),
      row("row.redact", [Y, Y, Y]),
      row("row.eraser", [Y, Y, Y], "row.eraser.sub"),
      row("row.brightness", [Y, Y, Y]),
      row("row.levels", [Y, Y, Y], "row.levels.sub"),
      row("row.presets", [Y, Y, Y], "row.presets.sub"),
      row("row.crop", [Y, Y, Y]),
      row("row.layers", ["cell.layers.8", "cell.layers.8", "cell.layers.16"], "row.layers.sub"),
      row("row.undo", [Y, Y, Y]),
      row("row.voice", [Y, Y, Y], "row.voice.sub"),
      row("row.export", [Y, Y, Y]),
      row("row.camera", [Y, Y, Y], "row.camera.sub"),
      row("row.ora", [Y, Y, Y], "row.ora.sub"),
      row("row.batch", [Y, Y, Y], "row.batch.sub"),
    ],
  },
  {
    id: "m-gallery",
    title: "group.gallery.title",
    rows: [
      row("row.gallery", ["cell.images.12", "cell.images.24", "cell.images.100"]),
      row("row.compress", [Y, Y, Y], "row.compress.sub"),
      row("row.pair", [Y, Y, Y], "row.pair.sub"),
      row("row.persistence", [Y, Y, Y], "row.persistence.sub"),
      row("row.copy", [N, Y, Y], "row.copy.sub"),
      row("row.originals", ["cell.device", "cell.device", "cell.device"]),
      row("row.quota", [N, "cell.mb.100", "cell.gb.5"]),
    ],
  },
  {
    id: "m-cloud",
    title: "group.cloud.title",
    rows: [
      row("row.history", [N, Y, Y]),
      row("row.annotations", [N, Y, Y]),
      row("row.share", [N, Y, Y]),
      row("row.trash", [N, "cell.days.7", "cell.days.30"], "row.trash.sub"),
      row("row.transfer", [N, Y, Y], "row.transfer.sub"),
    ],
  },
  {
    id: "m-ai",
    title: "group.ai.title",
    where: "group.ai.where",
    rows: [
      row("row.background", [N, N, Y], "row.background.sub"),
      row("row.object", [N, N, Y], "row.object.sub"),
      row("row.ocr", [N, N, Y], "row.ocr.sub"),
      row("row.create", [N, N, Y], "row.create.sub"),
      row("row.daily", [N, N, "cell.day.50"], "row.daily.sub"),
      row("row.monthly", [N, N, "cell.month.300"], "row.monthly.sub"),
    ],
  },
];

const TILES: Tier[] = ["all", ...CARDS.map((c) => c.key)];

const COLS: TierKey[] = ["demo", "free", "pro"];

const cellClass = (t: string) => (t === Y ? "pc-yes" : t === N ? "pc-no" : "pc-val");

const accent = "oklch(44% 0.17 45)";

const h2Big = {
  fontSize: "clamp(2rem, 2.6vw + 1rem, 3.2rem)",
  lineHeight: 1.04,
  letterSpacing: "-0.03em",
  textWrap: "balance",
} as const;

function TierCard({ card, dim }: { card: Card; dim: string }) {
  const t = words(pricing);
  const closed = card.key === "pro" && !PRO_OPEN;
  return (
    <article className={`pc-card${card.server ? " pc-card--srv" : ""}${dim}`}>
      <p className="pc-tab">{t(card.server ? "tier.server" : `tier.${card.key}.tag`)}</p>
      <h2 style={{ fontSize: "var(--text-xl)", letterSpacing: "-0.02em" }}>{t(`tier.${card.key}.name`)}</h2>
      <p style={{ display: "flex", alignItems: "baseline", gap: "var(--space-xs)" }}>
        <span style={{ fontSize: "clamp(2.6rem, 3vw + 1rem, 3.6rem)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>
          {t(`tier.${card.key}.price`)}
        </span>
        <span style={{ font: "500 var(--text-sm) var(--font-outlier)", color: "var(--b-ink-2)" }}>{t(`tier.${card.key}.unit`)}</span>
      </p>
      <ul className="pc-perks">
        {card.perks.map((p) => (
          <li key={p}>{t(p)}</li>
        ))}
      </ul>
      <p style={{ marginTop: "auto", paddingTop: "var(--space-sm)" }}>
        {closed ? (
          <span className="pc-closed">{t(card.cta)}</span>
        ) : (
          <a className="cta cta--ink-outline pc-cta" href={editorUrl()}>
            {t(card.cta)}
          </a>
        )}
      </p>
    </article>
  );
}

export default function Pricing() {
  const t = words(pricing);
  // Dims rather than hides. The matrix is a comparison, and hiding the other
  // two columns would leave one column to compare against nothing.
  const [tier, setTier] = useState<Tier>("all");
  const dim = (k: TierKey) => (tier !== "all" && tier !== k ? " pc-dim" : "");

  return (
    <>
      <header
        className="ih-opening"
        style={{
          padding: "var(--space-xl) var(--page-gutter) var(--space-lg)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "var(--space-lg) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
          <p style={{ font: "500 var(--text-xs) var(--font-outlier)", letterSpacing: ".08em", textTransform: "uppercase", color: accent }}>
            {t("eyebrow")}
          </p>
          <p aria-hidden="true" className="pc-zero">
            {t("zero")}
          </p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            {t("heading")}
          </h1>
        </div>
        <div style={{ flex: "0 1 25rem", display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
          <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
            {t("lede")}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
            <a className="cta cta--ink cta--lg" href={editorUrl()}>
              {words(site)("editor.open")}
            </a>
            <a className="cta cta--ink-outline cta--lg" href="#matrix">
              {t("compare")}
            </a>
          </div>
        </div>
      </header>

      <section
        className="ih-pad-b2xl"
        aria-label={t("tiers.label")}
        style={{ padding: "0 var(--page-gutter) var(--space-2xl)", display: "flex", flexDirection: "column", gap: "var(--space-xl)" }}
      >
        <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.4, letterSpacing: "-0.01em", maxWidth: "56ch", textWrap: "pretty" }}>
          {t("gates")}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-lg) var(--space-md)" }}>
          {CARDS.map((c) => (
            <TierCard key={c.key} card={c} dim={dim(c.key)} />
          ))}
        </div>
        <div className="pc-sheet">
          <div className="pc-zone">
            <p className="pc-zone__label">{t("zone.local")}</p>
            <p className="pc-zone__text">
              {t("zone.local.body")}
            </p>
          </div>
          <div aria-hidden="true" className="pc-line">
            <span />
            <span>
              {t("bill.1")}
              <br />
              {t("bill.2")}
            </span>
            <span />
          </div>
          <div className="pc-zone pc-zone--srv">
            <p className="pc-zone__label" style={{ color: accent }}>
              {t("zone.server")}
            </p>
            <p className="pc-zone__text">
              {t("zone.server.body")}
            </p>
          </div>
        </div>
      </section>

      <section
        id="matrix"
        className="ih-pad-2xl"
        aria-labelledby="pc-matrix-h"
        style={{
          padding: "var(--space-2xl) var(--page-gutter)",
          borderTop: "1px solid var(--b-rule-soft)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-lg)",
        }}
      >
        <header style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "var(--space-sm) var(--space-2xl)" }}>
          <h2 id="pc-matrix-h" style={{ ...h2Big, flex: "1 1 20rem" }}>
            {t("matrix.heading")}
          </h2>
          <p style={{ flex: "0 1 28rem", fontSize: "var(--text-sm)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
            {t("matrix.lede")}
          </p>
        </header>

        <div role="group" aria-label={t("tiles.label")} style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
          {TILES.map((k) => (
            <button
              key={k}
              type="button"
              className={`pc-tile${tier === k ? " pc-on" : ""}`}
              aria-pressed={tier === k}
              onClick={() => setTier(k)}
            >
              <strong>{t(`tile.${k}`)}</strong>
              <span>{k === "all" ? t("tile.count", { count: CARDS.length }) : t(k === "pro" ? "tier.pro.tag" : `tier.${k}.name`)}</span>
            </button>
          ))}
        </div>

        <nav aria-label={t("jump.label")} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-xs)" }}>
          <span className="pc-jumplabel">{t("jump")}</span>
          {MATRIX.map((g) => (
            <a key={g.id} className="pc-jump" href={`#${g.id}`}>
              {t(g.title)} · {g.rows.length}
            </a>
          ))}
        </nav>

        <div role="table" aria-label={t("table.label")} className="pc-table">
          <div role="rowgroup">
            <div role="row" className="pc-row pc-headrow">
              <span role="columnheader" style={{ textAlign: "left" }}>
                {t("table.feature")}
              </span>
              {COLS.map((k) => (
                <span key={k} role="columnheader" className={dim(k).trim() || undefined}>
                  {t(`tier.${k}.name`)}
                </span>
              ))}
            </div>
          </div>
          {MATRIX.map((g) => (
            <div role="rowgroup" key={g.id}>
              <div role="row" className="pc-grp" id={g.id}>
                <span role="rowheader" aria-colspan={4}>
                  <h3>{t(g.title)}</h3>
                  {g.where && <span className="pc-where">{t(g.where)}</span>}
                </span>
              </div>
              {g.rows.map((r) => (
                <div role="row" className="pc-row" key={r.feature}>
                  <p role="rowheader" style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "var(--text-sm)" }}>{t(r.feature)}</strong>
                    {r.sub && <span className="pc-sub">{t(r.sub)}</span>}
                  </p>
                  {r.cells.map((c, i) => (
                    <span key={COLS[i]} role="cell" className={cellClass(c) + dim(COLS[i])}>
                      {c === Y ? (
                        <>
                          <span aria-hidden="true">&#10003;</span>
                          <span className="visually-hidden">{t("yes")}</span>
                        </>
                      ) : c === N ? (
                        <>
                          <span aria-hidden="true">{N}</span>
                          <span className="visually-hidden">{t("no")}</span>
                        </>
                      ) : (
                        t(c)
                      )}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section
        className="ih-pad-2xl"
        style={{
          padding: "var(--space-2xl) var(--page-gutter)",
          borderTop: "1px solid var(--b-rule-soft)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "var(--space-lg) var(--space-3xl)",
        }}
      >
        <h2 style={{ ...h2Big, flex: "1 1 20rem", maxWidth: "14ch" }}>{t("why.heading")}</h2>
        <div style={{ flex: "1 1 26rem", maxWidth: "36rem", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--space-md)" }}>
          <p style={{ fontSize: "var(--text-md)", lineHeight: 1.55, color: "var(--b-ink-2)", textWrap: "pretty" }}>
            {t("why.body")}
          </p>
          <Link className="cta cta--ink-outline" to="/architecture">
            {t("why.link")}
          </Link>
        </div>
      </section>
    </>
  );
}
