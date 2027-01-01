import { Fragment, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { GROUPS, nameOf } from "../data/comingSoon";
import { POSTS, localPost, postLang, postPath } from "../data/posts";
import { SHOTS, type Shot } from "../data/shots";
import type { OraDoc } from "../lib/ora";
import { SEASON } from "../site/season";
import { PSD_IN_EDITOR } from "../site/flags";
import { FOOTER_FORMATS } from "../site/nav";
import { home } from "../i18n/en-US/home";
import { site } from "../i18n/en-US/site";
import { Link, editorUrl } from "../i18n/Link";
import { locale } from "../i18n/locale";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";
import { formatDate } from "../../../shared/i18n/format";
import { NETWORK_PATHS } from "../../../shared/networkPaths";
import ViewerLoading from "../components/ViewerLoading";
import { useSampleIntro } from "../lib/useSampleIntro";

/* The home page: a board of loose prints, the developing tray of five jobs,
 * the dark tool rail, the where-it-runs table, a layered-file panel that
 * really opens a .ora, Naji, the history rail and the closing cards. */

/** The two stickers on the board. Both seasons sit in the same two places. */
const WINTER = SEASON === "winter";
const HORSE = WINTER
  ? ({ src: "/images/winterhorse.svg", w: 490, h: 470, name: "print.winterhorse.name", alt: "print.winterhorse.alt" } as const)
  : ({ src: "/images/candyhorse.webp", w: 480, h: 467, name: "print.horse.name", alt: "print.horse.alt" } as const);
const BARN = WINTER
  ? ({ src: "/images/winterbarn.svg", w: 344, h: 358, name: "print.winterbarn.name", alt: "print.winterbarn.alt" } as const)
  : ({ src: "/images/barn.webp", w: 344, h: 360, name: "print.barn.name", alt: "print.barn.alt" } as const);

type Say = ReturnType<typeof words<typeof home.messages>>;

/** An ISO day in the reader's own form, read at noon UTC so server and client
 *  agree: "Dec 15, 2026", "December 15, 2026", "Dec 2026". */
const DAY = { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" } as const;
const LONG_DAY = { ...DAY, month: "long" } as const;
const MONTH = { month: "short", year: "numeric", timeZone: "UTC" } as const;
const dated = (iso: string, form: Intl.DateTimeFormatOptions) => formatDate(locale(), new Date(`${iso}T12:00:00Z`), form);

/** `lang` for text that is in English on every page. */
const inEnglish = () => (locale().startsWith("en") ? undefined : "en");

/** A run of panels that advances on its own every `seconds`, with a Pause.
 *  It starts paused for anyone who asked for reduced motion. `run` changes on
 *  every pick and toggle, so a progress bar keyed on it restarts with the timer. */
function useAutoplay(count: number, seconds: number) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), seconds * 1000);
    return () => clearTimeout(t);
  }, [index, run, paused, count, seconds]);

  return {
    index,
    paused,
    run,
    pick: (i: number) => {
      setIndex(i);
      setRun((r) => r + 1);
    },
    toggle: () => {
      setPaused((p) => !p);
      setRun((r) => r + 1);
    },
  };
}

const Arrow = () => <span aria-hidden="true">&rarr;</span>;

/** A line of a list that may lag its translation carries its `lang` (i18n/words.ts `line`). */
function Tags({ items }: { items: readonly (string | { text: string; lang?: "en" })[] }) {
  return (
    <div className="made__tags">
      {items
        .map((x) => (typeof x === "string" ? { text: x, lang: undefined } : x))
        .map(({ text, lang }) => (
          <span className="made__tag" key={text} lang={lang}>
            {text}
          </span>
        ))}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Jobs />
      <Tools />
      <MoreToRead />
      <Runs />
      <Files />
      <Naji />
      <History />
      <Closing />
    </>
  );
}

/* ── the board ───────────────────────────────────────────────────────────── */

type PieceId = "a" | "b" | "c" | "n" | "h" | "s";
type Offsets = Record<PieceId, readonly [number, number]>;

const AT_REST: Offsets = { a: [0, 0], b: [0, 0], c: [0, 0], n: [0, 0], h: [0, 0], s: [0, 0] };
const STACK: Record<PieceId, number> = { a: 2, b: 3, c: 2, n: 4, h: 5, s: 5 };
const NUDGE: Record<string, readonly [number, number]> = {
  ArrowLeft: [-24, 0],
  ArrowRight: [24, 0],
  ArrowUp: [0, -24],
  ArrowDown: [0, 24],
};

/** Where a piece may go: anywhere its whole box stays on the board. */
function bounds(el: HTMLElement) {
  const board = el.parentElement!;
  return {
    lo: [-el.offsetLeft, -el.offsetTop] as const,
    hi: [board.offsetWidth - el.offsetWidth - el.offsetLeft, board.offsetHeight - el.offsetHeight - el.offsetTop] as const,
  };
}
const clamp = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)));

/** The loose prints. They move only on a wide board (the board's own CSS
 *  turns them into a static row below 900px, i.e. on every phone) and never
 *  for someone who asked for reduced motion. Until that is known, after
 *  hydration, they render as still pictures. */
function useLooseBoard() {
  const boardRef = useRef<HTMLDivElement>(null);
  const [canMove, setCanMove] = useState(false);
  const [offsets, setOffsets] = useState<Offsets>(AT_REST);
  const [stack, setStack] = useState(STACK);
  const [held, setHeld] = useState<PieceId | null>(null);
  const top = useRef(5);
  const drag = useRef<{ id: PieceId; sx: number; sy: number; ox: number; oy: number; s: number; b: ReturnType<typeof bounds> } | null>(
    null,
  );

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setCanMove(!calm.matches && board.offsetWidth > 900);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(board);
    calm.addEventListener("change", sync);
    return () => {
      ro.disconnect();
      calm.removeEventListener("change", sync);
    };
  }, []);

  const raise = (id: PieceId) => setStack((s) => ({ ...s, [id]: ++top.current }));
  const place = (id: PieceId, x: number, y: number) => setOffsets((o) => ({ ...o, [id]: [x, y] }));

  const handlers = (id: PieceId) => ({
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (!canMove || e.button > 0) return;
      e.preventDefault();
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      const board = el.parentElement!;
      const [ox, oy] = offsets[id];
      drag.current = {
        id,
        sx: e.clientX,
        sy: e.clientY,
        ox,
        oy,
        // A zoomed or scaled board moves its pieces less per screen pixel.
        s: board.getBoundingClientRect().width / board.offsetWidth || 1,
        b: bounds(el),
      };
      raise(id);
      setHeld(id);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d || d.id !== id) return;
      place(
        id,
        clamp(d.ox + (e.clientX - d.sx) / d.s, d.b.lo[0], d.b.hi[0]),
        clamp(d.oy + (e.clientY - d.sy) / d.s, d.b.lo[1], d.b.hi[1]),
      );
    },
    onPointerUp: () => {
      drag.current = null;
      setHeld(null);
    },
    onPointerCancel: () => {
      drag.current = null;
      setHeld(null);
    },
    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
      const step = NUDGE[e.key];
      if (!canMove || !step) return;
      e.preventDefault();
      const b = bounds(e.currentTarget);
      const [x, y] = offsets[id];
      place(id, clamp(x + step[0], b.lo[0], b.hi[0]), clamp(y + step[1], b.lo[1], b.hi[1]));
      raise(id);
    },
  });

  const moved = Object.values(offsets).some(([x, y]) => x !== 0 || y !== 0);
  const reset = () => {
    setOffsets(AT_REST);
    setStack(STACK);
    top.current = 5;
  };

  return { boardRef, canMove, offsets, stack, held, handlers, moved, reset };
}

