import { useEffect, useRef, useState, type ReactNode } from "react";
import Pager from "../components/Pager";
import { COMMITS } from "../data/commits";
import { RELEASES, type Release } from "../data/releases";
import { trail } from "../i18n/en-US/trail";
import { notEnglish } from "../i18n/fold";
import { locale } from "../i18n/locale";
import Rich from "../i18n/Rich";
import { formatDate, words } from "../i18n/words";

/* /trail-log — every release, by quarter.
 *
 * Two datasets, kept apart: RELEASES is the log (hand-maintained, newest
 * first) and COMMITS is the squares (generated from git by
 * scripts/gen-trail-data.mjs). Every number on the page is counted from them.
 *
 * Three views: a quarter (the newest PER_MONTH releases of each of its
 * months), one month (paged, PER_PAGE at a time) and one day. The prerendered
 * HTML carries the default view, the newest quarter; older releases render in
 * the browser when picked. What makes each one reachable from outside is its
 * stable link, /trail-log#<version>: on load and on every hash change (in-page
 * links, Back, Forward) the page selects that release's quarter, month and
 * page, opens it, scrolls to it and moves focus to it. A refresh keeps the
 * link, so it lands again.
 *
 * The frame is translated; the release notes are written in English and stay
 * in it, marked as English. Every word, month names included, is read while
 * rendering: one process prerenders every language. Ids and hashes hold none.
 */

const PER_MONTH = 5;
const PER_PAGE = 15;

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// ── dates ───────────────────────────────────────────────────
// Read from the string, never through `new Date(iso)` in local time: a bare
// ISO date is UTC midnight, so anyone west of Greenwich would see a release
// land a day early.
const pad2 = (n: number) => String(n).padStart(2, "0");
const monthIdx = (key: string) => parseInt(key.slice(5, 7), 10) - 1;
const dayOf = (iso: string) => parseInt(iso.slice(8, 10), 10);
// `key` is a month, "2026-12"; `iso` a day in it. The English pages keep their
// own forms ("12 Dec"); the other languages take theirs from Intl.
const inWords = (iso: string, english: string, options: Intl.DateTimeFormatOptions) =>
  notEnglish() ? formatDate(iso, options) : english;
const monthShort = (key: string) => inWords(`${key}-01`, SHORT[monthIdx(key)], { month: "short" });
const monthLong = (key: string) => inWords(`${key}-01`, FULL[monthIdx(key)], { month: "long" });
const monthName = (key: string) =>
  inWords(`${key}-01`, `${FULL[monthIdx(key)]} ${key.slice(0, 4)}`, { month: "long", year: "numeric" });
const shortDate = (iso: string) =>
  inWords(iso, `${dayOf(iso)} ${SHORT[monthIdx(iso)]}`, { day: "numeric", month: "short" });
const longDate = (iso: string) =>
  inWords(iso, `${dayOf(iso)} ${FULL[monthIdx(iso)]}`, { day: "numeric", month: "long" });
/** A month standing on its own, as a heading or a button: Spanish and French
 *  write months in lower case, so it needs its capital. */
const cap = (text: string) => text.charAt(0).toLocaleUpperCase(locale()) + text.slice(1);

/** For the release notes on a Spanish or French page. */
const english = () => (notEnglish() ? "en" : undefined);

// ── derived once, at module load ────────────────────────────
const byMonth = new Map<string, Release[]>();
const relsOnDay = new Map<string, number>();
for (const r of RELEASES) {
  const k = r.date.slice(0, 7);
  byMonth.set(k, [...(byMonth.get(k) ?? []), r]);
  relsOnDay.set(r.date, (relsOnDay.get(r.date) ?? 0) + 1);
}
const monthRels = (key: string) => byMonth.get(key) ?? [];

const COMMIT_DAYS = Object.keys(COMMITS).sort();
/** The last day the data knows about. Squares after it are "not here yet".
 *  Read from the data, not the clock, so the prerender and the browser agree. */
