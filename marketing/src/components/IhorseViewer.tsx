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
  kb,
  makeOra,
  makePsd,
  releaseOra,
  safeName,
  tick,
} from "../lib/ora";
import {
  drawIhorse,
  drawLayer,
  parseIhorse,
  pinLabel,
  privacyNotes,
  releaseIhorse,
  shapeName,
  toOraDoc,
  type IhDoc,
  type IhLayer,
  type IhPick,
  type IhView,
} from "../lib/ihorse";
import { afterPageLoad } from "../lib/afterLoad";
import { useSampleIntro } from "../lib/useSampleIntro";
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

const VIEWS: { id: View; label: string }[] = [
  { id: "layers", label: "Layers" },
  { id: "apart", label: "Pulled apart" },
  { id: "merged", label: "As saved" },
  { id: "mask", label: "Mask" },
];
const TARGETS: { id: Target; label: string }[] = [
  { id: "ora", label: ".ora" },
  { id: "psd", label: ".psd" },
  { id: "png", label: "PNG" },
];

const short = (s: string, n = 34) =>
  s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
const objectCount = (l: IhLayer) => l.texts.length + l.shapes.length;
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** The short line under a layer's name in the list. */
function layerMeta(l: IhLayer) {
  const objects = objectCount(l);
  return [
    pct(l.opacity),
    l.kind === "canvas" ? "canvas" : null,
    l.mask ? "masked" : null,
    l.overlay ? "overlay" : null,
    objects ? plural(objects, "object") : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** What the selected layer is, in sentences. */
function layerNote(l: IhLayer) {
  const parts = [
    l.bytes
      ? `${l.path} in the ZIP, ${kb(l.bytes)}.`
      : `${l.path} is missing from the ZIP.`,
  ];
  if (l.kind === "canvas")
    parts.push("The canvas: the paper the picture sits on.");
  if (l.texts.length || l.shapes.length)
    parts.push(
      `${[l.texts.length ? plural(l.texts.length, "text") : "", l.shapes.length ? plural(l.shapes.length, "shape") : ""].filter(Boolean).join(" and ")} on it, still objects, not paint.`,
    );
  if (l.mask)
    parts.push(
      `Its mask hides ${pct(l.mask.hidden)} of it; those pixels are still in the file.`,
    );
  if (l.overlay)
    parts.push(
      `A ${l.overlay.color} color overlay at ${pct(l.overlay.opacity)}.`,
    );
  if (!l.visible) parts.push("Hidden, and saved in full.");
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
    setBusy("Reading…");
    setOpening(true);
    setError(null);
    setDrag(false);
    try {
      const next = await parseIhorse(await blob.arrayBuffer(), name, blob.size);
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
      setError(
        e instanceof Error && e.message
          ? e.message
          : "Couldn't open that file.",
      );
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
    setBusy("Fetching the sample…");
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
      setError(
        "Couldn't load the sample project. Check your connection, or drop your own .ihorse here.",
      );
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
    setBusy(`Writing ${target === "png" ? "PNG" : `.${target}`}…`);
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
        if (!b) throw new Error("The browser couldn't encode the PNG.");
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
        `Wrote ${name}, ${kb(blob.size)}, in this tab. Nothing was uploaded.`,
      );
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Export failed.");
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
      ? "mergedimage.png: the picture the editor saved inside the file, exactly as it drew it."
      : shown === "mask" && maskOf
        ? `The mask of “${maskOf.name}”: white shows the layer, black hides it. The pixels under the black are still in the file — ${pct(maskOf.mask!.hidden)} of this layer is hidden, not deleted.`
        : shown === "apart"
          ? `The same ${plural(n, "layer")}, lifted apart. Hidden ones are faint.`
          : `Drawn here from the layers — ${visibleCount} of ${n} visible. Text, arrows and pins are drawn by this page, close to how the editor draws them; As saved shows the editor's own.`;

  const saveNote = !doc
    ? "Open a project to convert it."
    : target === "png"
      ? pngView === "merged"
        ? `The picture saved inside the file, ${doc.w} × ${doc.h}.`
        : pngView === "mask" && maskOf
          ? `The mask of “${maskOf.name}”, black and white, ${doc.w} × ${doc.h}.`
          : `One flat picture, ${doc.w} × ${doc.h}, of the layers as you have them now. Hidden layers are left out.`
      : `${target === "ora" ? `${plural(n, "layer")}, one PNG each, with their names, order, opacity and visibility in stack.xml.` : `${plural(n, "PSD layer")} with their names, order, opacity and hidden state.`} Text, arrows and pins become paint; masks and overlays are applied.`;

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
          ? `${doc.fileName} · not uploaded`
          : "A .ihorse project · not loaded yet"}
      </p>

      <div className="ihv-bar">
        <div className="ihv-pair">
          <span className="ihv-label">Open</span>
          <div className="ihv-group">
            <label className="ihv-seg ihv-file">
              Choose a .ihorse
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
              The sample
            </button>
            <a
              className="ihv-seg"
              href={IHORSE_SAMPLE_URL}
              download={IHORSE_SAMPLE_NAME}
            >
              Download the sample
            </a>
          </div>
        </div>
        <span className="ihv-hint" aria-live="polite">
          {busy ??
            (drag
              ? "Let go to open it."
              : "Drop a .ihorse anywhere on this panel. It isn't uploaded.")}
        </span>
        <div className="ihv-pair">
          <span className="ihv-label">View</span>
          <div role="group" aria-label="View" className="ihv-group">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`ihv-seg${doc && shown === v.id ? " is-on" : ""}`}
                aria-pressed={!!doc && shown === v.id}
                disabled={
                  !doc ||
                  (v.id === "merged" && !doc.merged) ||
                  (v.id === "mask" && !doc.layers.some((l) => l.mask))
                }
                onClick={() => chooseView(v.id)}
              >
                {v.label}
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
              <ViewerLoading key={intro.seenAt === null ? "unseen" : "seen"} detail={busy} fillFrom={intro.playing ? intro.seenAt : null} />
            )}
            {!doc ? (
              <div className="ihv-drop">
                <p className="ihv-drop__title">
                  {busy ??
                    (drag
                      ? "Let go to open it"
                      : "Drop a .ihorse project here")}
                </p>
                <p className="ihv-drop__sub">
                  The project is unzipped here, in this tab. Save one from the
                  editor with Settings › Import / Export › Save project.
                </p>
              </div>
            ) : shown === "apart" ? (
              <div
                className="ihv-stage ihv-apart"
                style={{ aspectRatio: `${doc.w} / ${doc.h}` }}
                role="img"
                aria-label={`${doc.name}: its ${plural(n, "layer")} lifted apart, ${visibleCount} shown`}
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
                      ? `The picture saved inside ${doc.fileName}`
                      : shown === "mask" && maskOf
                        ? `The mask of ${maskOf.name}: white shows the layer, black hides it`
                        : `${doc.name}, ${visibleCount} of ${n} layers shown`
                  }
                />
              </div>
            )}
            {doc && (
              <>
                <p className="ihv-meta">
                  {doc.w} × {doc.h} · {plural(n, "layer")} ·{" "}
                  {plural(objects, "object")}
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
            <span>Layers · top first</span>
            <span>{doc ? `${visibleCount} of ${n} showing` : "none yet"}</span>
          </p>
          {doc && (
            <ul className="ihv-list" aria-label="Layers, top first">
              {doc.layers.map((l) => (
                <li
                  key={l.id}
                  className={`ihv-lrow${l.id === selected ? " is-sel" : ""}${l.visible ? "" : " is-dim"}`}
                >
                  <button
                    type="button"
                    className="ihv-eye"
                    aria-pressed={l.visible}
                    aria-label={`${l.visible ? "Hide" : "Show"} ${l.name}`}
                    onClick={() => {
                      if (shown === "merged") setView("layers");
                      setLayer(l.id, { visible: !l.visible });
                    }}
                  >
                    {l.visible ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    className="ihv-pick"
                    aria-pressed={l.id === selected}
                    onClick={() => setSelected(l.id)}
                  >
                    <strong className="ihv-name">{l.name}</strong>
                    <span>{layerMeta(l)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {sel && (
            <div
              className="ihv-detail"
              aria-label={`Layer: ${sel.name}`}
              role="group"
            >
              <p className="ihv-kicker">{sel.name}</p>
              <p className="ihv-text">{layerNote(sel)}</p>
              <div className="ihv-row">
                <label className="ihv-opacity">
                  <span className="ihv-label">Opacity</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(sel.opacity * 100)}
                    aria-label={`Opacity of ${sel.name}`}
                    onChange={(e) => {
                      if (shown === "merged" || shown === "mask")
                        setView("layers");
                      setLayer(sel.id, {
                        opacity: Number(e.target.value) / 100,
                      });
                    }}
                  />
                  <output className="ihv-opacity-value">
                    {pct(sel.opacity)}
                  </output>
                </label>
                <span className="ihv-group">
                  <button
                    type="button"
                    className="ihv-seg"
                    disabled={selIndex === 0}
                    aria-label={`Move ${sel.name} up`}
                    onClick={() => move(selIndex, -1)}
                  >
                    <span aria-hidden="true">↑</span> Up
                  </button>
                  <button
                    type="button"
                    className="ihv-seg"
                    disabled={selIndex === n - 1}
                    aria-label={`Move ${sel.name} down`}
                    onClick={() => move(selIndex, 1)}
                  >
                    <span aria-hidden="true">↓</span> Down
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
                  Inspect mask · hides {pct(sel.mask.hidden)}
                </button>
              )}
              {objectCount(sel) > 0 && (
                <ul
                  className="ihv-objects"
                  aria-label={`Editable objects on ${sel.name}`}
                >
                  {sel.texts.map((t, k) => {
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
                          {short(t.text || "Empty text")}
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
                          {shapeName(s)}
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
                Editable object · on {short(picked.name, 18)}
              </p>
              <dl className="ihv-facts" data-testid="ih-object">
                {pickedText ? (
                  <>
                    <dt>Kind</dt>
                    <dd>Text</dd>
                    <dt>Words</dt>
                    <dd className="ihv-words">{pickedText.text || "—"}</dd>
                    <dt>Type</dt>
                    <dd>
                      {Math.round(pickedText.size)} px
                      {pickedText.bold ? ", bold" : ""}
                      {pickedText.box ? ", in a box" : ""}
                    </dd>
                    <dt>Color</dt>
                    <dd>
                      <span
                        aria-hidden="true"
                        className="ihv-swatch"
                        style={{ background: pickedText.color }}
                      />
                      {pickedText.color}
                    </dd>
                    <dt>At</dt>
                    <dd>
                      {Math.round(pickedText.x)}, {Math.round(pickedText.y)}
                      {pickedText.rotation
                        ? ` · turned ${Math.round(pickedText.rotation)}°`
                        : ""}
                    </dd>
                  </>
                ) : pickedShape ? (
                  <>
                    <dt>Kind</dt>
                    <dd>{shapeName(pickedShape)}</dd>
                    <dt>Color</dt>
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
                        <dt>Stroke</dt>
                        <dd>{Math.round(pickedShape.width)} px</dd>
                      </>
                    )}
                    <dt>From</dt>
                    <dd>
                      {Math.round(pickedShape.x0)}, {Math.round(pickedShape.y0)}
                    </dd>
                    <dt>To</dt>
                    <dd>
                      {Math.round(pickedShape.x1)}, {Math.round(pickedShape.y1)}
                    </dd>
                  </>
                ) : null}
              </dl>
              <p className="ihv-text">
                Open the project in Image Horse and this is still{" "}
                {pickedText ? "text you can retype" : "a shape you can move"},
                not paint.
              </p>
            </div>
          )}

          {doc && doc.privacy.length > 0 && (
            <div className="ihv-block">
              <p className="ihv-kicker">In the file, not in the picture</p>
              {doc.privacy.map((w) => (
                <p key={w} className="ihv-warn">
                  {w}
                </p>
              ))}
            </div>
          )}

          {doc && (
            <div className="ihv-block">
              <p className="ihv-kicker">Archive</p>
              <ul className="ihv-checks">
                {doc.checks.map((c) => (
                  <li key={c.label} className={c.ok ? "is-ok" : ""}>
                    <span aria-hidden="true">{c.ok ? "✓" : "–"}</span>
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="ihv-convert">
        <span className="ihv-label">Convert to</span>
        <div role="group" aria-label="Convert to" className="ihv-group">
          {TARGETS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`ihv-seg${target === t.id ? " is-on" : ""}`}
              aria-pressed={target === t.id}
              onClick={() => {
                setTarget(t.id);
                setSaved(null);
              }}
            >
              {t.label}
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
          Save as {target === "png" ? "PNG" : `.${target}`}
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