interface PieceProps {
  id: PieceId;
  name: string;
  left: string;
  top: string;
  width: string;
  tilt: number;
  board: ReturnType<typeof useLooseBoard>;
  /** Left off the narrow board (every phone), where the pieces sit in a row. */
  wideOnly?: boolean;
  children: ReactNode;
}

function Piece({ id, name, left, top, width, tilt, board, wideOnly, children }: PieceProps) {
  const [x, y] = board.offsets[id];
  const held = board.held === id;
  const t = words(home);
  const style = {
    left,
    top,
    width,
    "--r": `${tilt}deg`,
    zIndex: board.stack[id],
    transform: `translate(${x}px, ${y}px) rotate(${tilt}deg)${held ? " scale(1.03)" : ""}`,
  } as CSSProperties;
  const cls = `pf-drag${wideOnly ? " pf-drag--wide" : ""}`;
  return board.canMove ? (
    <div
      className={held ? `${cls} pf-held` : cls}
      tabIndex={0}
      role="group"
      aria-label={t("hero.movable", { name })}
      style={style}
      {...board.handlers(id)}
    >
      {children}
    </div>
  ) : (
    <div className={cls} style={style}>
      {children}
    </div>
  );
}

interface PrintProps {
  n: string;
  title: string;
  line: ReactNode;
  src: string;
  alt: string;
  w: number;
  h: number;
  children?: ReactNode;
}

/** A photo print with its caption strip: number, verb, one line. */
function Print({ n, title, line, src, alt, w, h, children }: PrintProps) {
  return (
    <figure className="pf-paper">
      <div className="pf-paper__img" style={{ aspectRatio: `${w} / ${h}` }}>
        <img src={src} alt={alt} width={w} height={h} />
        {children}
      </div>
      <figcaption className="pf-paper__cap">
        <span className="pf-eye">{n}</span>
        <span className="pf-paper__verb">{title}</span>
        <span className="pf-paper__line">{line}</span>
      </figcaption>
    </figure>
  );
}

const CORNERS = ["tl", "tr", "bl", "br"] as const;

function Hero() {
  const t = words(home);
  const board = useLooseBoard();
  return (
    <section className="pf-hero">
      <div className="pf-board" ref={board.boardRef}>
        <div className="pf-mid">
          <p className="pf-eye">{t("hero.eyebrow")}</p>
          <h1 className="pf-h1">
            <span className="pf-h1__line">
              <span className="pf-word">
                {t("hero.circle")}
                <svg aria-hidden="true" className="pf-loop" viewBox="0 0 200 80" preserveAspectRatio="none" fill="none" strokeWidth="4" strokeLinecap="round">
                  <path d="M172 12 C120 -4 28 0 10 30 C-6 58 60 80 122 76 C176 72 204 50 190 26 C180 10 150 4 112 6" />
                </svg>
              </span>{" "}
              <span className="pf-word pf-word--crop">
                {t("hero.crop")}
                <span aria-hidden="true" className="pf-crop pf-crop--tl" />
                <span aria-hidden="true" className="pf-crop pf-crop--br" />
              </span>
            </span>
            <span className="pf-h1__line">
              <span className="pf-word">
                <mark className="mark">{t("hero.shrink")}</mark>
              </span>{" "}
              <span className="pf-word">{t("hero.send")}</span>
            </span>
          </h1>
          <ul className="pf-trust">
            <li>{t("hero.trust.free")}</li>
            <li>{t("hero.trust.signup")}</li>
            <li>{t("hero.trust.network")}</li>
            <li>{t("hero.trust.upload")}</li>
          </ul>
          <div className="pf-actions">
            <a className="cta cta--ink cta--lg" href={editorUrl()}>
              {words(site)("editor.open")}
            </a>
            <a className="cta cta--ink-outline cta--lg" href="#made-for">
              {t("link.annotate")}
            </a>
          </div>
          <p className="pf-quiet">
            <a href="#runs">{t("hero.local")}</a>
          </p>
          <p className="pf-hint" style={{ visibility: board.canMove ? "visible" : "hidden" }}>
            {t(SEASON !== "none" ? "hero.loose.stickers" : "hero.loose")}
            {board.moved && (
              <button type="button" className="pf-reset" onClick={board.reset}>
                {t("hero.reset")}
              </button>
            )}
          </p>
        </div>

        <Piece id="a" name={t("print.circle.name")} left="3%" top="1%" width="clamp(150px, 16.1cqw, 232px)" tilt={-5} board={board}>
          <Print
            n="01"
            title={t("hero.circle")}
            line={t("print.circle.line")}
            src="/images/fiat.webp"
            alt={t("print.circle.alt")}
            w={498}
            h={584}
          />
        </Piece>
        <Piece id="b" name={t("print.crop.name")} left="12%" top="49%" width="clamp(140px, 14.9cqw, 214px)" tilt={4} board={board}>
          <Print
            n="02"
            title={t("hero.crop")}
            line={t("print.crop.line")}
            src="/images/naji.webp"
            alt={t("print.crop.alt")}
            w={578}
            h={778}
          >
            <div aria-hidden="true" className="pf-cropframe">
              {CORNERS.map((c) => (
                <span key={c} className={`pf-cropframe__${c}`} />
              ))}
              <span className="pf-chip pf-chip--ratio">4 : 5</span>
            </div>
          </Print>
        </Piece>
        <Piece id="c" name={t("print.shrink.name")} left="75%" top="4%" width="clamp(190px, 20.8cqw, 300px)" tilt={3} board={board}>
          <Print
            n="03"
            title={t("hero.shrink")}
            line={t("print.shrink.line")}
            src="/images/viper.webp"
            alt={t("print.shrink.alt")}
            w={993}
            h={651}
          >
            <span aria-hidden="true" className="pf-chip">
              {t("print.shrink.chip")}
            </span>
          </Print>
        </Piece>
        <Piece id="n" name={t("print.note.name")} left="73.5%" top="55%" width="clamp(180px, 17.9cqw, 258px)" tilt={-3} board={board} wideOnly>
          <div className="pf-note">
            <p>{t("hero.note")}</p>
          </div>
        </Piece>
        {SEASON !== "none" && (
          <Piece
            id="h"
            name={t(HORSE.name)}
            left="24%"
            top="6%"
            width="clamp(64px, 6.2cqw, 90px)"
            tilt={7}
            board={board}
          >
            <img
              className="pf-sticker"
              src={HORSE.src}
              width={HORSE.w}
              height={HORSE.h}
              alt={t(HORSE.alt)}
            />
          </Piece>
        )}
        {SEASON !== "none" && (
          <Piece
            id="s"
            name={t(BARN.name)}
            left="31%"
            top="79%"
            width="clamp(76px, 7.6cqw, 110px)"
            tilt={-6}
            board={board}
          >
            <img
              className="pf-sticker"
              src={BARN.src}
              width={BARN.w}
              height={BARN.h}
              alt={t(BARN.alt)}
            />
          </Piece>
        )}
      </div>
      <div className="pf-send">
        <span className="pf-eye">04</span>
        <span className="pf-paper__verb">{t("hero.send")}</span>
        <span className="pf-send__line">{t("send.line")}</span>
        <Tags items={["PNG", "JPEG", "WebP", "AVIF", t("tag.share")]} />
      </div>
    </section>
  );
}