const LAST_DAY = [COMMIT_DAYS.at(-1) ?? "", RELEASES[0]?.date ?? ""].sort().at(-1)!;

function monthStats(key: string) {
  const days = COMMIT_DAYS.filter((d) => d.startsWith(key));
  return {
    releases: monthRels(key).length,
    commits: days.reduce((n, d) => n + COMMITS[d], 0),
    active: days.filter((d) => COMMITS[d] > 0).length,
  };
}
const statLine = (s: { releases: number; commits: number; active: number }) => {
  const t = words(trail);
  return [t("releases", { count: s.releases }), t("commits", { count: s.commits }), t("active", { count: s.active })].join(" · ");
};

interface Quarter {
  id: string;
  year: string;
  /** 1 to 4. */
  n: number;
  /** Oldest first. */
  months: string[];
  releases: number;
}

/** Every quarter from the first release's to the one holding LAST_DAY, newest first. */
const QUARTERS: Quarter[] = (() => {
  const first = RELEASES.at(-1)?.date ?? LAST_DAY;
  const out: Quarter[] = [];
  let y = +first.slice(0, 4);
  let q = Math.floor(monthIdx(first) / 3);
  const endY = +LAST_DAY.slice(0, 4);
  const endQ = Math.floor(monthIdx(LAST_DAY) / 3);
  while (y < endY || (y === endY && q <= endQ)) {
    const months = [0, 1, 2].map((i) => `${y}-${pad2(q * 3 + i + 1)}`);
    out.push({
      id: `${y}-Q${q + 1}`,
      year: String(y),
      n: q + 1,
      months,
      releases: months.reduce((n, m) => n + monthRels(m).length, 0),
    });
    if (q === 3) {
      y += 1;
      q = 0;
    } else q += 1;
  }
  return out.reverse();
})();
const YEARS = [...new Set(QUARTERS.map((q) => q.year))];
/** The year after the newest one, shown ahead of time as an empty box: Q1
 *  up next, the rest faded. It gives way to real quarters once releases land. */
const NEXT_YEAR = String(+YEARS[0] + 1);
const NEXT_QUARTERS = [4, 3, 2, 1].map((n) => ({
  n,
  first: `${NEXT_YEAR}-${pad2(n * 3 - 2)}`,
  last: `${NEXT_YEAR}-${pad2(n * 3)}`,
  next: n === 1,
}));
const ONE_YEAR = YEARS.length === 1;
const DEFAULT_Q = QUARTERS[0].id;
const quarterOf = (monthKey: string) =>
  `${monthKey.slice(0, 4)}-Q${Math.floor(monthIdx(monthKey) / 3) + 1}`;
const quarterTitle = (q: Quarter) => words(trail)("quarter.title", { n: q.n, year: q.year });

/** "2 ui · 1 infra": how many entries of each tag, in the order they appear. */
function kinds(r: Release) {
  const n = new Map<string, number>();
  for (const e of r.entries) n.set(e.tag, (n.get(e.tag) ?? 0) + 1);
  return [...n].map(([tag, c]) => `${c} ${tag}`).join(" · ");
}

