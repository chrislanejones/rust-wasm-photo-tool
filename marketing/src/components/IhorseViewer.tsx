import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
} from "react";
import {
  download,
  makeOra,
  makePsd,
  releaseOra,
  safeName,
  tick,
} from "../lib/ora";
import {
  drawIhorse,
  drawLayer,
  IhorseError,
  parseIhorse,
  pinLabel,
  privacyNotes,
  releaseIhorse,
  shapeId,
  toOraDoc,
  type IhDoc,
  type IhLayer,
  type IhPick,
  type IhShape,
  type IhView,
} from "../lib/ihorse";
import { afterPageLoad } from "../lib/afterLoad";
import { useSampleIntro } from "../lib/useSampleIntro";
import { ihorse } from "../i18n/en-US/ihorse";
import { formatNumber, words } from "../i18n/words";
import ViewerLoading from "./ViewerLoading";

/* The project viewer on /ihorse, drawn as the layered viewer of the format
 * pages: a dark stage with the picture, the layer list beside it, and a
 * Convert bar under both.
 *
 * Opens a .ihorse in the tab and shows what makes it a project rather than a
 * picture: every layer with its opacity and mask, and the text, arrows and
 * pins that stay editable in the editor. Layers can be hidden, reordered,
 * faded and pulled apart; a mask can be looked at on its own; an object can
 * be picked out on the picture; the whole thing can be written out as a .ora,
 * a PSD or a PNG. Nothing is uploaded.
 *
 * The sample is "Gifts at the Manger", the nativity the home page opens as a
 * .psd, saved as a project by the editor itself (`pnpm sample:ihorse nativity`
 * in the repo writes it). It is fetched once the page has finished loading
 * (lib/afterLoad.ts), so the prerender writes the empty state and the sample
 * replaces it without slowing the page itself.
 */

export const IHORSE_SAMPLE_URL = "/samples/gifts-at-the-manger.ihorse";
const IHORSE_SAMPLE_NAME = "Gifts-at-the-Manger.ihorse";

/** The stage's views. "apart" lifts the layers off each other in 3D. */
type View = IhView | "apart";
type Target = "ora" | "psd" | "png";

const VIEWS = ["layers", "apart", "merged", "mask"] as const satisfies View[];
const TARGETS = ["ora", "psd", "png"] as const satisfies Target[];
const formatName = (t: Target) => (t === "png" ? "PNG" : `.${t}`);

const short = (s: string, n = 34) =>
  s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
const objectCount = (l: IhLayer) => l.texts.length + l.shapes.length;

type T = ReturnType<typeof words<(typeof ihorse)["messages"]>>;
/** For the ids lib/ihorse.ts gives, whose variables come with them. */
type Say = (
  id: keyof (typeof ihorse)["messages"],
  vars?: Readonly<Record<string, string | number>>,
) => string;

const pct = (t: T, v: number) => t("percent", { n: Math.round(v * 100) });
/** A file's size, 1,000-based as in lib/ora.ts `kb`. */
const size = (t: T, n: number) =>
  n < 1_000
    ? t("size.b", { n })
    : n < 999_500
      ? t("size.kb", { n: Math.round(n / 1_000) })
      : t("size.mb", {
          n: formatNumber(n / 1_000_000, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
            useGrouping: false,
          }),
        });

/** A failure as a sentence. `other` is for one this viewer has no words for. */
const failure = (e: unknown, other: "error.open" | "error.export") => {
  const t = words(ihorse);
  return e instanceof IhorseError ? (t as Say)(e.id, e.vars) : t(other);
};

/** "Arrow", "Pin 2", "Diagram shape". */
const shapeName = (t: T, s: IhShape) =>
  (t as Say)(shapeId(s), { label: pinLabel(s) });

