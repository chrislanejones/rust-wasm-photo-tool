import { useState } from "react";
import { Link } from "react-router";
import { EDITOR_URL } from "../config";
import { PRO_OPEN } from "../site/flags";

/* /pricing, ported from the 2026-12 mock-up.
 *
 * The tier limits below are the ones app/src/lib/tiers.ts enforces. A number
 * that changes there has to change here too; nothing reads it automatically.
 */

type TierKey = "demo" | "free" | "pro";
type Tier = "all" | TierKey;

interface Card {
  key: TierKey;
  name: string;
  tag: string;
  /** The tag says whether this tier costs us a server. */
  server: boolean;
  price: string;
  unit: string;
  perks: string[];
  cta: string;
}

const CARDS: Card[] = [
  {
    key: "demo",
    name: "Demo",
    tag: "no account",
    server: false,
    price: "$0",
    unit: "forever",
    perks: [
      "Every editing tool",
      "8 layers per image",
      "12-photo gallery",
      "Edits kept in this browser",
      "No signup",
    ],
    cta: "Try it now",
  },
  {
    key: "free",
    name: "Free",
    tag: "signed in",
    server: false,
    price: "$0",
    unit: "per month",
    perks: [
      "A copy of your edits in the cloud",
      "Originals stay on your device",
      "24-photo gallery",
      "100 MB of cloud storage",
      "8 layers per image",
    ],
    cta: "Create account",
  },
  {
    key: "pro",
    name: "Pro",
    tag: "$10 / month",
    server: true,
    price: "$10",
    unit: "per month",
    perks: [
      "5 GB of cloud storage",
      "16 layers per image",
      "Background and object removal",
      "Read text out of an image",
      "50 AI passes a day, 300 a month",
      "100-photo gallery",
    ],
    // Signups are not open (app/src/lib/billing.ts turns checkout off, and
    // convex/stripe.ts refuses it), so while PRO_OPEN is false this is a label,
    // not a link: a button that cannot do what it says is worse than none.
    cta: PRO_OPEN ? "Start Pro" : "Not open yet",
  },
];

const Y = "yes";
const N = "—";

interface Row {
  feature: string;
  sub?: string;
  cells: [string, string, string];
}

const row = (feature: string, cells: [string, string, string], sub?: string): Row => ({
  feature,
  cells,
  sub,
});

/** `name` is "Title — where it runs"; the page shows the two parts apart.
 *  `short` labels the jump link, and `id` is its target. */
const MATRIX: { id: string; short: string; name: string; rows: Row[] }[] = [
  {
    id: "m-tools",
    short: "Editing tools",
    name: "Editing tools — on your machine, free on every tier",
    rows: [
      row("Clone stamp", [Y, Y, Y]),
      row("Paint / brush", [Y, Y, Y]),
      row("Stroke stabilizer", [Y, Y, Y], "paint, pen, eraser, blur, redact"),
      row("Arrows, shapes, text, emoji", [Y, Y, Y]),
      row("Bézier pen", [Y, Y, Y], "re-editable paths"),
      row("Selection", [Y, Y, Y], "wand, lasso, color range, edge-aware"),
      row("Perspective, distort, skew", [Y, Y, Y], "the whole layer, text and shapes still editable"),
      row("Blur, pixelate and black-box redaction", [Y, Y, Y]),
      row("Magic eraser", [Y, Y, Y], "PatchMatch, on your machine"),
      row("Brightness / contrast", [Y, Y, Y]),
      row("Levels", [Y, Y, Y], "against a live histogram"),
      row("Color presets", [Y, Y, Y], "one click, one undo step"),
      row("Crop / resize", [Y, Y, Y]),
      row("Layers", ["8 per image", "8 per image", "16 per image"], "client-side stack"),
      row("Undo / redo", [Y, Y, Y]),
      row("Voice commands", [Y, Y, Y], "Beta · say or type a command; your browser turns speech into text"),
      row("Export PNG · JPEG · WebP · AVIF", [Y, Y, Y]),
      row("Camera info on export", [Y, Y, Y], "keep all, remove location, or remove all"),
      row("OpenRaster export and import", [Y, Y, Y], "layers intact, opens in Krita"),
      row("Batch", [Y, Y, Y], "crop, resize, redact, logo, text, rename, AI rename, strip info — all local"),
    ],
  },
  {
    id: "m-gallery",
    short: "Gallery and storage",
    name: "Gallery and storage",
    rows: [
      row("Gallery", ["12 images", "24 images", "100 images"]),
      row("Compress Image / Compress All", [Y, Y, Y], "one click, in the gallery"),
      row("Pair a phone", [Y, Y, Y], "Beta · photos go straight between the two, no sign-in"),
      row("Edit persistence", [Y, Y, Y], "kept in this browser between visits"),
      row("Off-device copy of your edits", [N, Y, Y], "once you sign in"),
      row("Original files", ["on your device", "on your device", "on your device"]),
      row("Cloud storage quota", [N, "100 MB", "5 GB"]),
    ],
  },
  {
    id: "m-cloud",
    short: "Your data in the cloud",
    name: "Your data in the cloud",
    rows: [
      row("Persistent history", [N, Y, Y]),
      row("Annotations sync", [N, Y, Y]),
      row("Share links", [N, Y, Y]),
      row("Trash for share links", [N, "7 days", "30 days"], "Beta · restore a deleted link"),
      row("Send photos from your phone", [N, Y, Y], "Beta · counts toward storage while it waits"),
    ],
  },
  {
    id: "m-ai",
    short: "AI features",
    name: "AI features — run on a server, billed to us",
    rows: [
      row("Background removal", [N, N, Y], "rembg"),
      row("Object removal", [N, N, Y], "LaMa"),
      row("Read text out of an image", [N, N, Y], "OCR"),
      row("Create AI Image", [N, N, Y], "six models, from a prompt"),
      row("Daily AI passes", [N, N, "50 a day"], "resets every 24 hours"),
      row("Monthly AI passes", [N, N, "300 a month"], "resets every 30 days"),
    ],
  },
];