/** The release a URL hash names, or null. `#v9.50` and `#v9%2E50` both work. */
function releaseForHash(hash: string): Release | null {
  let id = hash.replace(/^#/, "");
  try {
    id = decodeURIComponent(id);
  } catch {
    return null;
  }
  return RELEASES.find((r) => r.version === id) ?? null;
}

/** The month and page a release lands on when its month is selected. */
function placeOf(r: Release) {
  const month = r.date.slice(0, 7);
  const i = monthRels(month).findIndex((x) => x.version === r.version);
  return { month, page: Math.floor(i / PER_PAGE) + 1 };
}

// 200+ commits, up to 60 in a day: thresholds of their own.
const level = (n: number) => (!n ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 11 ? 3 : 4);

/** One month of squares: weeks are columns, Sunday on top. */
function MonthSquares({
  monthKey,
  day,
  selected,
  onDay,
  onMonth,
}: {
  monthKey: string;
  day: string | null;
  selected: boolean;
  onDay: (iso: string) => void;
  onMonth: (key: string) => void;
}) {
  const t = words(trail);
  const y = +monthKey.slice(0, 4);
  const m = monthIdx(monthKey);
  const lead = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const length = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length }, (_, i) => i + 1)];
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const count = monthRels(monthKey).length;

  return (
    <div className="tl-cal">
      <p className="tl-cal__head">
        <button
          type="button"
          className="tl-cal__name"
          aria-pressed={selected}
          disabled={count === 0}
          onClick={() => onMonth(monthKey)}
        >
          {cap(monthLong(monthKey))}
        </button>
        <span className="tl-cal__n">{t("releases", { count })}</span>
      </p>
      <div className="tl-cal__weeks">
        {weeks.map((w, i) => (
          <div className="tl-cal__week" key={i}>
            {w.map((d, j) => {
              if (d === null) return <span className="tl-day tl-pad" key={`p${j}`} aria-hidden="true" />;
              const iso = `${monthKey}-${pad2(d)}`;
              if (iso > LAST_DAY) {
                return (
                  <span className="tl-day tl-fut" key={iso} title={t("square.future", { day: longDate(iso) })}>
                    {d}
                  </span>
                );
              }
              const c = COMMITS[iso] ?? 0;
              const r = relsOnDay.get(iso) ?? 0;
              const commits = t("square.commits", { day: longDate(iso), count: c });
              const title = r ? `${commits}, ${t("releases", { count: r })}` : commits;
              const cls = `tl-day${level(c) ? ` tl-l${level(c)}` : ""}`;
              if (!r) {
                return (
                  <span className={cls} key={iso} title={title}>
                    {d}
                  </span>
                );
              }
              return (
                <button
                  type="button"
                  className={`${cls}${day === iso ? " tl-sel" : ""}`}
                  key={iso}
                  title={title}
                  aria-label={title}
                  aria-pressed={day === iso}
                  onClick={() => onDay(iso)}
                >
                  {d}
                  <i aria-hidden="true">{r}</i>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Release notes beside translated words. No extra element on an English page. */
const InEnglish = ({ children }: { children: ReactNode }) => (notEnglish() ? <span lang="en">{children}</span> : children);

/** A release: a row that opens to its "Try it" and its entries. The article's
 *  id is the release's stable link; tabIndex -1 so a link can move focus here. */
function ReleaseRow({ r, open, onToggle }: { r: Release; open: boolean; onToggle: () => void }) {
  const t = words(trail);
  return (
    <article className="tl-item" id={r.version} tabIndex={-1} aria-labelledby={`${r.version}-h`}>
      <button type="button" className="tl-rel" aria-expanded={open} onClick={onToggle}>
        <span className="tl-v">{r.version}</span>
        <span className="tl-h" id={`${r.version}-h`} lang={english()}>
          {r.headline}
        </span>
        <span className="tl-date">
          <time dateTime={r.date}>{shortDate(r.date)}</time>
          <span aria-hidden="true">{open ? "−" : "+"}</span>
        </span>
        <span className="tl-k" lang={english()}>{kinds(r)}</span>
      </button>
      {open && (
        <div className="tl-det">
          {r.tryIt && (
            <p className="tl-try">
              <strong>{t("tryIt")}</strong>{" "}
              <InEnglish>
                {r.tryIt.path}
                {r.tryIt.limit && <span className="tl-try__limit"> {r.tryIt.limit}</span>}
              </InEnglish>
            </p>
          )}
          {r.entries.map((e, i) => (
            <div className="tl-entry" key={i} lang={english()}>
              <span className={`tl-tag tl-${e.tag}`}>{e.tag}</span>
              <p>{e.text}</p>
            </div>
          ))}
          <a className="tl-link" href={`#${r.version}`}>
            {t("link", { version: r.version })}
          </a>
        </div>
      )}
    </article>
  );
}

export default function Trail() {
  const t = words(trail);
  const [qid, setQid] = useState(DEFAULT_Q);
  const [month, setMonth] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  // A release named by the URL hash, waiting for its page to render; and a
  // hash that named no release, said out loud.
  const [jump, setJump] = useState<string | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  // Bumped by a pick that should bring the log into view.
  const [toLog, setToLog] = useState(0);
  const logRef = useRef<HTMLElement>(null);

  const quarter = QUARTERS.find((q) => q.id === qid) ?? QUARTERS[0];

  /** Drop a release hash once the reader moves on, so a refresh shows what
   *  they picked rather than jumping back. replaceState, not a navigation:
   *  a pick is not a history entry. history.state is kept for the router. */
  const clearHash = () => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    setMissing(null);
  };
  const pickQuarter = (id: string) => {
    clearHash();
    setQid(id);
    setMonth(null);
    setDay(null);
    setPage(1);
  };
  // A month pick resets the pager in the same update, so a month with two
  // releases is never shown from page 9. The active month again goes back
  // to the quarter.
  const pickMonth = (key: string) => {
    clearHash();
    setMonth((m) => (m === key ? null : key));
    setDay(null);
    setPage(1);
    setToLog((n) => n + 1);
  };
  const pickDay = (iso: string) => {
    clearHash();
    setDay((d) => (d === iso ? null : iso));
    setMonth(null);
  };
  const pickPage = (n: number) => {
    clearHash();
    setPage(n);
    setToLog((n2) => n2 + 1);
  };
  const wholeQuarter = () => {
    clearHash();
    setMonth(null);
    setDay(null);
    setPage(1);
    setToLog((n) => n + 1);
  };

  // A link to one release: on load (after hydration, so the first client
  // render matches the prerendered HTML) and on every hash change. A hash that
  // is not a version is left alone unless it looks like one, so #main works.
  useEffect(() => {
    const reset = () => {
      setQid(DEFAULT_Q);
      setMonth(null);
      setDay(null);
      setPage(1);
    };
    const sync = (e?: Event) => {
      const hash = window.location.hash;
      const r = releaseForHash(hash);
      if (r) {
        const place = placeOf(r);
        setQid(quarterOf(place.month));
        setMonth(place.month);
        setDay(null);
        setPage(place.page);
        setOpen((o) => ({ ...o, [r.version]: true }));
        setMissing(null);
        setJump(r.version);
      } else if (/^#v\d/i.test(hash)) {
        reset();
        // Decoded for display only; a malformed escape (#v9%E0) shows as typed.
        let label = hash.slice(1);
        try {
          label = decodeURIComponent(label);
        } catch {
          /* keep the raw fragment */
        }
        setMissing(label);
      } else if (e && !hash) {
        // Back to the bare /trail-log from a release link.
        reset();
        setMissing(null);
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  // The view.
  const monthRows = month ? monthRels(month) : [];
  const pageCount = Math.max(1, Math.ceil(monthRows.length / PER_PAGE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * PER_PAGE;

  const sectionKeys = day ? [day.slice(0, 7)] : month ? [month] : [...quarter.months].reverse();
  const rowsFor = (key: string) =>
    day
      ? monthRels(key).filter((r) => r.date === day)
      : month
        ? monthRows.slice(start, start + PER_PAGE)
        : monthRels(key).slice(0, PER_MONTH);
  // In the quarter view the newest release starts open, as in the design.
  const firstOpen = !month && !day ? sectionKeys.map((k) => monthRels(k)[0]).find(Boolean)?.version : undefined;
  const isOpen = (v: string) => open[v] ?? v === firstOpen;

  // Bring the log into view after a month or page pick. A button that
  // vanishes under the reader (Next on the last page, "Show all", "Show the
  // whole quarter") would drop focus onto <body>, so focus follows the scroll.
  useEffect(() => {
    if (!toLog) return;
    const log = logRef.current;
    if (!log) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    log.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    const a = document.activeElement;
    if (!a || a === document.body || !a.isConnected || a.closest(".pager")) log.focus({ preventScroll: true });
  }, [toLog]);

  // Scroll to a linked release once its page has rendered, and focus it so the
  // next Tab continues from there.
  useEffect(() => {
    if (!jump) return;
    const el = document.getElementById(jump);
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
    el.focus({ preventScroll: true });
    setJump(null);
  }, [jump, qid, month, current]);

  const newest = RELEASES[0];
  const qStats = quarter.months.map(monthStats).reduce(
    (a, s) => ({ releases: a.releases + s.releases, commits: a.commits + s.commits, active: a.active + s.active }),
    { releases: 0, commits: 0, active: 0 },
  );

  let status: string;
  if (day) {
    status = t("status.day", { day: longDate(day), count: rowsFor(day.slice(0, 7)).length });
  } else if (month) {
    status = monthRows.length
      ? t("status.month", {
          from: start + 1,
          to: Math.min(start + PER_PAGE, monthRows.length),
          count: monthRows.length,
          month: monthName(month),
        })
      : t("status.empty", { month: monthName(month) });
  } else {
    status = t("status.quarter", { quarter: quarterTitle(quarter), count: quarter.releases, each: PER_MONTH });
  }
  if (missing) status = `${t("status.missing", { version: missing })} ${status}`;
  const narrowed = !!day || !!month;

  return (
    <>
      <header
        className="ih-opening"
        style={{ padding: "var(--space-xl) var(--page-gutter) var(--space-lg)", display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "var(--space-md) var(--space-2xl)" }}
      >
        <div style={{ flex: "1 1 26rem", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          <p className="tl-eyebrow">
            {ONE_YEAR
              ? t("eyebrow.year", { count: RELEASES.length, year: YEARS[0] })
              : t("eyebrow", { count: RELEASES.length })}
          </p>
          <h1 className="ih-h1" style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em" }}>
            {t("heading")}
          </h1>
          {notEnglish() && <p>{t("notesInEnglish")}</p>}
        </div>
        {newest && (
          <div className="tl-note">
            <strong>
              <Rich
                text={t("latest", { version: newest.version, day: longDate(newest.date) })}
                tags={{
                  a: (s) => <a href={`#${newest.version}`}>{s}</a>,
                  time: (s) => <time dateTime={newest.date}>{s}</time>,
                }}
              />
            </strong>
            <p lang={english()}>{newest.headline}</p>
          </div>
        )}
      </header>

      <div className="tl-body">
        <div className="tl-sidecol">
          <nav className="tl-side" aria-label={t("quarters")}>
            <p className="ih-tab">{ONE_YEAR ? t("byQuarter.year", { year: YEARS[0] }) : t("byQuarter")}</p>
            {QUARTERS.map((q) => {
              const on = q.id === quarter.id;
              return (
                <div key={q.id}>
                  <button
                    type="button"
                    className={`tl-q${on ? " tl-on" : ""}`}
                    aria-pressed={on}
                    aria-label={t("pick", { name: quarterTitle(q), count: q.releases })}
                    disabled={q.releases === 0}
                    onClick={() => pickQuarter(q.id)}
                  >
                    <strong>
                      {ONE_YEAR ? t("quarter", { n: q.n }) : t("quarter.short", { n: q.n, year: q.year.slice(2) })}
                    </strong>
                    <span className="tl-dim tl-q__span">
                      {t("span", { from: monthShort(q.months[0]), to: monthShort(q.months[2]) })}
                    </span>
                    <span className="tl-dim tl-q__n">{q.releases}</span>
                  </button>
                  {on && (
                    <div className="tl-months">
                      {[...q.months].reverse().map((k) => {
                        const n = monthRels(k).length;
                        return (
                          <button
                            type="button"
                            key={k}
                            className="tl-m"
                            aria-pressed={month === k}
                            aria-label={
                              n ? t("pick", { name: cap(monthName(k)), count: n }) : t("pick.none", { name: cap(monthName(k)) })
                            }
                            disabled={n === 0}
                            onClick={() => pickMonth(k)}
                          >
                            <span>{cap(monthLong(k))}</span>
                            <span className="tl-m__n">{n}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            <p className="tl-side__hint">{t("hint")}</p>
          </nav>
          <section className="tl-side tl-side--next" aria-label={t("byQuarter.year", { year: NEXT_YEAR })}>
            <p className="ih-tab">{t("byQuarter.year", { year: NEXT_YEAR })}</p>
            {NEXT_QUARTERS.map((q) => (
              <div key={q.n} className={q.next ? "tl-q tl-q--next" : "tl-q tl-q--soon"}>
                <strong>{t("quarter", { n: q.n })}</strong>
                <span className="tl-dim tl-q__span">
                  {t("span", { from: monthShort(q.first), to: monthShort(q.last) })}
                </span>
                <span className="tl-dim tl-q__n">{q.next ? t("upNext") : "—"}</span>
              </div>
            ))}
            <p className="tl-side__hint">{t("next.hint", { month: monthName(`${NEXT_YEAR}-01`) })}</p>
          </section>
        </div>

        <div className="tl-main">
          <section aria-label={t("summary")} style={{ display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
            <div className="tl-sum__head">
              <h2 className="tl-sum__title">
                {quarterTitle(quarter)}{" "}
                <span>
                  {t("span", { from: monthLong(quarter.months[0]), to: monthLong(quarter.months[2]) })}
                </span>
              </h2>
              <p className="tl-mono">{statLine(qStats)}</p>
            </div>
            <div className="tl-board">
              <p className="ih-tab">{t("board")}</p>
              {quarter.months.map((k) => (
                <MonthSquares key={k} monthKey={k} day={day} selected={month === k} onDay={pickDay} onMonth={pickMonth} />
              ))}
            </div>
            <p className="tl-legend">
              <span>{t("legend")}</span>
              <span className="tl-legend__scale">
                {t("less")}
                {[0, 1, 2, 3, 4].map((l) => (
                  <span className={`tl-day${l ? ` tl-l${l}` : ""}`} key={l} aria-hidden="true" />
                ))}
                {t("more")}
              </span>
            </p>
          </section>

          {/* tabIndex -1: a target for focus after a pick, not a Tab stop. */}
          <section className="tl-log" aria-label={t("log")} ref={logRef} tabIndex={-1}>
            {/* Always in the DOM so a screen reader hears each new range; shown
                as a bar when the view is narrowed or a link missed. */}
            <div className={narrowed || missing ? "tl-bar" : "visually-hidden"}>
              <p className="tl-status" role="status">
                {status}
              </p>
              {narrowed && (
                <button type="button" className="tl-bar__btn" onClick={wholeQuarter}>
                  {t("wholeQuarter")}
                </button>
              )}
            </div>

            {sectionKeys.map((key) => {
              const rows = rowsFor(key);
              const total = monthRels(key).length;
              return (
                <section className="tl-month" id={`m-${key}`} key={key} aria-labelledby={`m-${key}-h`}>
                  <h2 className="tl-month__h" id={`m-${key}-h`}>
                    {cap(monthName(key))}
                    <span className="tl-mono">{statLine(monthStats(key))}</span>
                  </h2>
                  {!rows.length && <p className="tl-empty">{t("empty", { month: monthLong(key) })}</p>}
                  {rows.map((r) => (
                    <ReleaseRow
                      key={r.version}
                      r={r}
                      open={isOpen(r.version)}
                      onToggle={() => setOpen((o) => ({ ...o, [r.version]: !isOpen(r.version) }))}
                    />
                  ))}
                  {!month && !day && total > PER_MONTH && (
                    <p className="tl-more-row">
                      <button type="button" className="tl-more" onClick={() => pickMonth(key)}>
                        {t("showAll", { total, month: monthLong(key) })}
                      </button>
                    </p>
                  )}
                </section>
              );
            })}

            {month && <Pager page={current} pageCount={pageCount} onPage={pickPage} label={t("pager")} />}
          </section>
        </div>
      </div>
    </>
  );
}
