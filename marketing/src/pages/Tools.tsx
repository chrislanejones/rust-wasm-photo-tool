import { Link } from "react-router";
import { EDITOR_URL } from "../config";
import { SITE_URL } from "../seo";
import { PRO_OPEN } from "../site/flags";
import { FOOTER_FORMATS, TOOL_GROUPS, type Runs } from "../site/nav";
import { toolPageFor } from "../data/toolPages";

/* /tools: every tool page and every format page, grouped by the job.
 *
 * The lists come from site/nav.ts (the menu's groups and the footer's format
 * column) and toolPages.ts, so a page added there shows up here. This file
 * holds only the job headings and the format pages' one-liners, which no
 * other list carries. */

const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

interface Card {
  to: string;
  title: string;
  desc: string;
  runs: Runs;
}

interface Job {
  title: string;
  sub: string;
  cards: Card[];
}

/** The menu's groups, in the order someone arrives with them. */
const JOB_FOR_GROUP: { group: string; title: string; sub: string }[] = [
  { group: "Enhance", title: "Fix and size a photo", sub: "Crop it, correct it, shrink it." },
  { group: "Create", title: "Mark it up", sub: "Arrows, pins, text and paint on their own layers." },
  { group: "Edit", title: "Hide what should not show", sub: "Blur or pixelate a face, a plate or a number." },
  {
    group: "Select",
    title: "Cut things out",
    sub:
      "Background removal and the AI pass run on a server, so they need Pro and a connection" +
      (PRO_OPEN ? "." : ", and Pro is not open yet.") +
      " The Magic Eraser runs on your computer.",
  },
  { group: "Batch", title: "Do a whole folder", sub: "One change, every photo, one pass." },
];

const PRINCIPLE_PAGES = ["/image-editor-no-upload", "/offline-photo-editor"];

const FORMAT_LINES: Record<string, string> = {
  "/openraster": "See the layers of an OpenRaster file and convert it.",
  "/what-is-ora": "The short answer, and which apps open one.",
  "/ora-to-png": "Flatten a layered file to one picture.",
  "/psd-viewer": "Open a Photoshop file without Photoshop.",
  "/ora-to-psd": "Turn a layered .ora into a layered PSD.",
  "/ihorse": "A photo you can keep editing.",
};

const JOBS: Job[] = [
  ...JOB_FOR_GROUP.map(({ group, title, sub }) => ({
    title,
    sub,
    cards: (TOOL_GROUPS.find((g) => g.name === group)?.tools ?? []).map((t) => ({
      to: t.to,
      title: t.title,
      desc: t.desc,
      runs: t.runs,
    })),
  })),
  {
    title: "Where your photos go",
    sub: "Two pages that say plainly what stays on your computer.",
    cards: PRINCIPLE_PAGES.flatMap((to) => {
      const p = toolPageFor(to);
      return p ? [{ to, title: p.label, desc: p.blurb, runs: p.runsOn }] : [];
    }),
  },
  {
    title: "Open and convert layered files",
    sub: "Every one of these reads the file in your browser tab.",
    cards: FOOTER_FORMATS.map((f) => ({ to: f.to, title: f.label, desc: FORMAT_LINES[f.to] ?? "", runs: "local" })),
  },
];

const PAGE_COUNT = JOBS.reduce((n, j) => n + j.cards.length, 0);

const TAB: Record<Runs, string> = {
  local: "Your computer",
  both: "Mostly your computer",
  server: "A server · Pro",
};

const eyebrow = {
  font: "500 var(--text-xs) var(--font-outlier)",
  letterSpacing: ".08em",
  textTransform: "uppercase",
  color: "oklch(44% 0.17 45)",
} as const;

const h2Big = {
  fontSize: "clamp(1.8rem, 2vw + 1rem, 2.6rem)",
  letterSpacing: "-0.03em",
  lineHeight: 1.05,
} as const;

const sectionStyle = {
  padding: "var(--space-2xl) var(--page-gutter)",
  borderTop: "1px solid var(--b-rule-soft)",
} as const;

const two = (n: number) => String(n).padStart(2, "0");

function JobSection({ job, n }: { job: Job; n: number }) {
  const count = job.cards.length;
  return (
    <section className="ih-pad-2xl" style={{ ...sectionStyle, display: "flex", flexDirection: "column", gap: "var(--space-lg)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "var(--space-xs) var(--space-lg)" }}>
        <h2 style={h2Big}>
          <span style={{ ...eyebrow, display: "block", paddingBottom: 6 }}>
            {two(n)} · {count} {count === 1 ? "page" : "pages"}
          </span>
          {job.title}
        </h2>
        <p style={{ flex: "0 1 30rem", fontSize: "var(--text-sm)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
          {job.sub}
        </p>
      </div>
      <ul className="ti-grid">
        {job.cards.map((c) => (
          <li key={c.to}>
            <Link className={`ti-card${c.runs === "server" ? " ti-card--srv" : ""}`} to={c.to}>
              <span className="ih-tab">{TAB[c.runs]}</span>
              <strong>{c.title}</strong>
              <span>{c.desc}</span>
              <em>
                {SITE_HOST}
                {c.to}
              </em>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Tools() {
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
          gap: "var(--space-md) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          <p style={eyebrow}>Tools · {PAGE_COUNT} pages</p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            Every tool, by the job you came to do.
          </h1>
        </div>
        <p style={{ flex: "0 1 26rem", fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
          Each tool has a page of its own that says what it does and where it runs. Pick the job; the
          editor is one press away from any of them.
        </p>
      </header>

      <div className="ih-pad-b2xl" style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}>
        <p className="ti-key">
          <span>
            <i />
            Solid box: runs on your computer
          </span>
          <span>
            <i style={{ borderStyle: "dashed" }} />
            Dashed box: runs on a server
          </span>
        </p>
      </div>

      {JOBS.map((job, i) => (
        <JobSection key={job.title} job={job} n={i + 1} />
      ))}

      <section
        className="ih-pad-2xl"
        style={{
          ...sectionStyle,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-md) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 22rem", display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
          <p style={{ ...h2Big, fontWeight: 700, textWrap: "balance" }}>Not sure which one?</p>
          <p style={{ fontSize: "var(--text-md)", color: "var(--b-ink-2)", maxWidth: "56ch", textWrap: "pretty" }}>
            Open the editor and they are all there. Nothing to install, no account.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
          <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
            Open the editor
          </a>
          <Link to="/features" className="cta cta--ink-outline cta--lg">
            See the full feature list
          </Link>
        </div>
      </section>
    </>
  );
}
