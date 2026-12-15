import { useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { download, kb, safeName, tick } from "../lib/ora";
import {
  drawIhorse,
  parseIhorse,
  pinLabel,
  privacyNotes,
  releaseIhorse,
  shapeName,
  type IhDoc,
  type IhLayer,
  type IhPick,
  type IhView,
} from "../lib/ihorse";

/* The project viewer on /ihorse.
 *
 * Opens a .ihorse in the tab and shows what makes it a project rather than a
 * picture: every layer with its thumbnail, opacity and mask, and the text,
 * arrows and pins that stay editable in the editor. Layers can be hidden,
 * reordered and faded; a mask can be looked at on its own; an object can be
 * picked out on the picture. Nothing is uploaded.
 *
 * The sample is a real project the editor saved (`pnpm sample:ihorse` in the
 * repo writes it here and into the editor). It is fetched on mount, so the
 * prerender writes the empty drop state and the sample replaces it once the
 * page hydrates.
 */

export const IHORSE_SAMPLE_URL = "/samples/sample-project.ihorse";

const EYE_ON = "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z";
const EYE_OFF = "M3 3l18 18";

const short = (s: string, n = 34) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const objectCount = (l: IhLayer) => l.texts.length + l.shapes.length;

export default function IhorseViewer({ autoSample = true }: { autoSample?: boolean }) {
  const [doc, setDoc] = useState<IhDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [view, setView] = useState<IhView>("layers");
  const [maskLayer, setMaskLayer] = useState<number | null>(null);
  const [pick, setPick] = useState<IhPick | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef<IhDoc | null>(null);
  const busyRef = useRef(false);
  /** Bumped per load so a slow file can't land after a faster one. */
  const loadId = useRef(0);

  const load = useCallback(async (blob: Blob, name: string) => {
    const id = ++loadId.current;
    setBusy("Reading…");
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
      // Start on the first editable object you can see, so the panel shows
      // one. Not one on a hidden layer: its outline would circle nothing.
      const first = next.layers.find((l) => l.visible && objectCount(l) > 0);
      setPick(first ? { layer: first.id, type: first.texts.length ? "text" : "shape", index: 0 } : null);
    } catch (e) {
      if (id !== loadId.current) return;
      setError(e instanceof Error && e.message ? e.message : "Couldn't open that file.");
    } finally {
      if (id === loadId.current) setBusy(null);
    }
  }, []);

  const openSample = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(IHORSE_SAMPLE_URL);
      if (!res.ok) throw new Error(String(res.status));
      await load(await res.blob(), "sample-project.ihorse");
    } catch {
      setError("Couldn't load the sample project. Check your connection, or drop your own .ihorse here.");
    }
  }, [load]);

  useEffect(() => {
    if (autoSample) void openSample();
    return () => {
      loadId.current++;
      releaseIhorse(docRef.current);
      docRef.current = null;
    };
  }, [autoSample, openSample]);

  useEffect(() => {
    if (canvasRef.current && doc) drawIhorse(canvasRef.current, doc, { view, maskLayer, pick: view === "layers" ? pick : null });
  }, [doc, view, maskLayer, pick]);

  /** Change the layer list. Bitmaps are shared with the old document, so
   *  nothing is released here — only on load and unmount. */
  const patch = (fn: (ls: IhLayer[]) => IhLayer[]) => {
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
  const inspectMask = (id: number) => {
    const on = view === "mask" && maskLayer === id;
    setMaskLayer(on ? null : id);
    setView(on ? "layers" : "mask");
  };
  /** Pick an object to outline and describe; pick it again to let go. */
  const choose = (p: IhPick) => {
    setPick((cur) => (cur && cur.layer === p.layer && cur.type === p.type && cur.index === p.index ? null : p));
    setView("layers");
  };

  const savePng = async () => {
    const d = docRef.current;
    const c = canvasRef.current;
    if (!d || !c || busyRef.current) return;
    busyRef.current = true;
    setBusy("Writing PNG…");
    try {
      await tick();
      // The picture as it stands, without the outline around the picked object.
      drawIhorse(c, d, { view, maskLayer, pick: null });
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) throw new Error("The browser couldn't encode the PNG.");
      const suffix = view === "merged" ? "" : view === "mask" ? "-mask" : "-view";
      download(blob, `${safeName(d.name)}${suffix}.png`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Export failed.");
    } finally {
      drawIhorse(c, d, { view, maskLayer, pick: view === "layers" ? pick : null });
      busyRef.current = false;
      setBusy(null);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) void load(f, f.name);
    else setDrag(false);
  };

  const n = doc ? doc.layers.length : 0;
  const visibleCount = doc ? doc.layers.filter((l) => l.visible).length : 0;
  const objects = doc ? doc.layers.reduce((s, l) => s + objectCount(l), 0) : 0;
  const maskOf = doc?.layers.find((l) => l.id === maskLayer && l.mask);
  const shown: IhView = view === "mask" && !maskOf ? "layers" : view === "merged" && !doc?.merged ? "layers" : view;
  const picked = doc && pick ? doc.layers.find((l) => l.id === pick.layer) : undefined;
  const pickedText = picked && pick?.type === "text" ? picked.texts[pick.index] : undefined;
  const pickedShape = picked && pick?.type === "shape" ? picked.shapes[pick.index] : undefined;
  const status = busy ?? (doc ? `${doc.fileName} · ${kb(doc.size)} · read in this tab` : "Drop a .ihorse anywhere on this panel. It isn't uploaded.");

  return (
    <div
      className={`ora ih${drag ? " is-drag" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!drag) setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false);
      }}
      onDrop={onDrop}
    >
      <div className="ora__bar">
        <div className="ora__status">
          <span className="ora__local">
            <span aria-hidden="true" className="ora__dot" />
            Runs on your machine
          </span>
          <span className="ora__file" aria-live="polite">
            {status}
          </span>
        </div>
        <div className="ora__actions">
          <label className="ora__btn ora__btn--fill">
            Choose a .ihorse
            <input
              type="file"
              accept=".ihorse"
              className="ora__input"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void load(f, f.name);
                e.target.value = "";
              }}
            />
          </label>
          <button type="button" className="ora__btn ora__btn--line" onClick={() => void openSample()}>
            Open the sample
          </button>
          <a className="ora__btn ora__btn--line" href={IHORSE_SAMPLE_URL} download="sample-project.ihorse">
            Download the sample
          </a>
        </div>
      </div>

      {error && (
        <p role="alert" className="ora__error">
          {error}
        </p>
      )}

      {!doc && (
        <div className="ora__drop">
          <div className="ora__drop-inner">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m12 2 10 5-10 5L2 7z" />
              <path d="m2 12 10 5 10-5" />
              <path d="m2 17 10 5 10-5" />
            </svg>
            <p className="ora__drop-title">{busy ?? (drag ? "Let go to open it" : "Drop a .ihorse project here")}</p>
            <p className="ora__drop-sub">
              The project is unzipped here, in this tab. Save one from the editor with Settings › Import / Export ›
              Save project.
            </p>
          </div>
        </div>
      )}

      {doc && (
        <div className="ora__body">
          <div className="ora__stage">
            <div className="ora__stage-head">
              <div role="group" aria-label="View" className="ora__seg">
                <button type="button" className={`ora__seg-btn${shown === "layers" ? " is-on" : ""}`} aria-pressed={shown === "layers"} onClick={() => setView("layers")}>
                  Layers
                </button>
                <button
                  type="button"
                  className={`ora__seg-btn${shown === "merged" ? " is-on" : ""}`}
                  aria-pressed={shown === "merged"}
                  disabled={!doc.merged}
                  onClick={() => setView("merged")}
                >
                  As saved
                </button>
                <button
                  type="button"
                  className={`ora__seg-btn${shown === "mask" ? " is-on" : ""}`}
                  aria-pressed={shown === "mask"}
                  disabled={!doc.layers.some((l) => l.mask)}
                  onClick={() => {
                    const m = maskOf ?? doc.layers.find((l) => l.mask);
                    if (m) {
                      setMaskLayer(m.id);
                      setView("mask");
                    }
                  }}
                >
                  Mask
                </button>
              </div>
              <span className="ora__meta">
                {doc.w} × {doc.h} · {n} {n === 1 ? "layer" : "layers"} · {objects} {objects === 1 ? "object" : "objects"}
              </span>
            </div>
            <div className="ora__canvas-wrap">
              <canvas
                ref={canvasRef}
                className="ora__canvas"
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
            <p className="ora__note" data-testid="ih-note">
              {shown === "merged"
                ? "The picture the editor saved inside the file, exactly as it drew it."
                : shown === "mask" && maskOf
                  ? `The mask of “${maskOf.name}”: white shows the layer, black hides it. The pixels under the black are still in the file — ${Math.round(maskOf.mask!.hidden * 100)}% of this layer is hidden, not deleted.`
                  : `Drawn here from the layers — ${visibleCount} of ${n} visible. Text, arrows and pins are drawn by this page, close to how the editor draws them; As saved shows the editor's own.`}
            </p>
            <div className="ora__export" role="group" aria-label="Export">
              <span className="ora__export-label" aria-hidden="true">
                Export
              </span>
              <button type="button" className="ora__xbtn" disabled={!!busy} onClick={() => void savePng()}>
                {shown === "mask" ? "This mask as PNG" : "This view as PNG"}
              </button>
            </div>
          </div>

          <aside className="ora__side">
            <div className="ora__block">
              <h2 className="ora__h">
                Layers<span>top first</span>
              </h2>
              <ul className="ora__layers">
                {doc.layers.map((l, i) => {
                  const meta = [
                    `${Math.round(l.opacity * 100)}%`,
                    l.kind === "canvas" ? "canvas" : null,
                    l.overlay ? `overlay ${l.overlay.color}` : null,
                    l.mask ? "masked" : null,
                    l.bytes ? kb(l.bytes) : "missing",
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <li key={l.id} className={`ih__layer${l.visible ? "" : " is-hidden"}`}>
                      <div className={`ora__layer${l.active ? " is-selected" : ""}${l.visible ? "" : " is-hidden"}`}>
                        <button
                          type="button"
                          className="ora__eye"
                          aria-pressed={l.visible}
                          aria-label={`${l.visible ? "Hide" : "Show"} ${l.name}`}
                          onClick={() => setLayer(l.id, { visible: !l.visible })}
                        >
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                            <path d={l.visible ? EYE_ON : EYE_OFF} />
                          </svg>
                        </button>
                        <span aria-hidden="true" className="ora__thumb" style={l.url ? ({ "--thumb": `url("${l.url}")` } as CSSProperties) : undefined} />
                        <span className="ora__layer-text">
                          <span className="ora__layer-name">{l.name}</span>
                          <span className="ora__layer-meta">{meta}</span>
                        </span>
                        <span className="ora__tools">
                          <button type="button" className="ora__tool" disabled={i === 0} aria-label={`Move ${l.name} up`} onClick={() => move(i, -1)}>
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M12 19V5" />
                              <path d="m6 11 6-6 6 6" />
                            </svg>
                          </button>
                          <button type="button" className="ora__tool" disabled={i === n - 1} aria-label={`Move ${l.name} down`} onClick={() => move(i, 1)}>
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M12 5v14" />
                              <path d="m18 13-6 6-6-6" />
                            </svg>
                          </button>
                        </span>
                      </div>
                      <div className="ih__more">
                        <label className="ih__opacity">
                          <span className="ih__opacity-label">Opacity</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round(l.opacity * 100)}
                            aria-label={`Opacity of ${l.name}`}
                            onChange={(e) => {
                              setView("layers");
                              setLayer(l.id, { opacity: Number(e.target.value) / 100 });
                            }}
                          />
                          <output className="ih__opacity-value">{Math.round(l.opacity * 100)}%</output>
                        </label>
                        {l.mask && (
                          <button
                            type="button"
                            className={`ih__chip${shown === "mask" && maskLayer === l.id ? " is-on" : ""}`}
                            aria-pressed={shown === "mask" && maskLayer === l.id}
                            onClick={() => inspectMask(l.id)}
                          >
                            <span aria-hidden="true" className="ih__chip-thumb" style={{ "--thumb": `url("${l.mask.url}")` } as CSSProperties} />
                            Inspect mask · hides {Math.round(l.mask.hidden * 100)}%
                          </button>
                        )}
                        {objectCount(l) > 0 && (
                          <ul className="ih__objects" aria-label={`Editable objects on ${l.name}`}>
                            {l.texts.map((t, k) => {
                              const on = pick?.layer === l.id && pick.type === "text" && pick.index === k;
                              return (
                                <li key={`t${k}`}>
                                  <button type="button" className={`ih__chip${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => choose({ layer: l.id, type: "text", index: k })}>
                                    <span aria-hidden="true" className="ih__chip-mark">T</span>
                                    {short(t.text || "Empty text")}
                                  </button>
                                </li>
                              );
                            })}
                            {l.shapes.map((s, k) => {
                              const on = pick?.layer === l.id && pick.type === "shape" && pick.index === k;
                              return (
                                <li key={`s${k}`}>
                                  <button type="button" className={`ih__chip${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => choose({ layer: l.id, type: "shape", index: k })}>
                                    <span aria-hidden="true" className="ih__chip-mark">{s.kind === 5 ? pinLabel(s) : s.kind === 4 ? "→" : "◇"}</span>
                                    {shapeName(s)}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {picked && (pickedText || pickedShape) && (
              <div className="ora__block" aria-live="polite">
                <h2 className="ora__h">
                  Editable object<span>on {short(picked.name, 18)}</span>
                </h2>
                <dl className="ih__facts" data-testid="ih-object">
                  {pickedText ? (
                    <>
                      <dt>Kind</dt>
                      <dd>Text</dd>
                      <dt>Words</dt>
                      <dd className="ih__words">{pickedText.text || "—"}</dd>
                      <dt>Type</dt>
                      <dd>
                        {Math.round(pickedText.size)} px{pickedText.bold ? ", bold" : ""}
                        {pickedText.box ? ", in a box" : ""}
                      </dd>
                      <dt>Color</dt>
                      <dd>
                        <span aria-hidden="true" className="ih__swatch" style={{ background: pickedText.color }} />
                        {pickedText.color}
                      </dd>
                      <dt>At</dt>
                      <dd>
                        {Math.round(pickedText.x)}, {Math.round(pickedText.y)}
                        {pickedText.rotation ? ` · turned ${Math.round(pickedText.rotation)}°` : ""}
                      </dd>
                    </>
                  ) : pickedShape ? (
                    <>
                      <dt>Kind</dt>
                      <dd>{shapeName(pickedShape)}</dd>
                      <dt>Color</dt>
                      <dd>
                        <span aria-hidden="true" className="ih__swatch" style={{ background: pickedShape.color }} />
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
                <p className="ih__aside">
                  Open the project in Image Horse and this is still {pickedText ? "text you can retype" : "a shape you can move"}, not paint.
                </p>
              </div>
            )}

            {doc.privacy.length > 0 && (
              <div className="ora__block">
                <h2 className="ora__h">In the file, not in the picture</h2>
                {doc.privacy.map((w) => (
                  <p key={w} className="ora__warn">
                    {w}
                  </p>
                ))}
              </div>
            )}

            <div className="ora__block">
              <h2 className="ora__h">Archive</h2>
              <ul className="ora__checks">
                {doc.checks.map((c) => (
                  <li key={c.label} className={c.ok ? "is-ok" : ""}>
                    <span aria-hidden="true">{c.ok ? "✓" : "–"}</span>
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