const TILE_LABEL: Record<TierKey, string> = { demo: "Logged out", free: "Logged in", pro: "Pro" };

const TILES: { key: Tier; label: string; count: string }[] = [
  { key: "all", label: "All", count: `${CARDS.length} tiers` },
  ...CARDS.map((c) => ({ key: c.key, label: TILE_LABEL[c.key], count: c.key === "pro" ? c.tag : c.name })),
];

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
  const closed = card.key === "pro" && !PRO_OPEN;
  return (
    <article className={`pc-card${card.server ? " pc-card--srv" : ""}${dim}`}>
      <p className="pc-tab">{card.server ? "runs on our servers" : card.tag}</p>
      <h2 style={{ fontSize: "var(--text-xl)", letterSpacing: "-0.02em" }}>{card.name}</h2>
      <p style={{ display: "flex", alignItems: "baseline", gap: "var(--space-xs)" }}>
        <span style={{ fontSize: "clamp(2.6rem, 3vw + 1rem, 3.6rem)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>
          {card.price}
        </span>
        <span style={{ font: "500 var(--text-sm) var(--font-outlier)", color: "var(--b-ink-2)" }}>{card.unit}</span>
      </p>
      <ul className="pc-perks">
        {card.perks.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p style={{ marginTop: "auto", paddingTop: "var(--space-sm)" }}>
        {closed ? (
          <span className="pc-closed">{card.cta}</span>
        ) : (
          <a className="cta cta--ink-outline pc-cta" href={EDITOR_URL}>
            {card.cta}
          </a>
        )}
      </p>
    </article>
  );
}

export default function Pricing() {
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
            Pricing
          </p>
          <p aria-hidden="true" className="pc-zero">
            $0
          </p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            Edit photos for free.
          </h1>
        </div>
        <div style={{ flex: "0 1 25rem", display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
          <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
            Not a trial and not a loss-leader. The editor runs on your own computer, so it costs us nothing
            per person. There is no version of this where we charge you for a crop.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
            <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
              Open the editor
            </a>
            <a className="cta cta--ink-outline cta--lg" href="#matrix">
              Compare the tiers
            </a>
          </div>
        </div>
      </header>

      <section
        className="ih-pad-b2xl"
        aria-label="Tiers"
        style={{ padding: "0 var(--page-gutter) var(--space-2xl)", display: "flex", flexDirection: "column", gap: "var(--space-xl)" }}
      >
        <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.4, letterSpacing: "-0.01em", maxWidth: "56ch", textWrap: "pretty" }}>
          The gates are not on the tools. They sit where our own bill lands: keeping a copy of your edits,
          cloud storage, and the AI jobs we pay a server to run.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-lg) var(--space-md)" }}>
          {CARDS.map((c) => (
            <TierCard key={c.key} card={c} dim={dim(c.key)} />
          ))}
        </div>
        <div className="pc-sheet">
          <div className="pc-zone">
            <p className="pc-zone__label">Your machine · $0 on every tier</p>
            <p className="pc-zone__text">
              Every editing tool, layers, undo, export to PNG, JPEG, WebP and AVIF, OpenRaster, and all
              of Batch. None of it touches a server, so none of it has a price.
            </p>
          </div>
          <div aria-hidden="true" className="pc-line">
            <span />
            <span>
              the bill
              <br />
              starts here
            </span>
            <span />
          </div>
          <div className="pc-zone pc-zone--srv">
            <p className="pc-zone__label" style={{ color: accent }}>
              Our servers · where the tiers differ
            </p>
            <p className="pc-zone__text">
              An off-device copy of your edits, cloud storage, share links, and the AI jobs: background
              removal, object removal, reading text, and creating images.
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
            What each tier actually gets
          </h2>
          <p style={{ flex: "0 1 28rem", fontSize: "var(--text-sm)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
            Editing runs on your machine on every tier. Only the server-backed rows differ. Pick a tier to
            bring its column forward.
          </p>
        </header>

        <div role="group" aria-label="Bring one tier forward" style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
          {TILES.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`pc-tile${tier === t.key ? " pc-on" : ""}`}
              aria-pressed={tier === t.key}
              onClick={() => setTier(t.key)}
            >
              <strong>{t.label}</strong>
              <span>{t.count}</span>
            </button>
          ))}
        </div>

        <nav aria-label="Jump to a group" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-xs)" }}>
          <span className="pc-jumplabel">Jump to</span>
          {MATRIX.map((g) => (
            <a key={g.id} className="pc-jump" href={`#${g.id}`}>
              {g.short} · {g.rows.length}
            </a>
          ))}
        </nav>

        <div role="table" aria-label="Features by tier" className="pc-table">
          <div role="rowgroup">
            <div role="row" className="pc-row pc-headrow">
              <span role="columnheader" style={{ textAlign: "left" }}>
                Feature
              </span>
              {COLS.map((k) => (
                <span key={k} role="columnheader" className={dim(k).trim() || undefined}>
                  {CARDS.find((c) => c.key === k)?.name}
                </span>
              ))}
            </div>
          </div>
          {MATRIX.map((g) => {
            const [title, where] = g.name.split(" — ");
            return (
              <div role="rowgroup" key={g.id}>
                <div role="row" className="pc-grp" id={g.id}>
                  <span role="rowheader" aria-colspan={4}>
                    <h3>{title}</h3>
                    {where && <span className="pc-where">{where}</span>}
                  </span>
                </div>
                {g.rows.map((r) => (
                  <div role="row" className="pc-row" key={r.feature}>
                    <p role="rowheader" style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: "var(--text-sm)" }}>{r.feature}</strong>
                      {r.sub && <span className="pc-sub">{r.sub}</span>}
                    </p>
                    {r.cells.map((c, i) => (
                      <span key={COLS[i]} role="cell" className={cellClass(c) + dim(COLS[i])}>
                        {c === Y ? (
                          <>
                            <span aria-hidden="true">&#10003;</span>
                            <span className="visually-hidden">Yes</span>
                          </>
                        ) : c === N ? (
                          <>
                            <span aria-hidden="true">{N}</span>
                            <span className="visually-hidden">No</span>
                          </>
                        ) : (
                          c
                        )}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            );
          })}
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
        <h2 style={{ ...h2Big, flex: "1 1 20rem", maxWidth: "14ch" }}>Why the free tier is really free</h2>
        <div style={{ flex: "1 1 26rem", maxWidth: "36rem", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--space-md)" }}>
          <p style={{ fontSize: "var(--text-md)", lineHeight: 1.55, color: "var(--b-ink-2)", textWrap: "pretty" }}>
            The editor runs on your device, so a signed-out visitor costs us nothing. That is why there are
            no &ldquo;sign in to use blur&rdquo; gates on tools that never touch a server. Without an
            account the gallery holds a dozen photos. Sign in when you want to keep more. Our bill scales
            with paying users, not with drive-by traffic.
          </p>
          <Link className="cta cta--ink-outline" to="/architecture">
            See where the boundary is
          </Link>
        </div>
      </section>
    </>
  );
}