/** The short line under a layer's name in the list. */
function layerMeta(t: T, l: IhLayer) {
  const objects = objectCount(l);
  return [
    pct(t, l.opacity),
    l.kind === "canvas" ? t("meta.canvas") : null,
    l.mask ? t("meta.masked") : null,
    l.overlay ? t("meta.overlay") : null,
    objects ? t("objects", { count: objects }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** What the selected layer is, in sentences. */
function layerNote(t: T, l: IhLayer) {
  const parts = [
    l.bytes
      ? t("note.path", { path: l.path, size: size(t, l.bytes) })
      : t("note.path.missing", { path: l.path }),
  ];
  if (l.kind === "canvas") parts.push(t("note.canvas"));
  if (objectCount(l)) {
    const texts = t("note.texts", { count: l.texts.length });
    const shapes = t("note.shapes", { count: l.shapes.length });
    const objects = !l.shapes.length
      ? texts
      : !l.texts.length
        ? shapes
        : t("note.both", { texts, shapes });
    parts.push(t("note.objects", { objects }));
  }
  if (l.mask) parts.push(t("note.mask", { percent: pct(t, l.mask.hidden) }));
  if (l.overlay)
    parts.push(
      t("note.overlay", {
        color: l.overlay.color,
        percent: pct(t, l.overlay.opacity),
      }),
    );
  if (!l.visible) parts.push(t("note.hidden"));
  return parts.join(" ");
}

/** One layer on its own canvas, for the pulled-apart view. */
function LayerCanvas({ doc, layer }: { doc: IhDoc; layer: IhLayer }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (ref.current) drawLayer(ref.current, doc, layer);
  }, [doc, layer]);
  return <canvas ref={ref} className="ihv-layercanvas" />;
}

export default function IhorseViewer({
  autoSample = true,
}: {
  autoSample?: boolean;
}) {
  const t = words(ihorse);
  const [doc, setDoc] = useState<IhDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  /** A project is being fetched or unzipped: the stage shows the loading bar.
   *  True from the start when the sample opens on mount. */
  const [opening, setOpening] = useState(autoSample);
  const stickRef = useRef<HTMLDivElement | null>(null);
  /** The sample's loader plays for 3 s once the viewer is on screen. */
  const intro = useSampleIntro(stickRef, autoSample);
  /** A file the visitor opened; the sample never replaces it. */
  const userFile = useRef(false);
  const [drag, setDrag] = useState(false);
  const [view, setView] = useState<View>("layers");
  const [maskLayer, setMaskLayer] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [pick, setPick] = useState<IhPick | null>(null);
  const [target, setTarget] = useState<Target>("ora");
  const [saved, setSaved] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef<IhDoc | null>(null);
  const busyRef = useRef(false);
  /** Bumped per load so a slow file can't land after a faster one. */
  const loadId = useRef(0);

  const load = useCallback(async (blob: Blob, name: string) => {
    const id = ++loadId.current;
    const t = words(ihorse);
    setBusy(t("busy.reading"));
    setOpening(true);
    setError(null);
    setDrag(false);
    try {
      const next = await parseIhorse(
        await blob.arrayBuffer(),
        name,
        blob.size,
        (n) => t("layer.unnamed", { n }),
      );
      if (id !== loadId.current) {
        releaseIhorse(next);
        return;
      }
      releaseIhorse(docRef.current);
      docRef.current = next;
      setDoc(next);
      setView("layers");
      setMaskLayer(null);
      setSaved(null);
      // Start on the first editable object you can see, so the panel shows
      // one. Not one on a hidden layer: its outline would circle nothing.
      const first = next.layers.find((l) => l.visible && objectCount(l) > 0);
      setPick(
        first
          ? {
              layer: first.id,
              type: first.texts.length ? "text" : "shape",
              index: 0,
            }
          : null,
      );
      setSelected(
        (first ?? next.layers.find((l) => l.active) ?? next.layers[0]).id,
      );
    } catch (e) {
      if (id !== loadId.current) return;
      setError(failure(e, "error.open"));
    } finally {
      if (id === loadId.current) {
        setBusy(null);
        setOpening(false);
      }
    }
  }, []);

  const openSample = useCallback(async () => {
    // A file dropped while the sample downloads wins; so does unmounting.
    const id = loadId.current;
    setError(null);
    setBusy(words(ihorse)("busy.sample"));
    setOpening(true);
    try {
      const res = await fetch(IHORSE_SAMPLE_URL);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      if (id === loadId.current) await load(blob, IHORSE_SAMPLE_NAME);
    } catch {
      if (id !== loadId.current) return;
      setBusy(null);
      setOpening(false);
      setError(words(ihorse)("error.sample"));
    }
  }, [load]);

  useEffect(() => {
    // After the page has loaded, never with it; a file opened first wins.
    const cancel = autoSample
      ? afterPageLoad(() => {
          if (!userFile.current) void openSample();
        })
      : () => {};
    return () => {
      cancel();
      loadId.current++;
      releaseIhorse(docRef.current);
      docRef.current = null;
    };
  }, [autoSample, openSample]);

  const maskOf = doc?.layers.find((l) => l.id === maskLayer && l.mask);
  const shown: View =
    view === "mask" && !maskOf
      ? "layers"
      : view === "merged" && !doc?.merged
        ? "layers"
        : view;

  useEffect(() => {
    if (canvasRef.current && doc && shown !== "apart")
      drawIhorse(canvasRef.current, doc, {
        view: shown,
        maskLayer,
        pick: shown === "layers" ? pick : null,
      });
  }, [doc, shown, maskLayer, pick]);

  /** Change the layer list. Bitmaps are shared with the old document, so
   *  nothing is released here — only on load and unmount. */
  const patch = (fn: (ls: IhLayer[]) => IhLayer[]) => {
    setSaved(null);
    setDoc((d) => {
      if (!d) return d;
      const layers = fn(d.layers.slice());
      const next = { ...d, layers, privacy: privacyNotes(layers) };
      docRef.current = next;
      return next;
    });
  };
  const setLayer = (id: number, change: Partial<IhLayer>) =>
    patch((ls) => ls.map((l) => (l.id === id ? { ...l, ...change } : l)));
  const move = (i: number, by: number) =>
    patch((ls) => {
      const j = i + by;
      if (j >= 0 && j < ls.length) [ls[i], ls[j]] = [ls[j], ls[i]];
      return ls;
    });
  const showMask = (id: number) => {
    setMaskLayer(id);
    setSelected(id);
    setView("mask");
  };
  const inspectMask = (id: number) => {
    if (shown === "mask" && maskLayer === id) setView("layers");
    else showMask(id);
  };
  const chooseView = (v: View) => {
    if (v !== "mask") {
      setView(v);
      return;
    }
    const m =
      doc?.layers.find((l) => l.id === selected && l.mask) ??
      maskOf ??
      doc?.layers.find((l) => l.mask);
    if (m) showMask(m.id);
  };
  /** Pick an object to outline and describe; pick it again to let go. */
  const choose = (p: IhPick) => {
    setPick((cur) =>
      cur &&
      cur.layer === p.layer &&
      cur.type === p.type &&
      cur.index === p.index
        ? null
        : p,
    );
    if (shown !== "apart") setView("layers");
  };

  const pngView: IhView = shown === "apart" ? "layers" : shown;

  const save = async () => {
    const d = docRef.current;
    if (!d || busyRef.current) return;
    busyRef.current = true;
    setBusy(t("busy.writing", { format: formatName(target) }));
    setSaved(null);
    try {
      await tick();
      let blob: Blob;
      let name: string;
      if (target === "png") {
        // The view as it stands, without the outline around the picked object.
        const c = document.createElement("canvas");
        drawIhorse(c, d, { view: pngView, maskLayer, pick: null });
        const b = await new Promise<Blob | null>((r) =>
          c.toBlob(r, "image/png"),
        );
        if (!b) throw new IhorseError("error.encode");
        blob = b;
        name = `${safeName(d.name)}${pngView === "mask" ? "-mask" : pngView === "merged" ? "" : "-view"}.png`;
      } else {
        const ora = await toOraDoc(d);
        try {
          blob = target === "ora" ? await makeOra(ora) : await makePsd(ora);
        } finally {
          releaseOra(ora);
        }
        name = `${safeName(d.name)}.${target}`;
      }
      download(blob, name);
      setSaved(
        t("saved", { name, size: size(t, blob.size) }),
      );
    } catch (e) {
      setError(failure(e, "error.export"));
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) {
      userFile.current = true;
      intro.skip();
      void load(f, f.name);
    } else setDrag(false);
  };

  const n = doc ? doc.layers.length : 0;
  const visibleCount = doc ? doc.layers.filter((l) => l.visible).length : 0;
  const objects = doc ? doc.layers.reduce((s, l) => s + objectCount(l), 0) : 0;
  const selIndex = doc ? doc.layers.findIndex((l) => l.id === selected) : -1;
  const sel = doc && selIndex >= 0 ? doc.layers[selIndex] : undefined;
  const picked =
    doc && pick ? doc.layers.find((l) => l.id === pick.layer) : undefined;
  const pickedText =
    picked && pick?.type === "text" ? picked.texts[pick.index] : undefined;
  const pickedShape =
    picked && pick?.type === "shape" ? picked.shapes[pick.index] : undefined;
  // Spread the lifted layers over about 360px of depth, whatever their number.
  const step = Math.min(64, 360 / Math.max(1, n - 1));

  const viewNote = !doc
    ? null
    : shown === "merged"
      ? t("view.merged.note")
      : shown === "mask" && maskOf
        ? t("view.mask.note", {
            name: maskOf.name,
            percent: pct(t, maskOf.mask!.hidden),
          })
        : shown === "apart"
          ? t("view.apart.note", { count: n })
          : t("view.layers.note", { shown: visibleCount, count: n });

  const size2d = { w: doc?.w ?? 0, h: doc?.h ?? 0 };
  const saveNote = !doc
    ? t("save.none")
    : target !== "png"
      ? `${t(`save.${target}`, { count: n })} ${t("save.paint")}`
      : pngView === "merged"
        ? t("save.png.merged", size2d)
        : pngView === "mask" && maskOf
          ? t("save.png.mask", { name: maskOf.name, ...size2d })
          : t("save.png.layers", size2d);

  return (
    <div
      className={`ihv${drag ? " is-drag" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!drag) setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setDrag(false);
      }}
      onDrop={onDrop}
    >
      <p className="ih-tab">
        {doc
          ? t("tab.open", { name: doc.fileName })
          : t("tab.empty")}
      </p>

      <div className="ihv-bar">
        <div className="ihv-pair">
          <span className="ihv-label">{t("open")}</span>
          <div className="ihv-group">
            <label className="ihv-seg ihv-file">
              {t("open.choose")}
              <input
                type="file"
                accept=".ihorse"
                className="ihv-input"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    userFile.current = true;
                    intro.skip();
                    void load(f, f.name);
                  }
                  e.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              className="ihv-seg"
              onClick={() => void openSample()}
            >
              {t("open.sample")}
            </button>
            <a
              className="ihv-seg"
              href={IHORSE_SAMPLE_URL}
              download={IHORSE_SAMPLE_NAME}
            >
              {t("open.download")}
            </a>
          </div>
        </div>
        <span className="ihv-hint" aria-live="polite">
          {busy ??
            (drag
              ? t("hint.release")
              : t("hint.drop"))}
        </span>
        <div className="ihv-pair">
          <span className="ihv-label">{t("view")}</span>
          <div role="group" aria-label={t("view")} className="ihv-group">
            {VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                className={`ihv-seg${doc && shown === v ? " is-on" : ""}`}
                aria-pressed={!!doc && shown === v}
                disabled={
                  !doc ||
                  (v === "merged" && !doc.merged) ||
                  (v === "mask" && !doc.layers.some((l) => l.mask))
                }
                onClick={() => chooseView(v)}
              >
                {t(`view.${v}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="ihv-error">
          {error}
        </p>
      )}

      <div className="ihv-body">
        <div className="ihv-stagewrap">
          <div className="ihv-stick" ref={stickRef}>
            {(opening || intro.playing) && (
              <ViewerLoading key={intro.seenAt === null ? "unseen" : "seen"} word={t("loading")} detail={busy} fillFrom={intro.playing ? intro.seenAt : null} />
            )}
            {!doc ? (
              <div className="ihv-drop">
                <p className="ihv-drop__title">
                  {busy ??
                    (drag
                      ? t("drop.release")
                      : t("drop.title"))}
                </p>
                <p className="ihv-drop__sub">
                  {t("drop.sub")}
                </p>
              </div>
            ) : shown === "apart" ? (
              <div
                className="ihv-stage ihv-apart"
                style={{ aspectRatio: `${doc.w} / ${doc.h}` }}
                role="img"
                aria-label={t("stage.apart", { name: doc.name, count: n, shown: visibleCount })}
              >
                {doc.layers
                  .slice()
                  .reverse()
                  .map((l, k) => (
                    <div
                      key={l.id}
                      className={`ihv-layer${l.visible ? "" : " is-off"}${l.id === selected ? " is-sel" : ""}`}
                      style={{
                        transform: `translateZ(${(k - (n - 1) / 2) * step}px)`,
                      }}
                    >
                      <LayerCanvas doc={doc} layer={l} />
                      {l.id === selected && (
                        <span className="ihv-ltag">{l.name}</span>
                      )}
                    </div>
                  ))}
              </div>
            ) : (
              <div className="ihv-stage">
                <canvas
                  ref={canvasRef}
                  className="ihv-canvas"
                  role="img"
                  aria-label={
                    shown === "merged"
                      ? t("stage.merged", { name: doc.fileName })
                      : shown === "mask" && maskOf
                        ? t("stage.mask", { name: maskOf.name })
                        : t("stage.layers", { name: doc.name, count: n, shown: visibleCount })
                  }
                />
              </div>
            )}
            {doc && (
              <>
                <p className="ihv-meta">
                  {doc.w} × {doc.h} · {t("layers", { count: n })} ·{" "}
                  {t("objects", { count: objects })}
                </p>
                <p className="ihv-note" data-testid="ih-note">
                  {viewNote}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="ihv-side">
          <p className="ihv-sidehead">
            <span>{t("list.head")}</span>
            <span>
              {doc
                ? t("list.showing", { shown: visibleCount, count: n })
                : t("list.none")}
            </span>
          </p>
          {doc && (
            <ul className="ihv-list" aria-label={t("list.label")}>
              {doc.layers.map((l) => (
                <li
                  key={l.id}
                  className={`ihv-lrow${l.id === selected ? " is-sel" : ""}${l.visible ? "" : " is-dim"}`}
                >
                  <button
                    type="button"
                    className="ihv-eye"
                    aria-pressed={l.visible}
                    aria-label={t(l.visible ? "layer.hide" : "layer.show", { name: l.name })}
                    onClick={() => {
                      if (shown === "merged") setView("layers");
                      setLayer(l.id, { visible: !l.visible });
                    }}
                  >
                    {l.visible ? t("layer.on") : t("layer.off")}
                  </button>
                  <button
                    type="button"
                    className="ihv-pick"
                    aria-pressed={l.id === selected}
                    onClick={() => setSelected(l.id)}
                  >
                    <strong className="ihv-name">{l.name}</strong>
                    <span>{layerMeta(t, l)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {sel && (
            <div
              className="ihv-detail"
              aria-label={t("layer.label", { name: sel.name })}
              role="group"
            >
              <p className="ihv-kicker">{sel.name}</p>
              <p className="ihv-text">{layerNote(t, sel)}</p>
              <div className="ihv-row">
                <label className="ihv-opacity">
                  <span className="ihv-label">{t("opacity")}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(sel.opacity * 100)}
                    aria-label={t("opacity.label", { name: sel.name })}
                    onChange={(e) => {
                      if (shown === "merged" || shown === "mask")
                        setView("layers");
                      setLayer(sel.id, {
                        opacity: Number(e.target.value) / 100,
                      });
                    }}
                  />
                  <output className="ihv-opacity-value">
                    {pct(t, sel.opacity)}
                  </output>
                </label>
                <span className="ihv-group">
                  <button
                    type="button"
                    className="ihv-seg"
                    disabled={selIndex === 0}
                    aria-label={t("move.up.label", { name: sel.name })}
                    onClick={() => move(selIndex, -1)}
                  >
                    <span aria-hidden="true">↑</span> {t("move.up")}
                  </button>
                  <button
                    type="button"
                    className="ihv-seg"
                    disabled={selIndex === n - 1}
                    aria-label={t("move.down.label", { name: sel.name })}
                    onClick={() => move(selIndex, 1)}
                  >
                    <span aria-hidden="true">↓</span> {t("move.down")}
                  </button>
                </span>
              </div>
              {sel.mask && (
                <button
                  type="button"
                  className={`ihv-chip${shown === "mask" && maskLayer === sel.id ? " is-on" : ""}`}
                  aria-pressed={shown === "mask" && maskLayer === sel.id}
                  onClick={() => inspectMask(sel.id)}
                >
                  <span
                    aria-hidden="true"
                    className="ihv-chip__thumb"
                    style={
                      { "--thumb": `url("${sel.mask.url}")` } as CSSProperties
                    }
                  />
                  {t("mask.inspect", { percent: pct(t, sel.mask.hidden) })}
                </button>
              )}
              {objectCount(sel) > 0 && (
                <ul
                  className="ihv-objects"
                  aria-label={t("objects.label", { name: sel.name })}
                >
                  {sel.texts.map((text, k) => {
                    const on =
                      pick?.layer === sel.id &&
                      pick.type === "text" &&
                      pick.index === k;
                    return (
                      <li key={`t${k}`}>
                        <button
                          type="button"
                          className={`ihv-chip${on ? " is-on" : ""}`}
                          aria-pressed={on}
                          onClick={() =>
                            choose({ layer: sel.id, type: "text", index: k })
                          }
                        >
                          <span aria-hidden="true" className="ihv-chip__mark">
                            T
                          </span>
                          {short(text.text || t("text.empty"))}
                        </button>
                      </li>
                    );
                  })}
                  {sel.shapes.map((s, k) => {
                    const on =
                      pick?.layer === sel.id &&
                      pick.type === "shape" &&
                      pick.index === k;
                    return (
                      <li key={`s${k}`}>
                        <button
                          type="button"
                          className={`ihv-chip${on ? " is-on" : ""}`}
                          aria-pressed={on}
                          onClick={() =>
                            choose({ layer: sel.id, type: "shape", index: k })
                          }
                        >
                          <span aria-hidden="true" className="ihv-chip__mark">
                            {s.kind === 5
                              ? pinLabel(s)
                              : s.kind === 4
                                ? "→"
                                : "◇"}
                          </span>
                          {shapeName(t, s)}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {picked && (pickedText || pickedShape) && (
            <div className="ihv-block" aria-live="polite">
              <p className="ihv-kicker">
                {t("object.head", { name: short(picked.name, 18) })}
              </p>
              <dl className="ihv-facts" data-testid="ih-object">
                {pickedText ? (
                  <>
                    <dt>{t("object.kind")}</dt>
                    <dd>{t("object.text")}</dd>
                    <dt>{t("object.words")}</dt>
                    <dd className="ihv-words">{pickedText.text || "—"}</dd>
                    <dt>{t("object.type")}</dt>
                    <dd>
                      {[
                        `${Math.round(pickedText.size)} px`,
                        pickedText.bold && t("object.bold"),
                        pickedText.box && t("object.box"),
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </dd>
                    <dt>{t("object.color")}</dt>
                    <dd>
                      <span
                        aria-hidden="true"
                        className="ihv-swatch"
                        style={{ background: pickedText.color }}
                      />
                      {pickedText.color}
                    </dd>
                    <dt>{t("object.at")}</dt>
                    <dd>
                      {Math.round(pickedText.x)}, {Math.round(pickedText.y)}
                      {pickedText.rotation
                        ? ` · ${t("object.turned", { degrees: Math.round(pickedText.rotation) })}`
                        : ""}
                    </dd>
                  </>
                ) : pickedShape ? (
                  <>
                    <dt>{t("object.kind")}</dt>
                    <dd>{shapeName(t, pickedShape)}</dd>
                    <dt>{t("object.color")}</dt>
                    <dd>
                      <span
                        aria-hidden="true"
                        className="ihv-swatch"
                        style={{ background: pickedShape.color }}
                      />
                      {pickedShape.color}
                    </dd>
                    {pickedShape.kind !== 5 && (
                      <>
                        <dt>{t("object.stroke")}</dt>
                        <dd>{Math.round(pickedShape.width)} px</dd>
                      </>
                    )}
                    <dt>{t("object.from")}</dt>
                    <dd>
                      {Math.round(pickedShape.x0)}, {Math.round(pickedShape.y0)}
                    </dd>
                    <dt>{t("object.to")}</dt>
                    <dd>
                      {Math.round(pickedShape.x1)}, {Math.round(pickedShape.y1)}
                    </dd>
                  </>
                ) : null}
              </dl>
              <p className="ihv-text">
                {pickedText ? t("object.text.note") : t("object.shape.note")}
              </p>
            </div>
          )}

          {doc && doc.privacy.length > 0 && (
            <div className="ihv-block">
              <p className="ihv-kicker">{t("privacy")}</p>
              {doc.privacy.map((w) => (
                <p key={w.id} className="ihv-warn">
                  {t(w.id, { count: w.count })}
                </p>
              ))}
            </div>
          )}

          {doc && (
            <div className="ihv-block">
              <p className="ihv-kicker">{t("checks")}</p>
              <ul className="ihv-checks">
                {doc.checks.map((c) => (
                  <li key={c.id} className={c.ok ? "is-ok" : ""}>
                    <span aria-hidden="true">{c.ok ? "✓" : "–"}</span>
                    <span>{(t as Say)(c.id, c.vars)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="ihv-convert">
        <span className="ihv-label">{t("convert")}</span>
        <div role="group" aria-label={t("convert")} className="ihv-group">
          {TARGETS.map((id) => (
            <button
              key={id}
              type="button"
              className={`ihv-seg${target === id ? " is-on" : ""}`}
              aria-pressed={target === id}
              onClick={() => {
                setTarget(id);
                setSaved(null);
              }}
            >
              {formatName(id)}
            </button>
          ))}
        </div>
        <p role="status" className="ihv-savenote">
          {saveNote}
        </p>
        <button
          type="button"
          className="cta cta--ink"
          disabled={!doc || !!busy}
          onClick={() => void save()}
        >
          {t("save.as", { format: formatName(target) })}
        </button>
      </div>
      {saved && (
        <p role="status" className="ihv-saved">
          {saved}
        </p>
      )}
    </div>
  );
}