/* ── five jobs, in the developing tray ───────────────────────────────────── */

const CYCLE_S = 8;
const TOOL_S = 5;

/** A numbered pin dropped onto the tray's picture, in the picture's percent. */
const pin = (n: number, x: number, y: number, delay: number) => (
  <span key={n} aria-hidden="true" className="pf-pop pf-dot" style={{ left: `calc(${x}% - 13px)`, top: `calc(${y}% - 13px)`, animationDelay: `${delay}s` }}>
    {n}
  </span>
);

const BATCH = [
  "/images/home-batch-911.webp",
  "/images/home-redact.webp",
  "/images/home-batch-pickup.webp",
  "/images/home-batch-wagoneer.webp",
  "/images/home-batch-ev.webp",
  "/images/home-cleanup.webp",
];

interface Job {
  /** Its words: `job.<id>.who`, `.title`, `.body`. */
  id: "steps" | "note" | "cleanup" | "redact" | "batch";
  tags: (t: Say) => string[];
  to: string;
  link: "link.annotate" | "link.photo" | "link.blur" | "link.batch";
  tilt: number;
  picture: (t: Say) => ReactNode;
}

const JOBS: Job[] = [
  {
    id: "steps",
    tags: (t) => [t("tag.arrows"), t("tag.pins"), t("tag.labels"), t("tag.blur")],
    to: "/annotate-image",
    link: "link.annotate",
    tilt: -1.2,
    picture: (t) => (
      <>
        <img className="pf-dev" src="/images/app.webp" alt={t("job.steps.alt")} />
        <span aria-hidden="true" className="pf-pop pf-blur" style={{ left: "11.5%", top: "4.4%", width: "11.5%", height: "3.8%", animationDelay: "2.2s" }} />
        {pin(1, 44, 12.6, 2.4)}
        {pin(2, 8.3, 39, 2.65)}
        {pin(3, 77.7, 80.5, 2.9)}
      </>
    ),
  },
  {
    id: "note",
    tags: (t) => [t("tag.bubbles"), t("tag.freehand"), t("tag.emoji")],
    to: "/annotate-image",
    link: "link.annotate",
    tilt: 1,
    picture: (t) => (
      <img
        className="pf-dev"
        src="/images/home-note.webp"
        alt={t("job.note.alt")}
      />
    ),
  },
  {
    id: "cleanup",
    tags: (t) => [t("tag.crop"), t("tag.autoTone"), t("tag.eraser"), t("tag.presets")],
    to: "/photo-editor",
    link: "link.photo",
    tilt: -0.8,
    picture: (t) => (
      <>
        <img className="pf-dev" src="/images/home-cleanup.webp" alt={t("job.cleanup.alt")} />
        <span aria-hidden="true" className="pf-pop pf-chip" style={{ animationDelay: "2.5s" }}>
          {t("job.cleanup.chip")}
        </span>
      </>
    ),
  },
  {
    id: "redact",
    tags: (t) => [t("tag.blur"), t("tag.pixelate"), t("tag.blackBox"), t("tag.gps")],
    to: "/blur-image",
    link: "link.blur",
    tilt: 1.3,
    picture: (t) => (
      <>
        <img
          className="pf-dev"
          src="/images/home-redact.webp"
          alt={t("job.redact.alt")}
        />
        <span aria-hidden="true" className="pf-pop pf-blur" style={{ left: "70%", top: "3%", width: "30%", height: "16%", animationDelay: "2.4s" }} />
        <span aria-hidden="true" className="pf-pop pf-box" style={{ left: "11.5%", top: "63.5%", width: "12%", height: "11%", animationDelay: "2.75s" }} />
      </>
    ),
  },
  {
    id: "batch",
    tags: (t) => [t("tag.batch"), t("tag.logo"), "WebP · AVIF"],
    to: "/batch-image-editor",
    link: "link.batch",
    tilt: -1,
    picture: (t) => (
      <>
        <div role="img" aria-label={t("job.batch.alt")} className="pf-grid6">
          {BATCH.map((src, i) => (
            <img key={src} className="pf-dev" src={src} alt="" style={{ animationDelay: `${0.76 + i * 0.16}s` }} />
          ))}
        </div>
        <span aria-hidden="true" className="pf-pop pf-chip" style={{ animationDelay: "2.6s" }}>
          {t("job.batch.chip")}
        </span>
      </>
    ),
  },
];

