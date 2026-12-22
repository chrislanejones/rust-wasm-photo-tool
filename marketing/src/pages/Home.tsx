import { Fragment, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { EDITOR_URL } from "../config";
import { GROUPS } from "../data/comingSoon";
import { POSTS, postPath } from "../data/posts";
import { SHOTS, type Shot } from "../data/shots";
import type { OraDoc } from "../lib/ora";
import { CHRISTMAS } from "../site/season";
import { PSD_IN_EDITOR } from "../site/flags";
import { FOOTER_FORMATS } from "../site/nav";
import { NETWORK_PATHS } from "../../../shared/networkPaths";
import ViewerLoading from "../components/ViewerLoading";
import { useSampleIntro } from "../lib/useSampleIntro";

/* The home page: a board of loose prints, the developing tray of five jobs,
 * the dark tool rail, the where-it-runs table, a layered-file panel that
 * really opens a .ora, Naji, the history rail and the closing cards. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "2026-12-15" → "Dec 15, 2026" (US order), from the string so server and client agree. */
const dayMonthYear = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${MONTHS[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`;
};
/** "2026-12-15" → "December 15, 2026". */
const longDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${MONTH_NAMES[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`;
};
const monthYear = (iso: string) => {
  const [y, m] = iso.split("-");
  return `${MONTHS[parseInt(m, 10) - 1]} ${y}`;
};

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

function Tags({ items }: { items: readonly string[] }) {
  return (
    <div className="made__tags">
      {items.map((t) => (
        <span className="made__tag" key={t}>
          {t}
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
      aria-label={`${name} Movable: drag it, or use the arrow keys.`}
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
  const board = useLooseBoard();
  const loose = CHRISTMAS
    ? "The prints, the note, the horse and the barn are loose."
    : "The prints and the note are loose.";
  return (
    <section className="pf-hero">
      <div className="pf-board" ref={board.boardRef}>
        <div className="pf-mid">
          <p className="pf-eye">Browser-based image annotation and photo editing</p>
          <h1 className="pf-h1">
            <span className="pf-h1__line">
              <span className="pf-word">
                Circle it.
                <svg aria-hidden="true" className="pf-loop" viewBox="0 0 200 80" preserveAspectRatio="none" fill="none" strokeWidth="4" strokeLinecap="round">
                  <path d="M172 12 C120 -4 28 0 10 30 C-6 58 60 80 122 76 C176 72 204 50 190 26 C180 10 150 4 112 6" />
                </svg>
              </span>{" "}
              <span className="pf-word pf-word--crop">
                Crop it.
                <span aria-hidden="true" className="pf-crop pf-crop--tl" />
                <span aria-hidden="true" className="pf-crop pf-crop--br" />
              </span>
            </span>
            <span className="pf-h1__line">
              <span className="pf-word">
                <mark className="mark">Shrink it.</mark>
              </span>{" "}
              <span className="pf-word">Send it.</span>
            </span>
          </h1>
          <ul className="pf-trust">
            <li>$0, forever</li>
            <li>No signup</li>
            <li>Keeps working if the network drops</li>
            <li>No upload to edit</li>
          </ul>
          <div className="pf-actions">
            <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
              Open the editor
            </a>
            <a className="cta cta--ink-outline cta--lg" href="#made-for">
              See annotation tools
            </a>
          </div>
          <p className="pf-quiet">
            <a href="#runs">How local editing works</a>
          </p>
          <p className="pf-hint" style={{ visibility: board.canMove ? "visible" : "hidden" }}>
            {loose} Drag them.
            {board.moved && (
              <button type="button" className="pf-reset" onClick={board.reset}>
                Put them back
              </button>
            )}
          </p>
        </div>

        <Piece id="a" name="Print one, Circle it." left="3%" top="1%" width="clamp(150px, 16.1cqw, 232px)" tilt={-5} board={board}>
          <Print
            n="01"
            title="Circle it."
            line="Loop the problem and label it."
            src="/images/fiat.webp"
            alt="A white Fiat 500 parked on a stone street, with a red loop drawn around its windscreen and a yellow label reading Window Repair."
            w={498}
            h={584}
          />
        </Piece>
        <Piece id="b" name="Print two, Crop it." left="12%" top="49%" width="clamp(140px, 14.9cqw, 214px)" tilt={4} board={board}>
          <Print
            n="02"
            title="Crop it."
            line="Drag to the shape you need."
            src="/images/naji.webp"
            alt="Naji, a chestnut horse, with a 4 by 5 crop frame over his head and shoulders."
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
        <Piece id="c" name="Print three, Shrink it." left="75%" top="4%" width="clamp(190px, 20.8cqw, 300px)" tilt={3} board={board}>
          <Print
            n="03"
            title="Shrink it."
            line={<>1168 &times; 784 down to 866 &times; 570, and 92% lighter.</>}
            src="/images/viper.webp"
            alt="A red sports car by the beach, split down the middle between Original and Edited."
            w={993}
            h={651}
          >
            <span aria-hidden="true" className="pf-chip">
              &minus;92% &middot; 21 KB
            </span>
          </Print>
        </Piece>
        <Piece id="n" name="Sticky note." left="73.5%" top="55%" width="clamp(180px, 17.9cqw, 258px)" tilt={-3} board={board} wideOnly>
          <div className="pf-note">
            <p>
              Point out a problem with an arrow, number the steps in a screenshot or resize a whole set of photos. Edit
              right in your browser without uploading your images or creating an account.
            </p>
          </div>
        </Piece>
        {CHRISTMAS && (
          <Piece
            id="h"
            name="Sticker, the Image Horse horse holding a candy cane."
            left="24%"
            top="6%"
            width="clamp(64px, 6.2cqw, 90px)"
            tilt={7}
            board={board}
          >
            <img
              className="pf-sticker"
              src="/images/candyhorse.webp"
              width="480"
              height="467"
              alt="A cartoon horse head holding a red and white candy cane in its mouth."
            />
          </Piece>
        )}
        {CHRISTMAS && (
          <Piece
            id="s"
            name="Sticker, a red barn with Christmas lights and a horse in the doorway."
            left="31%"
            top="79%"
            width="clamp(76px, 7.6cqw, 110px)"
            tilt={-6}
            board={board}
          >
            <img
              className="pf-sticker"
              src="/images/barn.webp"
              width="344"
              height="360"
              alt="A red barn with snow on the roof and Christmas lights along the eaves, doors open on a chestnut horse inside."
            />
          </Piece>
        )}
      </div>
      <div className="pf-send">
        <span className="pf-eye">04</span>
        <span className="pf-paper__verb">Send it.</span>
        <span className="pf-send__line">Export it, or copy a share link.</span>
        <Tags items={["PNG", "JPEG", "WebP", "AVIF", "Share link"]} />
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
  who: string;
  title: string;
  body: string;
  tags: string[];
  link: { to: string; label: string };
  tilt: number;
  picture: ReactNode;
}

const JOBS: Job[] = [
  {
    who: "Support walkthrough",
    title: "Number the steps on a screenshot.",
    body: "Drop an arrow on the button to press, a numbered pin on each step and a short label beside it. Blur the email address in the corner, then export it straight into the help article.",
    tags: ["Arrows", "Numbered pins", "Text labels", "Blur"],
    link: { to: "/annotate-image", label: "See annotation tools" },
    tilt: -1.2,
    picture: (
      <>
        <img className="pf-dev" src="/images/app.webp" alt="The Image Horse editor with three numbered pins on it and the address bar blurred." />
        <span aria-hidden="true" className="pf-pop pf-blur" style={{ left: "11.5%", top: "4.4%", width: "11.5%", height: "3.8%", animationDelay: "2.2s" }} />
        {pin(1, 44, 12.6, 2.4)}
        {pin(2, 8.3, 39, 2.65)}
        {pin(3, 77.7, 80.5, 2.9)}
      </>
    ),
  },
  {
    who: "Photo note",
    title: "Say it right on the photo.",
    body: "Drop a text bubble, pick one of three typefaces and draw straight on the picture. Add an emoji if the moment calls for it.",
    tags: ["Text bubbles", "Freehand", "Emoji"],
    link: { to: "/annotate-image", label: "See annotation tools" },
    tilt: 1,
    picture: (
      <img
        className="pf-dev"
        src="/images/home-note.webp"
        alt="Naji, a chestnut horse, under a tree in his pasture, with a text bubble reading Meet Naji!, a red arrow drawn to his face and a heart emoji."
      />
    ),
  },
  {
    who: "Photo cleanup",
    title: "Crop it, brighten it, erase the stray sign.",
    body: "Crop to the shape you need, press Auto for a starting point, then paint over the bin in the background and the Magic Eraser fills it in from the pixels around it.",
    tags: ["Crop", "Auto tone", "Magic Eraser", "Presets"],
    link: { to: "/photo-editor", label: "See the photo editor" },
    tilt: -0.8,
    picture: (
      <>
        <img className="pf-dev" src="/images/home-cleanup.webp" alt="A green Porsche under palm trees, split between Original on the left and Edited on the right." />
        <span aria-hidden="true" className="pf-pop pf-chip" style={{ animationDelay: "2.5s" }}>
          Preset: Warm
        </span>
      </>
    ),
  },
  {
    who: "Redaction",
    title: "Hide what shouldn’t be seen.",
    body: "Blur a face, pixelate a number plate or put a black box over an address. Then keep the camera data, strip it, or drop just the GPS.",
    tags: ["Blur", "Pixelate", "Black box", "Strip GPS"],
    link: { to: "/blur-image", label: "See blur and redaction" },
    tilt: 1.3,
    picture: (
      <>
        <img
          className="pf-dev"
          src="/images/home-redact.webp"
          alt="A grey SUV in a car park, with its number plate covered by a black box and the building behind it blurred."
        />
        <span aria-hidden="true" className="pf-pop pf-blur" style={{ left: "70%", top: "3%", width: "30%", height: "16%", animationDelay: "2.4s" }} />
        <span aria-hidden="true" className="pf-pop pf-box" style={{ left: "11.5%", top: "63.5%", width: "12%", height: "11%", animationDelay: "2.75s" }} />
      </>
    ),
  },
  {
    who: "Batch resize",
    title: "Forty product photos, one pass.",
    body: "Resize and compress a whole folder at once, crop them all to one shape, stamp your logo on every frame and export to WebP or AVIF for a faster page.",
    tags: ["Batch resize", "Logo stamp", "WebP · AVIF"],
    link: { to: "/batch-image-editor", label: "See the batch editor" },
    tilt: -1,
    picture: (
      <>
        <div role="img" aria-label="Six car photos in a grid" className="pf-grid6">
          {BATCH.map((src, i) => (
            <img key={src} className="pf-dev" src={src} alt="" style={{ animationDelay: `${0.76 + i * 0.16}s` }} />
          ))}
        </div>
        <span aria-hidden="true" className="pf-pop pf-chip" style={{ animationDelay: "2.6s" }}>
          6 photos &middot; one pass
        </span>
      </>
    ),
  },
];

function Jobs() {
  const { index: job, paused, run, pick, toggle } = useAutoplay(JOBS.length, CYCLE_S);
  const j = JOBS[job];

  return (
    <section className="ih-pad-3xl pf-band pf-band--rule" id="made-for">
      <header className="board__head">
        <h2 className="board__title">Made for the jobs in between.</h2>
        <p className="board__deck">
          Not a darkroom. Not a design suite. Image Horse is for the five-minute picture job that keeps landing on your
          desk. Here are five, start to finish.
        </p>
      </header>
      <div className="pf-jobs">
        <div role="group" aria-label="Five jobs" className="pf-jobs__list">
          {JOBS.map((x, i) => (
            <button key={x.who} type="button" className="pf-row" aria-pressed={i === job} onClick={() => pick(i)}>
              <span className="pf-row__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="pf-row__who">{x.who}</span>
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
              {paused ? "Play" : "Pause"}
            </button>
            <span className="pf-label">
              {job + 1} of {JOBS.length}
            </span>
          </div>
        </div>
        <div className="pf-jobs__show">
          <div className="pf-tray">
            <span aria-hidden="true" className="pf-tray__name">
              DEVELOPER
            </span>
            <div className="pf-bath">
              <Fragment key={job}>
                <div className="pf-frame" style={{ transform: `rotate(${j.tilt}deg)` }}>
                  <div className="pf-drop pf-frame__paper">
                    <div className="pf-frame__pic">{j.picture}</div>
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
              <h3 className="made__title">{j.title}</h3>
              <p className="made__body">{j.body}</p>
              <div className="pf-cap__row">
                <Tags items={j.tags} />
                <Link to={j.link.to} className="pf-more">
                  {j.link.label} <Arrow />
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

/* One set: the live editor in a real Chrome window, 1600×960 at 2×, the same
 * eight photos in the gallery each time with a different one open. Saved at
 * 2000×1200, the 5:3 of .pf-shots. Replace them all together, never one. */
const TOOLS: { name: string; icon: ReactNode; src: string; alt: string; text: string }[] = [
  {
    name: "Presets",
    icon: (
      <>
        <path d="M11 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        <path d="M19 3v4M17 5h4" />
      </>
    ),
    src: "/images/tour-presets.webp",
    alt: "The editor in a Chrome window, open to Presets: a red Viper split between the original and a Mono preview.",
    text: "Twelve looks. Preview one on the photo before you keep it.",
  },
  {
    name: "Magic wand",
    icon: (
      <>
        <path d="M4 20L15 9" />
        <path d="M13.5 7.5l3 3" />
        <path d="M17 3v3M15.5 4.5h3M20 10v3M18.5 11.5h3M9 3v2M8 4h2" />
      </>
    ),
    src: "/images/tour-wand.webp",
    alt: "The editor open to Magic Wand, with the sky selected right up to the roof and hood of a white Grand Wagoneer.",
    text: "One click and the selection hugs the edge. Everything you do next stays inside it.",
  },
  {
    name: "Brush",
    icon: (
      <>
        <path d="M18.4 2.6a2.1 2.1 0 0 1 3 3L11 16l-3-3z" />
        <path d="M8 13c-2.2 0-4 1.8-4 4 0 1.5-1 2.5-2 3 1 .7 2.4 1 4 1 2.8 0 5-2.2 5-5" />
      </>
    ),
    src: "/images/tour-brush.webp",
    alt: "The editor open to Brush, with a red circle and arrow painted around the headlight of a silver Porsche 911.",
    text: "Paint on the photo. Stroke Stabilizer smooths a shaky hand or a trackpad.",
  },
  {
    name: "Shapes",
    icon: (
      <>
        <circle cx="9" cy="9" r="6" />
        <rect x="11" y="11" width="10" height="10" rx="1.5" />
      </>
    ),
    src: "/images/tour-shapes.webp",
    alt: "The editor open to Shapes, with an orange rounded box around the front of a black Rivian and a circle around its back wheel.",
    text: "Boxes and callouts, with a corner radius and a sloppiness slider.",
  },
  {
    name: "Pins",
    icon: (
      <>
        <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />
        <path d="M9.8 12.5l2.2-5.5 2.2 5.5M10.6 10.7h2.8" />
      </>
    ),
    src: "/images/tour-pins.webp",
    alt: "The editor open to Pins, with pins 1, 2 and 3 on the headlight, grille and wheel of a blue Buick Envision.",
    text: "Numbered or lettered pins, one on each step.",
  },
  {
    name: "Layers",
    icon: (
      <>
        <path d="M12 3l9 5-9 5-9-5z" />
        <path d="M3 12.5l9 5 9-5" />
        <path d="M3 17l9 5 9-5" />
      </>
    ),
    src: "/images/tour-layers.webp",
    alt: "The editor open to Layers, with the words Grand Wagoneer on their own layer over a photo of a black one, and the layer list on the right.",
    text: "Move, resize or mask a layer. Real layers, so you can undo any of it.",
  },
  {
    name: "Resize & Compress",
    icon: (
      <>
        <rect x="7.5" y="5" width="9" height="14" rx="1.5" />
        <path d="M1 12h4M3.5 10l2 2-2 2" />
        <path d="M23 12h-4M20.5 10l-2 2 2 2" />
      </>
    ),
    src: "/images/tour-resize.webp",
    alt: "The editor open to Resize and Compress, with a gray Buick Envision scaled to 80 percent and its weight passing Google’s PageSpeed limit.",
    text: "One click to resize, one to compress, with the image weight shown against Google’s PageSpeed limit.",
  },
  {
    name: "Batch",
    icon: (
      <>
        <rect x="2" y="4" width="9" height="7" rx="1" transform="rotate(-12 6.5 7.5)" />
        <rect x="12.5" y="3" width="9" height="7" rx="1" transform="rotate(9 17 6.5)" />
        <rect x="7" y="13" width="10" height="8" rx="1" transform="rotate(-4 12 17)" />
      </>
    ),
    src: "/images/tour-batch.webp",
    alt: "The editor open to Batch Resize and Compress, with all eight car photos in the run, set to 800 pixels wide and WebP.",
    text: "Resize and compress a whole folder in one pass.",
  },
];

function Tools() {
  const { index: tool, paused, run, pick, toggle } = useAutoplay(TOOLS.length, TOOL_S);
  const t = TOOLS[tool];
  return (
    <section className="ih-pad-3xl pf-dark" id="editor">
      <div className="pf-split">
        <h2 className="pf-h2 pf-split__title">Every tool you&rsquo;d reach for. None you&rsquo;d have to learn.</h2>
        <p className="pf-split__deck">
          All of it is free, and with a photo open it keeps working if the network drops. Your edits are kept in this
          browser between visits; sign in only if you want them on another machine, a share link, or the AI tools.
        </p>
      </div>
      <div className="pf-toolrow">
        <div className="pf-rail" role="group" aria-label={`${TOOLS.length} tools`}>
          {TOOLS.map((x, i) => (
            <button
              key={x.name}
              type="button"
              className="pf-tile"
              aria-pressed={i === tool}
              onClick={() => pick(i)}
            >
              <svg aria-hidden="true" {...ICON} width="26" height="26">
                {x.icon}
              </svg>
              <span>{x.name}</span>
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
              alt={x.alt}
              loading="lazy"
            />
          ))}
        </figure>
      </div>
      <div className="pf-toolfoot">
        <p className="pf-toolfoot__text">
          <strong>{t.name}.</strong> {t.text}
        </p>
        <div className="pf-toolfoot__ctl">
          <span className="pf-label">
            {tool + 1} of {TOOLS.length}
          </span>
          <button
            type="button"
            className="cta cta--outline"
            aria-pressed={paused}
            style={{ background: "transparent" }}
            onClick={toggle}
          >
            {paused ? "Play" : "Pause"}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ── where it runs ───────────────────────────────────────────────────────── */

type Where = "local" | "server";
type Filter = Where | "all";

/* The two server rows' copy, in the page's own voice. WHICH server rows exist
 * comes from the registry (shared/networkPaths.ts), so a new network path
 * cannot ship without a row; one with no entry here carries the registry's own
 * `sends` line rather than going missing. */
const SERVER_ROW_DETAIL: Record<string, string> = {
  "Remove background, remove object, read text": "AI models that don’t fit in a browser. Sign in first",
  "Sync and share links": "Optional. Local editing needs no upload",
};

const serverRows = () => {
  const seen = new Map<string, string>();
  for (const p of NETWORK_PATHS) if (p.homeRow && !seen.has(p.homeRow)) seen.set(p.homeRow, p.sends);
  return [...seen].map(([op, sends]) => ({ op, where: "server" as const, detail: SERVER_ROW_DETAIL[op] ?? sends }));
};

/* The claim, row by row. The server rows stay in it: a list of only the
 * flattering half would be an advertisement. */
const OPS: { op: string; where: Where; detail: string }[] = [
  { op: "Crop, resize, filters, presets", where: "local", detail: "Your processor does the maths, in the page" },
  { op: "Arrows, pins, text, blur and redaction", where: "local", detail: "Real layers, so you can move or undo any of it" },
  { op: "Shrinking to PNG · JPEG · WebP · AVIF", where: "local", detail: "One click to resize, one to compress" },
  { op: "Your originals and edit history", where: "local", detail: "Kept in this browser, undo to 1000 steps" },
  { op: "Camera data (location, device)", where: "local", detail: "Keep it, strip it, or drop just the GPS" },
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

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "local", label: "On your computer" },
  { key: "server", label: "On a server" },
];

const RUNS_COPY = {
  off: {
    cap: "Browser only · No sign-in",
    title: ["Your photos stay", "on your computer."],
    lead: "Most online editors upload your picture the moment you open it. Image Horse crops, annotates and exports it inside this tab instead, with no upload and no account.",
    hint: "Switch on to see what reaches a server.",
  },
  on: {
    cap: "Online features · Only if you use them",
    title: ["You choose what", "goes online."],
    lead: "Everyday edits still run in your browser. The AI tools, sync and share links send images to a server, and only once you sign in and use them.",
    hint: "Switch off for editing that never leaves the tab.",
  },
} as const;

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

function IntroText({ copy, live }: { copy: (typeof RUNS_COPY)["on" | "off"]; live: boolean }) {
  return (
    <div aria-hidden={live ? undefined : true} className={live ? undefined : "pf-sw__ghost"}>
      <p className="pf-sw__cap">{copy.cap}</p>
      <h2 className="pf-sw__title" id={live ? "runs-title" : undefined} aria-live={live ? "polite" : undefined}>
        {copy.title[0]}
        <br />
        {copy.title[1]}
      </h2>
      <p className="pf-sw__lead">{copy.lead}</p>
    </div>
  );
}

function RunsTable({ rows, online, sizer = false }: { rows: typeof OPS; online: boolean; sizer?: boolean }) {
  const r = (role: string) => (sizer ? undefined : role);
  return (
    <div
      role={r("table")}
      aria-label={sizer ? undefined : "Every operation, and where it runs"}
      aria-hidden={sizer || undefined}
      inert={sizer || undefined}
      className={sizer ? "pf-sw__table pf-sw__sizer" : "pf-sw__table"}
    >
      {rows.map((o) => (
        <div role={r("row")} className={o.where === "server" ? "pf-sw__row pf-sw__row--srv" : "pf-sw__row"} key={o.op}>
          <strong role={r("rowheader")}>{o.op}</strong>
          <p role={r("cell")}>{o.detail}</p>
          <span role={r("cell")} className="pf-sw__tag">
            {o.where === "local" ? (
              "In your browser"
            ) : (
              <Steady now={online ? "Online · optional" : "Online · off"} other={online ? "Online · off" : "Online · optional"} />
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

function Runs() {
  const [online, setOnline] = useState(false);
  const [where, setWhere] = useState<Filter>("all");
  const shown = OPS.filter((o) => where === "all" || o.where === where);
  const copy = online ? RUNS_COPY.on : RUNS_COPY.off;
  const otherCopy = online ? RUNS_COPY.off : RUNS_COPY.on;

  return (
    <section className={online ? "pf-sw pf-sw--on" : "pf-sw"} id="runs" aria-labelledby="runs-title">
      <div className="pf-sw__in">
        <div className="pf-sw__intro">
          <div className="pf-sw__steady">
            <IntroText copy={copy} live />
            <IntroText copy={otherCopy} live={false} />
          </div>
          <div className="pf-sw__action">
            <b id="runs-switch">Online features</b>
            <div className="pf-sw__ends">
              <button type="button" className="pf-sw__end" aria-pressed={!online} onClick={() => setOnline(false)}>
                {LAPTOP}
                Browser only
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
                  {online ? "ON" : "OFF"}
                </span>
                <i aria-hidden="true" />
              </button>
              <button type="button" className="pf-sw__end" aria-pressed={online} onClick={() => setOnline(true)}>
                {CLOUD}
                Online tools
              </button>
            </div>
            <p className="pf-sw__hint">
              <Steady now={<span id="runs-hint">{copy.hint}</span>} other={otherCopy.hint} />
            </p>
            <p className="pf-sw__disclaim">Preview only · Your settings won&rsquo;t change</p>
          </div>
        </div>

        <div className="pf-sw__dir">
          <div role="group" aria-label="Filter by where it runs" className="pf-sw__tags">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" aria-pressed={where === f.key} onClick={() => setWhere(f.key)}>
                {f.label}
                <span className="pf-sw__count">{OPS.filter((o) => f.key === "all" || o.where === f.key).length}</span>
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
            <strong>1&nbsp;MB</strong> is the whole editor to download, smaller than most photos you&rsquo;ll open in
            it. After that, your computer does the work.
          </p>
          <p className="pf-sw__note">
            One more, with no sign-in: <strong>Voice commands</strong> (Beta). Your browser sends what you say to its
            maker to turn it into text. Never a photo, and nothing to us.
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

/** The sample, "Gifts at the Manger", in each format the tabs name. The .psd
 *  opens by itself once the panel scrolls into view, never with the page (it
 *  is about 15 MB); a tab opens the same scene in its own format. */
const SAMPLES: Record<Fmt, { url: string; name: string }> = {
  psd: { url: "/samples/gifts-at-the-manger.psd", name: "Gifts-at-the-Manger.psd" },
  ora: { url: "/samples/gifts-at-the-manger.ora", name: "Gifts-at-the-Manger.ora" },
  ihorse: { url: "/samples/gifts-at-the-manger.ihorse", name: "Gifts-at-the-Manger.ihorse" },
};
/** The loader stays up at least this long, so a fast open still shows it. */
const MIN_LOADING_MS = 900;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** What a file is, from its first bytes rather than its name. A .ora and a
 *  .ihorse are both ZIPs, so the name tells those two apart. */
function sniffLayered(buf: ArrayBuffer, name: string): Fmt {
  const head = String.fromCharCode(...new Uint8Array(buf, 0, Math.min(4, buf.byteLength)));
  if (head === "8BPS") return "psd";
  if (head.startsWith("PK")) return /\.ihorse$/i.test(name) ? "ihorse" : "ora";
  throw new Error("That isn't a .psd, .ora or .ihorse file.");
}

const FMTS: Fmt[] = ["ora", "ihorse", "psd"];
const EXPORTS = [
  { ext: "png", label: "PNG" },
  { ext: "psd", label: "Layered PSD" },
  { ext: "ora", label: ".ora" },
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
  if (fmt === "ora")
    return <>.ora is the open layered format shared by Krita, GIMP and MyPaint: a ZIP with one PNG per layer.</>;
  if (fmt === "ihorse")
    return (
      <>
        .ihorse is Image Horse&rsquo;s own project file. Text, arrows and pins stay editable in it; here they are drawn
        into their layers. <Link to="/ihorse">Take one apart on the .ihorse page</Link>.
      </>
    );
  return PSD_IN_EDITOR ? (
    <>.psd is Photoshop&rsquo;s layered file. Image Horse opens and saves it without Photoshop.</>
  ) : (
    <>
      .psd is Photoshop&rsquo;s layered file. It opens here, no Photoshop needed, and saves as PNG, layered PSD or .ora.
      PSD in the editor is being built; see <Link to="/in-the-works">What&rsquo;s coming</Link>.
    </>
  );
}

function Files() {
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
    setStatus(`Opening ${name}…`);
    setOpening(true);
    const shown = wait(MIN_LOADING_MS);
    try {
      const blob = await file;
      const buf = await blob.arrayBuffer();
      const type = sniffLayered(buf, name);
      const ora = (lib.current ??= await loadOra());
      let next: OraDoc;
      if (type === "psd") next = await (await loadPsd()).parsePsd(buf, name, blob.size);
      else if (type === "ora") next = await ora.parseOra(buf, name, blob.size);
      else {
        const ih = await loadIhorse();
        const project = await ih.parseIhorse(buf, name, blob.size);
        try {
          next = await ih.toOraDoc(project);
        } finally {
          ih.releaseIhorse(project);
        }
      }
      await shown;
      if (id !== loadId.current) return ora.releaseOra(next);
      ora.releaseOra(docRef.current);
      setDoc(next);
      setKind(type);
      setFmt(type);
      setStatus("");
    } catch (e) {
      await shown;
      if (id === loadId.current) setStatus(e instanceof Error ? e.message : "That file could not be read.");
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
    setStatus(`${file.name} was not opened: this panel opens .psd, .ora and .ihorse files.`);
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
        if (!r.ok) throw new Error("The sample couldn't be downloaded. Upload a file instead.");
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
    setStatus("Writing…");
    try {
      const blob = await (ext === "png" ? ora.makePng(doc) : ext === "psd" ? ora.makePsd(doc) : ora.makeOra(doc));
      const name = `${doc.fileName.replace(/\.(ora|psd|ihorse)$/i, "")}.${ext}`;
      ora.download(blob, name);
      setStatus(`Saved ${name}, ${ora.kb(blob.size)}`);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "That file could not be written.");
    }
  };

  const shown = doc;
  const showing = shown ? shown.layers.filter((l) => l.visible).length : 0;

  return (
    <section ref={section} className="ih-pad-3xl pf-band pf-band--rule" id="files">
      <header className="board__head">
        <h2 className="board__title">Open a layered file, right here.</h2>
        <p className="board__deck">
          Drop a .psd, .ora or .ihorse anywhere on this panel. It isn&rsquo;t uploaded. Hide, reorder and save the layers, then
          export as PNG, layered PSD or .ora. <Link to="/openraster">More about OpenRaster</Link>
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
                Close file
              </button>
              <button type="button" className="cta cta--ink" onClick={() => input.current?.click()}>
                <UploadIcon />
                Upload file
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
                aria-label={`Preview of ${shown.fileName}: ${showing} of ${shown.layers.length} layers showing.`}
                className="pf-preview"
              >
                <canvas ref={canvas} />
                {(opening || intro.playing) && (
                  <ViewerLoading
                    key={intro.seenAt === null ? "unseen" : "seen"}
                    tone="light"
                    detail={status}
                    fillFrom={intro.playing ? intro.seenAt : null}
                  />
                )}
              </div>
              <div className="pf-layers">
                <p className="pf-label">
                  Layers, top first &middot; {showing} of {shown.layers.length} showing
                </p>
                <ul tabIndex={0} aria-label="Layers, top first">
                  {shown.layers.map((l, i) => (
                    <li key={l.id}>
                      <span>{l.name}</span>
                      <button
                        type="button"
                        className="pf-ib"
                        aria-pressed={l.visible}
                        aria-label={`${l.visible ? "Hide" : "Show"} ${l.name}`}
                        onClick={() => edit(shown.layers.map((x) => (x === l ? { ...x, visible: !x.visible } : x)))}
                      >
                        <EyeIcon />
                      </button>
                      <button type="button" className="pf-ib" aria-label={`Move ${l.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                        <Chevron d="M6 14l6-6 6 6" />
                      </button>
                      <button
                        type="button"
                        className="pf-ib"
                        aria-label={`Move ${l.name} down`}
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
              <span className="pf-label">Export</span>
              {EXPORTS.map((x, i) => (
                <button key={x.ext} type="button" className={i === 0 ? "cta cta--ink" : "cta cta--ink-outline"} onClick={() => save(x.ext)}>
                  {x.label}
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
                key={intro.seenAt === null ? "unseen" : "seen"}
                tone="light"
                detail={status}
                fillFrom={intro.playing ? intro.seenAt : null}
              />
            )}
            <p className="pf-dropzone__title">Drop a .psd, .ora or .ihorse file here</p>
            <p className="pf-dropzone__sub">The file is opened here, in this tab.</p>
            <div className="pf-actions">
              <button type="button" className="cta cta--ink" onClick={() => input.current?.click()}>
                <UploadIcon />
                Upload file
              </button>
              <button type="button" className="cta cta--ink-outline" onClick={() => void sample(fmt)}>
                Open the sample
              </button>
            </div>
            <p aria-live="polite" className="pf-status">
              {status}
            </p>
          </div>
        )}
      </div>
      {/* Every format page, one click from home. */}
      <nav aria-label="File format pages" className="pf-links">
        <p className="pf-label">File formats</p>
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
  return (
    <section className="ih-pad-3xl pf-band--rule pf-naji" id="naji">
      <figure className="pf-print">
        <img
          src="/images/naji.webp"
          alt="Naji, a chestnut horse in a blue and patterned halter, standing under a tree in a fenced green pasture and looking straight at the camera."
          width="578"
          height="778"
          loading="lazy"
        />
      </figure>
      <div className="pf-naji__text">
        <p className="pf-eye">The horse</p>
        <h2 className="pf-h2">Named after Naji.</h2>
        <p className="pf-deck">
          Naji &mdash; Arabic for &ldquo;survivor&rdquo; &mdash; is an Arabian horse. He is the only horse of his herd who
          survived, which is what the name means.
        </p>
        <p className="pf-deck">
          He is why the editor is named after a horse. A workhorse is a tool that does the job and does not fuss. Image
          Horse.
        </p>
        <Link className="cta cta--ink-outline" to="/about#naji">
          Read his story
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
  const last = SHOTS.length - 1;
  const [cur, setCur] = useState(last);
  // Only frames someone has reached for are downloaded.
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([last]));

  const go = (i: number) => {
    setCur(i);
    setSeen((s) => (s.has(i) ? s : new Set(s).add(i)));
  };

  const s = SHOTS[cur];
  const map = fitTo(s);
  const notes = s.annotations ?? [];

  return (
    <section className="ih-pad-2xl pf-band pf-band--rule" id="history">
      <header className="board__head">
        <h2 className="board__title">How it got here.</h2>
        <p className="board__deck">
          Every frame is a real capture, linked back to the commit it came from. Drag the rail to walk the editor back
          through its own releases.
        </p>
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
                alt={x.alt}
                width={x.width}
                height={x.height}
                loading="lazy"
              />
            ) : null,
          )}
          <div className="pf-co" aria-hidden="true">
            {notes.map((a) => {
              const [l, t] = map(a.x, a.y);
              const [r, b] = map(a.x + a.w, a.y + a.h);
              const [lx, ly] = map(a.lx, a.ly);
              return (
                <Fragment key={a.n}>
                  <span
                    className={`pf-co-mark pf-co-${a.shape}`}
                    style={{ left: pct(l), top: pct(t), width: pct(r - l), height: pct(b - t) }}
                  />
                  <span className={a.up ? "pf-co-label pf-co-up" : "pf-co-label"} style={{ left: pct(lx), top: pct(ly), maxWidth: pct(Math.min(0.42, 0.985 - lx)) }}>
                    <span className="pf-pin">{a.n}</span>
                    <span className="pf-co-text">
                      <strong>{a.title}</strong> {a.text}
                    </span>
                  </span>
                </Fragment>
              );
            })}
          </div>
        </figure>
        <div className="pf-hist__ctl">
          <span className="pf-label">{monthYear(SHOTS[0].date)}</span>
          <input
            type="range"
            className="pf-range"
            min={0}
            max={last}
            step={1}
            value={cur}
            onChange={(e) => go(Number(e.target.value))}
            aria-label="Show the editor as it looked at an earlier release"
            aria-valuetext={`${longDate(s.date)} — ${s.note}`}
          />
          <span className="pf-label">{monthYear(SHOTS[last].date)}</span>
        </div>
        <div className="pf-hist__side">
          <div className="pf-hist__when">
            <p className="pf-label">
              {cur + 1} of {SHOTS.length}
            </p>
            <p className="pf-hist__stamp">{longDate(s.date)}</p>
            <p>
              <a className="pf-hist__src" href={s.href}>
                {s.sourceLabel} ↗
              </a>
            </p>
          </div>
          <div className="pf-hist__what">
            <p className="pf-hist__note">{s.note}</p>
            {notes.length > 0 && (
              <ol className="pf-keys" aria-label="What this screenshot points out">
                {notes.map((a) => (
                  <li className="pf-key" key={a.n}>
                    <span aria-hidden="true" className="pf-pin">
                      {a.n}
                    </span>
                    <span>
                      <strong>{a.title}</strong> {a.text}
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

function Card({ tab, title, children, link }: { tab: string; title: string; children: ReactNode; link: ReactNode }) {
  return (
    <article className="pf-card">
      <p className="ih-tab">{tab}</p>
      <h3 className="pf-card__title">{title}</h3>
      {children}
      <p className="pf-card__more">{link}</p>
    </article>
  );
}

/* What to read next: the betas, the latest post and the architecture. A light
 * band between the dark tool rail and the switch band, so the two dark bands
 * never run together. */
function MoreToRead() {
  return (
    <section className="pf-cards" aria-label="More to read">
      <Card
        tab="Beta · behind a flag"
        title="Try what’s still being built."
        link={
          <Link to="/in-the-works">
            See what&rsquo;s coming <Arrow />
          </Link>
        }
      >
        <p className="pf-card__body">
          Some features are finished enough to use but not switched on yet. Turn one on and it opens in the editor.
        </p>
        <Tags items={BETA.slice(0, 3).map((f) => f.name)} />
      </Card>
      {LATEST && (
        <Card
          tab={`Latest post · ${dayMonthYear(LATEST.published)}`}
          title={LATEST.headline}
          link={
            <Link to={postPath(LATEST)}>
              Read the post <Arrow />
            </Link>
          }
        >
          <p className="pf-card__body">{LATEST.deck}</p>
        </Card>
      )}
      <Card
        tab="Learn · Architecture"
        title="One plane is the editor. The other is optional."
        link={
          <Link to="/architecture">
            Read how it&rsquo;s built <Arrow />
          </Link>
        }
      >
        <p className="pf-card__body">
          The editor is Rust compiled to WebAssembly, running on your machine. The server handles sign-in, sync and
          share links, and the editor works with it switched off.
        </p>
      </Card>
    </section>
  );
}

function Closing() {
  return (
    <section className="pf-band--rule pf-close">
      <h2 className="pf-h2 pf-close__title">Open an image. That&rsquo;s the whole signup.</h2>
      <div className="pf-close__act">
        <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
          Open the editor
        </a>
        <p className="pf-label">MIT licensed &middot; open source</p>
      </div>
    </section>
  );
}