function Jobs() {
  const t = words(home);
  const { index: job, paused, run, pick, toggle } = useAutoplay(JOBS.length, CYCLE_S);
  const j = JOBS[job];

  return (
    <section className="ih-pad-3xl pf-band pf-band--rule" id="made-for">
      <header className="board__head">
        <h2 className="board__title">{t("jobs.title")}</h2>
        <p className="board__deck">{t("jobs.deck")}</p>
      </header>
      <div className="pf-jobs">
        <div role="group" aria-label={t("jobs.label")} className="pf-jobs__list">
          {JOBS.map((x, i) => (
            <button key={x.id} type="button" className="pf-row" aria-pressed={i === job} onClick={() => pick(i)}>
              <span className="pf-row__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="pf-row__who">{t(`job.${x.id}.who`)}</span>
              {i === job && (
                <span
                  key={run}
                  aria-hidden="true"
                  className={paused ? "pf-bar" : "pf-bar pf-run"}
                  style={{ animationDuration: `${CYCLE_S}s` }}
                />
              )}
            </button>
          ))}
          <div className="pf-jobs__foot">
            <button type="button" className="cta cta--ink-outline" aria-pressed={paused} onClick={toggle}>
              {t(paused ? "play" : "pause")}
            </button>
            <span className="pf-label">
              {t("of", { n: job + 1, total: JOBS.length })}
            </span>
          </div>
        </div>
        <div className="pf-jobs__show">
          <div className="pf-tray">
            <span aria-hidden="true" className="pf-tray__name">
              {t("jobs.tray")}
            </span>
            <div className="pf-bath">
              <Fragment key={job}>
                <div className="pf-frame" style={{ transform: `rotate(${j.tilt}deg)` }}>
                  <div className="pf-drop pf-frame__paper">
                    <div className="pf-frame__pic">{j.picture(t)}</div>
                  </div>
                </div>
                <span aria-hidden="true" className="pf-rip" style={{ animationDelay: ".5s" }} />
                <span aria-hidden="true" className="pf-rip" style={{ animationDelay: ".82s" }} />
              </Fragment>
              <div aria-hidden="true" className={paused ? "pf-shim pf-still" : "pf-shim"} />
            </div>
          </div>
          <div className="pf-caption">
            <div key={job} className="pf-cap">
              <h3 className="made__title">{t(`job.${j.id}.title`)}</h3>
              <p className="made__body">{t(`job.${j.id}.body`)}</p>
              <div className="pf-cap__row">
                <Tags items={j.tags(t)} />
                <Link to={j.to} className="pf-more">
                  {t(j.link)} <Arrow />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── the dark tool rail ──────────────────────────────────────────────────── */

const ICON = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

type ToolId = "presets" | "wand" | "brush" | "shapes" | "pins" | "layers" | "resize" | "batch";

/* One set: the live editor in a real Chrome window, 1600×960 at 2×, the same
 * eight photos in the gallery each time with a different one open. Saved at
 * 2000×1200, the 5:3 of .pf-shots. Replace them all together, never one.
 * Their words are `tool.<id>.name`, `.text` and `.alt`. */
const TOOLS: { id: ToolId; icon: ReactNode; src: string }[] = [
  {
    id: "presets",
    icon: (
      <>
        <path d="M11 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        <path d="M19 3v4M17 5h4" />
      </>
    ),
    src: "/images/tour-presets.webp",
  },
  {
    id: "wand",
    icon: (
      <>
        <path d="M4 20L15 9" />
        <path d="M13.5 7.5l3 3" />
        <path d="M17 3v3M15.5 4.5h3M20 10v3M18.5 11.5h3M9 3v2M8 4h2" />
      </>
    ),
    src: "/images/tour-wand.webp",
  },
  {
    id: "brush",
    icon: (
      <>
        <path d="M18.4 2.6a2.1 2.1 0 0 1 3 3L11 16l-3-3z" />
        <path d="M8 13c-2.2 0-4 1.8-4 4 0 1.5-1 2.5-2 3 1 .7 2.4 1 4 1 2.8 0 5-2.2 5-5" />
      </>
    ),
    src: "/images/tour-brush.webp",
  },
  {
    id: "shapes",
    icon: (
      <>
        <circle cx="9" cy="9" r="6" />
        <rect x="11" y="11" width="10" height="10" rx="1.5" />
      </>
    ),
    src: "/images/tour-shapes.webp",
  },
  {
    id: "pins",
    icon: (
      <>
        <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />
        <path d="M9.8 12.5l2.2-5.5 2.2 5.5M10.6 10.7h2.8" />
      </>
    ),
    src: "/images/tour-pins.webp",
  },
  {
    id: "layers",
    icon: (
      <>
        <path d="M12 3l9 5-9 5-9-5z" />
        <path d="M3 12.5l9 5 9-5" />
        <path d="M3 17l9 5 9-5" />
      </>
    ),
    src: "/images/tour-layers.webp",
  },
  {
    id: "resize",
    icon: (
      <>
        <rect x="7.5" y="5" width="9" height="14" rx="1.5" />
        <path d="M1 12h4M3.5 10l2 2-2 2" />
        <path d="M23 12h-4M20.5 10l-2 2 2 2" />
      </>
    ),
    src: "/images/tour-resize.webp",
  },
  {
    id: "batch",
    icon: (
      <>
        <rect x="2" y="4" width="9" height="7" rx="1" transform="rotate(-12 6.5 7.5)" />
        <rect x="12.5" y="3" width="9" height="7" rx="1" transform="rotate(9 17 6.5)" />
        <rect x="7" y="13" width="10" height="8" rx="1" transform="rotate(-4 12 17)" />
      </>
    ),
    src: "/images/tour-batch.webp",
  },
];

function Tools() {
  const t = words(home);
  const { index: tool, paused, run, pick, toggle } = useAutoplay(TOOLS.length, TOOL_S);
  const { id } = TOOLS[tool];
  return (
    <section className="ih-pad-3xl pf-dark" id="editor">
      <div className="pf-split">
        <h2 className="pf-h2 pf-split__title">{t("tools.title")}</h2>
        <p className="pf-split__deck">{t("tools.deck")}</p>
      </div>
      <div className="pf-toolrow">
        <div className="pf-rail" role="group" aria-label={t("tools.label", { total: TOOLS.length })}>
          {TOOLS.map((x, i) => (
            <button
              key={x.id}
              type="button"
              className="pf-tile"
              aria-pressed={i === tool}
              onClick={() => pick(i)}
            >
              <svg aria-hidden="true" {...ICON} width="26" height="26">
                {x.icon}
              </svg>
              <span>{t(`tool.${x.id}.name`)}</span>
              {i === tool && (
                <i key={run} aria-hidden="true" className={paused ? "pf-bar" : "pf-bar pf-run"} style={{ animationDuration: `${TOOL_S}s` }} />
              )}
            </button>
          ))}
        </div>
        <figure className="pf-shots">
          {TOOLS.map((x, i) => (
            <img
              key={x.src}
              className={i === tool ? "pf-shot pf-timg pf-on" : "pf-shot pf-timg"}
              aria-hidden={i !== tool}
              src={x.src}
              alt={t(`tool.${x.id}.alt`)}
              loading="lazy"
            />
          ))}
        </figure>
      </div>
      <div className="pf-toolfoot">
        <p className="pf-toolfoot__text">
          <strong>{t(`tool.${id}.name`)}.</strong> {t(`tool.${id}.text`)}
        </p>
        <div className="pf-toolfoot__ctl">
          <span className="pf-label">
            {t("of", { n: tool + 1, total: TOOLS.length })}
          </span>
          <button
            type="button"
            className="cta cta--outline"
            aria-pressed={paused}
            style={{ background: "transparent" }}
            onClick={toggle}
          >
            {t(paused ? "play" : "pause")}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ── where it runs ───────────────────────────────────────────────────────── */

type Where = "local" | "server";
type Filter = Where | "all";

type OpId = "adjust" | "annotate" | "shrink" | "history" | "camera" | "ai" | "sync";
/** A row's words are `op.<id>.op` and `.detail`. */
type Op = { where: Where; id: OpId } | { where: Where; id?: undefined; op: string; detail: string };

/* The two server rows' words, by the registry's name for them. WHICH server
 * rows exist comes from the registry (shared/networkPaths.ts), so a new network
 * path cannot ship without a row; one with no entry here carries the registry's
 * own English and `sends` line rather than going missing. */
const SERVER_ROW: Record<string, OpId> = {
  "Remove background, remove object, read text": "ai",
  "Sync and share links": "sync",
};

const serverRows = (): Op[] => {
  const seen = new Map<string, string>();
  for (const p of NETWORK_PATHS) if (p.homeRow && !seen.has(p.homeRow)) seen.set(p.homeRow, p.sends);
  return [...seen].map(([op, detail]) => {
    const id = SERVER_ROW[op];
    return id ? { where: "server", id } : { where: "server", op, detail };
  });
};

/* The claim, row by row. The server rows stay in it: a list of only the
 * flattering half would be an advertisement. */
const OPS: Op[] = [
  { id: "adjust", where: "local" },
  { id: "annotate", where: "local" },
  { id: "shrink", where: "local" },
  { id: "history", where: "local" },
  { id: "camera", where: "local" },
  ...serverRows(),
];

/* The preview switch's two ends. Nothing here changes a setting: it only shows
 * which rows would reach a server once the online features are in use. */
const LAPTOP = (
  <svg aria-hidden="true" {...ICON} width="36" height="36">
    <path d="M4 4h16v13H4zM4 17l-2 3h20l-2-3" />
  </svg>
);
const CLOUD = (
  <svg aria-hidden="true" {...ICON} width="36" height="36">
    <path d="M7 19a5 5 0 1 1-.7-10A7 7 0 0 1 20 11a4 4 0 0 1-1 8Z" />
  </svg>
);

const FILTERS: Filter[] = ["all", "local", "server"];

/* The live text, with the other state's text laid invisibly in the same cell,
 * so a box is always as tall and as wide as the longer of the two and flipping
 * the switch moves nothing around it. Only the live copy is read out. */
function Steady({ now, other }: { now: ReactNode; other: ReactNode }) {
  return (
    <span className="pf-sw__steady">
      <span>{now}</span>
      <span aria-hidden="true" className="pf-sw__ghost">
        {other}
      </span>
    </span>
  );
}

function IntroText({ copy, live }: { copy: "on" | "off"; live: boolean }) {
  const t = words(home);
  return (
    <div aria-hidden={live ? undefined : true} className={live ? undefined : "pf-sw__ghost"}>
      <p className="pf-sw__cap">{t(`runs.${copy}.cap`)}</p>
      <h2 className="pf-sw__title" id={live ? "runs-title" : undefined} aria-live={live ? "polite" : undefined}>
        {t(`runs.${copy}.title`)
          .split("\n")
          .map((part, i) => (
            <Fragment key={i}>
              {i > 0 && <br />}
              {part}
            </Fragment>
          ))}
      </h2>
      <p className="pf-sw__lead">{t(`runs.${copy}.lead`)}</p>
    </div>
  );
}

function RunsTable({ rows, online, sizer = false }: { rows: typeof OPS; online: boolean; sizer?: boolean }) {
  const t = words(home);
  const r = (role: string) => (sizer ? undefined : role);
  return (
    <div
      role={r("table")}
      aria-label={sizer ? undefined : t("runs.table")}
      aria-hidden={sizer || undefined}
      inert={sizer || undefined}
      className={sizer ? "pf-sw__table pf-sw__sizer" : "pf-sw__table"}
    >
      {rows.map((o) => (
        <div role={r("row")} className={o.where === "server" ? "pf-sw__row pf-sw__row--srv" : "pf-sw__row"} key={o.id ?? o.op}>
          <strong role={r("rowheader")} lang={o.id ? undefined : inEnglish()}>{o.id ? t(`op.${o.id}.op`) : o.op}</strong>
          <p role={r("cell")} lang={o.id ? undefined : inEnglish()}>
            {o.id ? t(`op.${o.id}.detail`) : o.detail}
          </p>
          <span role={r("cell")} className="pf-sw__tag">
            {o.where === "local" ? (
              t("runs.tag.local")
            ) : (
              <Steady now={t(online ? "runs.tag.optional" : "runs.tag.off")} other={t(online ? "runs.tag.off" : "runs.tag.optional")} />
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

function Runs() {
  const t = words(home);
  const [online, setOnline] = useState(false);
  const [where, setWhere] = useState<Filter>("all");
  const shown = OPS.filter((o) => where === "all" || o.where === where);
  const copy = online ? "on" : "off";
  const otherCopy = online ? "off" : "on";

  return (
    <section className={online ? "pf-sw pf-sw--on" : "pf-sw"} id="runs" aria-labelledby="runs-title">
      <div className="pf-sw__in">
        <div className="pf-sw__intro">
          <div className="pf-sw__steady">
            <IntroText copy={copy} live />
            <IntroText copy={otherCopy} live={false} />
          </div>
          <div className="pf-sw__action">
            <b id="runs-switch">{t("runs.switch")}</b>
            <div className="pf-sw__ends">
              <button type="button" className="pf-sw__end" aria-pressed={!online} onClick={() => setOnline(false)}>
                {LAPTOP}
                {t("runs.switch.off")}
              </button>
              <button
                type="button"
                role="switch"
                className="pf-sw__toggle"
                aria-checked={online}
                aria-labelledby="runs-switch"
                aria-describedby="runs-hint"
                onClick={() => setOnline(!online)}
              >
                <span className="pf-sw__word" aria-hidden="true">
                  {t(online ? "runs.word.on" : "runs.word.off")}
                </span>
                <i aria-hidden="true" />
              </button>
              <button type="button" className="pf-sw__end" aria-pressed={online} onClick={() => setOnline(true)}>
                {CLOUD}
                {t("runs.switch.on")}
              </button>
            </div>
            <p className="pf-sw__hint">
              <Steady now={<span id="runs-hint">{t(`runs.${copy}.hint`)}</span>} other={t(`runs.${otherCopy}.hint`)} />
            </p>
            <p className="pf-sw__disclaim">{t("runs.disclaim")}</p>
          </div>
        </div>

        <div className="pf-sw__dir">
          <div role="group" aria-label={t("runs.filter")} className="pf-sw__tags">
            {FILTERS.map((f) => (
              <button key={f} type="button" aria-pressed={where === f} onClick={() => setWhere(f)}>
                {t(`runs.filter.${f}`)}
                <span className="pf-sw__count">{OPS.filter((o) => f === "all" || o.where === f).length}</span>
              </button>
            ))}
          </div>
          {/* The full list sits invisibly under the filtered one, so the band keeps
              the height of "Everything" and the section below never jumps. */}
          <div className="pf-sw__stack">
            <RunsTable rows={OPS} online={online} sizer />
            <RunsTable rows={shown} online={online} />
          </div>
          <p className="pf-sw__note">
            <Rich text={t("runs.weight")} tags={{ b: (x) => <strong>{x}</strong> }} />
          </p>
          <p className="pf-sw__note">
            <Rich text={t("runs.voice")} tags={{ b: (x) => <strong>{x}</strong> }} />
          </p>
        </div>
      </div>
    </section>
  );
}

/* ── a layered file, opened in the tab ───────────────────────────────────── */

type Fmt = "ora" | "ihorse" | "psd";
type OraLib = typeof import("../lib/ora");
// The .ora and .psd readers and writers load on first use, not with the page.
const loadOra = () => import("../lib/ora");
const loadPsd = () => import("../lib/psd");
const loadIhorse = () => import("../lib/ihorse");

/** The sample, "Naji in the Snow", in each format the tabs name. The .psd
 *  opens by itself once the panel scrolls into view, never with the page (it
 *  is about 8 MB); a tab opens the same scene in its own format. */
const SAMPLES: Record<Fmt, { url: string; name: string }> = {
  psd: { url: "/samples/naji-in-the-snow.psd", name: "Naji-in-the-Snow.psd" },
  ora: { url: "/samples/naji-in-the-snow.ora", name: "Naji-in-the-Snow.ora" },
  ihorse: { url: "/samples/naji-in-the-snow.ihorse", name: "Naji-in-the-Snow.ihorse" },
};
/** The loader stays up at least this long, so a fast open still shows it. */
const MIN_LOADING_MS = 900;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const loadPanelWords = async () => {
  const say = await import("../lib/panelWords");
  await say.ready();
  return say;
};

/** An error already in the reader's language. */
class Told extends Error {}

/** What went wrong, for a person: ours, the readers' own reason, or `otherwise`. */
async function problem(e: unknown, otherwise: string) {
  if (e instanceof Told) return e.message;
  try {
    return (await loadPanelWords()).reason(e) ?? otherwise;
  } catch {
    return otherwise;
  }
}

/** What a file is, from its first bytes rather than its name. A .ora and a
 *  .ihorse are both ZIPs, so the name tells those two apart. */
function sniffLayered(buf: ArrayBuffer, name: string, t: Say): Fmt {
  const head = String.fromCharCode(...new Uint8Array(buf, 0, Math.min(4, buf.byteLength)));
  if (head === "8BPS") return "psd";
  if (head.startsWith("PK")) return /\.ihorse$/i.test(name) ? "ihorse" : "ora";
  throw new Told(t("files.error.type"));
}

const FMTS: Fmt[] = ["ora", "ihorse", "psd"];
const EXPORTS = [
  { ext: "png", label: () => "PNG" },
  { ext: "psd", label: (t: Say) => t("files.export.psd") },
  { ext: "ora", label: () => ".ora" },
] as const;

const EyeIcon = () => (
  <svg aria-hidden="true" {...ICON} width="20" height="20">
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);
const CloseIcon = () => (
  <svg aria-hidden="true" {...ICON} strokeWidth={2} width="18" height="18">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);
const UploadIcon = () => (
  <svg aria-hidden="true" {...ICON} strokeWidth={2} width="18" height="18">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
  </svg>
);
const Chevron = ({ d }: { d: string }) => (
  <svg aria-hidden="true" {...ICON} strokeWidth={1.8} width="18" height="18">
    <path d={d} />
  </svg>
);

/** What each format is, and where it opens. Each opens in this panel. */
function FormatNote({ fmt }: { fmt: Fmt }) {
  const t = words(home);
  if (fmt === "ora") return <>{t("files.note.ora")}</>;
  if (fmt === "ihorse")
    return <Rich text={t("files.note.ihorse")} tags={{ a: (x) => <Link to="/ihorse">{x}</Link> }} />;
  return PSD_IN_EDITOR ? (
    <>{t("files.note.psd.editor")}</>
  ) : (
    <Rich text={t("files.note.psd")} tags={{ a: (x) => <Link to="/in-the-works">{x}</Link> }} />
  );
}

function Files() {
  const t = words(home);
  const [fmt, setFmt] = useState<Fmt>("psd");
  const [doc, setDocState] = useState<OraDoc | null>(null);
  /** The open file's format, for its note and the tab that lights up. */
  const [kind, setKind] = useState<Fmt>("psd");
  const [status, setStatus] = useState("");
  /** A file is being opened: the panel shows the loading bar. */
  const [opening, setOpening] = useState(false);
  const [over, setOver] = useState(false);
  const lib = useRef<OraLib | null>(null);
  const docRef = useRef<OraDoc | null>(null);
  const loadId = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  /** The sample's loader plays for 3 s once the panel is on screen. */
  const intro = useSampleIntro(panel);
  /** Set once anything has been opened, so the sample never replaces it. */
  const touched = useRef(false);
  /** A file the visitor opened: the format tabs then only change the note. */
  const userFile = useRef(false);

  const setDoc = (d: OraDoc | null) => {
    docRef.current = d;
    setDocState(d);
  };

  useEffect(() => {
    if (doc && canvas.current && lib.current) lib.current.drawOra(canvas.current, doc, "composite");
  }, [doc, fmt]);
  useEffect(() => () => lib.current?.releaseOra(docRef.current), []);

  /** Open a .psd, .ora or .ihorse. `file` may be a promise (the sample,
   *  still downloading) so the loader is up from the first moment. A .ihorse
   *  is shown as its layers, objects drawn into them (lib/ihorse.ts). */
  const open = async (file: Blob | Promise<Blob>, name: string) => {
    const id = ++loadId.current;
    touched.current = true;
    setStatus(t("files.status.opening", { file: name }));
    setOpening(true);
    const shown = wait(MIN_LOADING_MS);
    try {
      const blob = await file;
      const buf = await blob.arrayBuffer();
      const type = sniffLayered(buf, name, t);
      const say = await loadPanelWords();
      const ora = (lib.current ??= await loadOra());
      let next: OraDoc;
      if (type === "psd") next = await (await loadPsd()).parsePsd(buf, name, blob.size);
      else if (type === "ora") next = await ora.parseOra(buf, name, blob.size);
      else {
        const ih = await loadIhorse();
        const project = await ih.parseIhorse(buf, name, blob.size, say.layerName);
        try {
          next = await ih.toOraDoc(project);
        } finally {
          ih.releaseIhorse(project);
        }
      }
      say.nameLayers(next);
      await shown;
      if (id !== loadId.current) return ora.releaseOra(next);
      ora.releaseOra(docRef.current);
      setDoc(next);
      setKind(type);
      setFmt(type);
      setStatus("");
    } catch (e) {
      const why = await problem(e, t("files.error.read"));
      await shown;
      if (id === loadId.current) setStatus(why);
    } finally {
      if (id === loadId.current) setOpening(false);
    }
  };

  const take = (file: File | undefined) => {
    if (!file) return;
    intro.skip();
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext === "ora" || ext === "psd" || ext === "ihorse") {
      userFile.current = true;
      return void open(file, file.name);
    }
    setStatus(t("files.status.other", { file: file.name }));
  };

  /** A format tab. While the panel shows the sample, it opens the same scene
   *  in that format; over a visitor's own file it only changes the note. */
  const pick = (f: Fmt) => {
    setFmt(f);
    if (!userFile.current && (kind !== f || !docRef.current)) void sample(f);
  };

  const sample = (f: Fmt = "psd") =>
    open(
      fetch(SAMPLES[f].url).then((r) => {
        if (!r.ok) throw new Told(t("files.error.sample"));
        return r.blob();
      }),
      SAMPLES[f].name,
    );

  // The sample opens by itself when the panel comes into view, unless a file
  // was opened first.
  useEffect(() => {
    const el = section.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        if (!touched.current) void sample();
      },
      { rootMargin: "200px 0px" },
    );
    seen.observe(el);
    return () => seen.disconnect();
    // sample() only reads refs and setters; the observer runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    intro.skip();
    loadId.current++;
    touched.current = true;
    lib.current?.releaseOra(docRef.current);
    setDoc(null);
    setOpening(false);
    setStatus("");
  };

  const edit = (layers: OraDoc["layers"]) => {
    if (!doc) return;
    setDoc({ ...doc, layers });
    setStatus("");
  };
  const move = (i: number, d: number) => {
    if (!doc) return;
    const next = doc.layers.slice();
    [next[i], next[i + d]] = [next[i + d], next[i]];
    edit(next);
  };

  const save = async (ext: (typeof EXPORTS)[number]["ext"]) => {
    const ora = lib.current;
    if (!doc || !ora) return;
    setStatus(t("files.status.writing"));
    try {
      const blob = await (ext === "png" ? ora.makePng(doc) : ext === "psd" ? ora.makePsd(doc) : ora.makeOra(doc));
      const name = `${doc.fileName.replace(/\.(ora|psd|ihorse)$/i, "")}.${ext}`;
      ora.download(blob, name);
      setStatus(t("files.status.saved", { file: name, size: (await loadPanelWords()).fileSize(blob.size) }));
    } catch (e) {
      setStatus(await problem(e, t("files.error.write")));
    }
  };

  const shown = doc;
  const showing = shown ? shown.layers.filter((l) => l.visible).length : 0;

  return (
    <section ref={section} className="ih-pad-3xl pf-band pf-band--rule" id="files">
      <header className="board__head">
        <h2 className="board__title">{t("files.title")}</h2>
        <p className="board__deck">
          <Rich text={t("files.deck")} tags={{ a: (x) => <Link to="/openraster">{x}</Link> }} />
        </p>
      </header>
      <div
        ref={panel}
        className={over ? "pf-panel pf-panel--over" : "pf-panel"}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
      >
        <div className="pf-panel__head">
          {FMTS.map((f) => (
            <button key={f} type="button" className="pf-seg" aria-pressed={fmt === f} onClick={() => pick(f)}>
              .{f}
            </button>
          ))}
          <span className="pf-panel__name">{shown?.fileName}</span>
          {shown && (
            <>
              <button type="button" className="cta cta--ink-outline" onClick={close}>
                <CloseIcon />
                {t("files.close")}
              </button>
              <button type="button" className="cta cta--ink" onClick={() => input.current?.click()}>
                <UploadIcon />
                {t("files.upload")}
              </button>
            </>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept=".psd,.ora,.ihorse,image/vnd.adobe.photoshop,image/openraster"
          hidden
          onChange={(e) => {
            take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {shown ? (
          <>
            <div className="pf-panel__body">
              <div
                role="img"
                aria-label={t("files.preview", { file: shown.fileName, showing, total: shown.layers.length })}
                className="pf-preview"
              >
                <canvas ref={canvas} />
                {(opening || intro.playing) && (
                  <ViewerLoading
                    word={t("files.loading")}
                    key={intro.seenAt === null ? "unseen" : "seen"}
                    tone="light"
                    detail={status}
                    fillFrom={intro.playing ? intro.seenAt : null}
                  />
                )}
              </div>
              <div className="pf-layers">
                <p className="pf-label">
                  {t("files.layers.showing", { showing, total: shown.layers.length })}
                </p>
                <ul tabIndex={0} aria-label={t("files.layers")}>
                  {shown.layers.map((l, i) => (
                    <li key={l.id}>
                      <span>{l.name}</span>
                      <button
                        type="button"
                        className="pf-ib"
                        aria-pressed={l.visible}
                        aria-label={t(l.visible ? "files.layer.hide" : "files.layer.show", { name: l.name })}
                        onClick={() => edit(shown.layers.map((x) => (x === l ? { ...x, visible: !x.visible } : x)))}
                      >
                        <EyeIcon />
                      </button>
                      <button type="button" className="pf-ib" aria-label={t("files.layer.up", { name: l.name })} disabled={i === 0} onClick={() => move(i, -1)}>
                        <Chevron d="M6 14l6-6 6 6" />
                      </button>
                      <button
                        type="button"
                        className="pf-ib"
                        aria-label={t("files.layer.down", { name: l.name })}
                        disabled={i === shown.layers.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <Chevron d="M6 10l6 6 6-6" />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="pf-small">
                  <FormatNote fmt={kind} />
                </p>
              </div>
            </div>
            <div className="pf-panel__foot">
              <span className="pf-label">{t("files.export")}</span>
              {EXPORTS.map((x, i) => (
                <button key={x.ext} type="button" className={i === 0 ? "cta cta--ink" : "cta cta--ink-outline"} onClick={() => save(x.ext)}>
                  {x.label(t)}
                </button>
              ))}
              <span aria-live="polite" className="pf-status">
                {status}
              </span>
            </div>
          </>
        ) : (
          <div className="pf-dropzone">
            {(opening || intro.playing) && (
              <ViewerLoading
                    word={t("files.loading")}
                key={intro.seenAt === null ? "unseen" : "seen"}
                tone="light"
                detail={status}
                fillFrom={intro.playing ? intro.seenAt : null}
              />
            )}
            <p className="pf-dropzone__title">{t("files.drop.title")}</p>
            <p className="pf-dropzone__sub">{t("files.drop.sub")}</p>
            <div className="pf-actions">
              <button type="button" className="cta cta--ink" onClick={() => input.current?.click()}>
                <UploadIcon />
                {t("files.upload")}
              </button>
              <button type="button" className="cta cta--ink-outline" onClick={() => void sample(fmt)}>
                {t("files.sample")}
              </button>
            </div>
            <p aria-live="polite" className="pf-status">
              {status}
            </p>
          </div>
        )}
      </div>
      {/* Every format page, one click from home. */}
      <nav aria-label={t("files.formats.label")} className="pf-links">
        <p className="pf-label">{t("files.formats")}</p>
        <ul>
          {FOOTER_FORMATS.map((x) => (
            <li key={x.to}>
              <Link to={x.to}>{x.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}

/* ── Naji ────────────────────────────────────────────────────────────────── */

function Naji() {
  const t = words(home);
  const say = words(site);
  return (
    <section className="ih-pad-3xl pf-band--rule pf-naji" id="naji">
      <figure className="pf-print">
        <img
          src={WINTER ? "/images/naji-snow-portrait.webp" : "/images/naji.webp"}
          alt={WINTER ? say("winter.naji.alt") : t("naji.alt")}
          width="578"
          height="778"
          loading="lazy"
        />
      </figure>
      <div className="pf-naji__text">
        <p className="pf-eye">{t("naji.eyebrow")}</p>
        <h2 className="pf-h2">{t("naji.title")}</h2>
        <p className="pf-deck">{t("naji.1")}</p>
        <p className="pf-deck">{t("naji.2")}</p>
        <Link className="cta cta--ink-outline" to="/about#naji">
          {t("naji.more")}
        </Link>
      </div>
    </section>
  );
}

/* ── how it got here ─────────────────────────────────────────────────────── */

/* Every capture is drawn with object-fit: contain in a box of this ratio, and
 * its callouts are stored in its own pixels, so they are mapped onto the
 * letterboxed box here rather than measured. */
const FRAME_RATIO = 2048 / 1219;
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

function fitTo({ width, height }: Shot) {
  const r = width / height;
  if (r < FRAME_RATIO) {
    const f = r / FRAME_RATIO;
    return (x: number, y: number) => [(1 - f) / 2 + (x / width) * f, y / height] as const;
  }
  const f = FRAME_RATIO / r;
  return (x: number, y: number) => [x / width, (1 - f) / 2 + (y / height) * f] as const;
}

/* The screenshot runs the full width of the page margin, the rail sits under
 * it, and the frame's date and note under the rail. Nothing moves on its own:
 * the rail is the only control. */
function History() {
  const t = words(home);
  const last = SHOTS.length - 1;
  const [cur, setCur] = useState(last);
  // Only frames someone has reached for are downloaded.
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([last]));

  const go = (i: number) => {
    setCur(i);
    setSeen((s) => (s.has(i) ? s : new Set(s).add(i)));
  };

  const s = SHOTS[cur];
  const note = t(`shot.${s.id}.note`);
  const map = fitTo(s);
  const notes = s.annotations ?? [];

  return (
    <section className="ih-pad-2xl pf-band pf-band--rule" id="history">
      <header className="board__head">
        <h2 className="board__title">{t("history.title")}</h2>
        <p className="board__deck">{t("history.deck")}</p>
      </header>
      <div className="pf-hist">
        <figure className="pf-hist__frame">
          {SHOTS.map((x, i) =>
            seen.has(i) ? (
              <img
                key={x.src}
                className={i === cur ? "pf-shot pf-on" : "pf-shot"}
                aria-hidden={i !== cur}
                src={x.src}
                srcSet={x.srcSet}
                sizes={x.srcSet ? "(min-width: 1400px) 1200px, 92vw" : undefined}
                alt={t(`shot.${x.id}.alt`)}
                width={x.width}
                height={x.height}
                loading="lazy"
              />
            ) : null,
          )}
          <div className="pf-co" aria-hidden="true">
            {notes.map((a) => {
              const [l, top] = map(a.x, a.y);
              const [r, b] = map(a.x + a.w, a.y + a.h);
              const [lx, ly] = map(a.lx, a.ly);
              return (
                <Fragment key={a.n}>
                  <span
                    className={`pf-co-mark pf-co-${a.shape}`}
                    style={{ left: pct(l), top: pct(top), width: pct(r - l), height: pct(b - top) }}
                  />
                  <span className={a.up ? "pf-co-label pf-co-up" : "pf-co-label"} style={{ left: pct(lx), top: pct(ly), maxWidth: pct(Math.min(0.42, 0.985 - lx)) }}>
                    <span className="pf-pin">{a.n}</span>
                    <span className="pf-co-text">
                      <Rich text={t(a.say)} tags={{ b: (x) => <strong>{x}</strong> }} />
                    </span>
                  </span>
                </Fragment>
              );
            })}
          </div>
        </figure>
        <div className="pf-hist__ctl">
          <span className="pf-label">{dated(SHOTS[0].date, MONTH)}</span>
          <input
            type="range"
            className="pf-range"
            min={0}
            max={last}
            step={1}
            value={cur}
            onChange={(e) => go(Number(e.target.value))}
            aria-label={t("history.rail")}
            aria-valuetext={t("history.stop", { date: dated(s.date, LONG_DAY), note })}
          />
          <span className="pf-label">{dated(SHOTS[last].date, MONTH)}</span>
        </div>
        <div className="pf-hist__side">
          <div className="pf-hist__when">
            <p className="pf-label">
              {t("of", { n: cur + 1, total: SHOTS.length })}
            </p>
            <p className="pf-hist__stamp">{dated(s.date, LONG_DAY)}</p>
            <p>
              <a className="pf-hist__src" href={s.href}>
                {s.sourceLabel} ↗
              </a>
            </p>
          </div>
          <div className="pf-hist__what">
            <p className="pf-hist__note">{note}</p>
            {notes.length > 0 && (
              <ol className="pf-keys" aria-label={t("history.callouts")}>
                {notes.map((a) => (
                  <li className="pf-key" key={a.n}>
                    <span aria-hidden="true" className="pf-pin">
                      {a.n}
                    </span>
                    <span>
                      <Rich text={t(a.say)} tags={{ b: (x) => <strong>{x}</strong> }} />
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── the close ───────────────────────────────────────────────────────────── */

/* The ones you can switch on today, straight from the /in-the-works register. */
const BETA = (GROUPS.find((g) => g.key === "building")?.items ?? []).filter((f) => f.beta);
const LATEST = [...POSTS].sort((a, b) => b.published.localeCompare(a.published))[0];

function Card({ tab, title, lang, children, link }: { tab: string; title: string; lang?: string; children: ReactNode; link: ReactNode }) {
  return (
    <article className="pf-card">
      <p className="ih-tab">{tab}</p>
      <h3 className="pf-card__title" lang={lang}>
        {title}
      </h3>
      {children}
      <p className="pf-card__more">{link}</p>
    </article>
  );
}

/* What to read next: the betas, the latest post and the architecture. A light
 * band between the dark tool rail and the switch band, so the two dark bands
 * never run together. */
function MoreToRead() {
  const t = words(home);
  const latest = LATEST && localPost(LATEST);
  return (
    <section className="pf-cards" aria-label={t("more.label")}>
      <Card
        tab={t("more.beta.tab")}
        title={t("more.beta.title")}
        link={
          <Link to="/in-the-works">
            {t("more.beta.link")} <Arrow />
          </Link>
        }
      >
        <p className="pf-card__body">{t("more.beta.body")}</p>
        <Tags items={BETA.slice(0, 3).map(nameOf)} />
      </Card>
      {latest && (
        <Card
          tab={t("more.post.tab", { date: dated(latest.published, DAY) })}
          title={latest.headline}
          lang={postLang(latest)}
          link={
            <Link to={postPath(latest)}>
              {t("more.post.link")} <Arrow />
            </Link>
          }
        >
          <p className="pf-card__body" lang={postLang(latest)}>
            {latest.deck}
          </p>
        </Card>
      )}
      <Card
        tab={t("more.learn.tab")}
        title={t("more.learn.title")}
        link={
          <Link to="/architecture">
            {t("more.learn.link")} <Arrow />
          </Link>
        }
      >
        <p className="pf-card__body">{t("more.learn.body")}</p>
      </Card>
    </section>
  );
}

function Closing() {
  const t = words(home);
  return (
    <section className="pf-band--rule pf-close">
      <h2 className="pf-h2 pf-close__title">{t("close.title")}</h2>
      <div className="pf-close__act">
        <a className="cta cta--ink cta--lg" href={editorUrl()}>
          {words(site)("editor.open")}
        </a>
        <p className="pf-label">{t("close.license")}</p>
      </div>
    </section>
  );
}
