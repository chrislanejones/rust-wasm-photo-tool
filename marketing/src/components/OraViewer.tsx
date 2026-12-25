import { useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent } from "react";
import {
  download,
  makeLayersZip,
  makeOra,
  makePng,
  makePsd,
  parseOra,
  releaseOra,
  safeName,
  tick,
  type OraDoc,
  type OraLayer,
} from "../lib/ora";
import { LayeredError, say, type Said } from "../lib/layered";
import { parsePsd } from "../lib/psd";
import { afterPageLoad } from "../lib/afterLoad";
import { useSampleIntro } from "../lib/useSampleIntro";
import { formats } from "../i18n/en-US/formats";
import { formatNumber, words } from "../i18n/words";
import ViewerLoading from "./ViewerLoading";

/* The layered-file viewer on /openraster, /what-is-ora, /ora-to-png,
 * /ora-to-psd and /psd-viewer: one component, five pages.
 *
 * Opens a .ora (lib/ora.ts) or a .psd (lib/psd.ts) in the tab and shows every
 * layer: stacked, pulled apart in 3D, or as the file saved its own flattened
 * copy. Layers can be hidden, reordered and renamed, and the result saved as
 * .ora, a layered .psd, a PNG or a zip of layer PNGs. "Opened as" reopens the
 * file in the other format, written and read back in the tab, so the page
 * shows what survives the trip. Nothing is uploaded.
 *
 * The sample is "Gifts at the Manger", the 15-layer nativity the home page
 * opens too, fetched on mount: the .psd on a page that opens it as a .psd, and
 * the .ora the editor exported from it everywhere else (`pnpm sample:ihorse
 * nativity` writes the .ora). The prerender writes the loader into the HTML;
 * the download starts once the page has finished loading (lib/afterLoad.ts),
 * so it never slows the page itself.
 *
 * The stage draws each layer as an <img> with CSS opacity and blend mode, so
 * the stack can be lifted apart. Every export composites on a canvas
 * (lib/ora.ts, `paint`), which also draws the rarer OpenRaster ops CSS has no
 * name for.
 */

type Kind = OraDoc["kind"];
type View = "layers" | "apart" | "saved";
export type SaveTarget = "ora" | "psd" | "png" | "zip";

const KINDS: Kind[] = ["ora", "psd"];
/** The sample in each format, as the site serves it. */
const SAMPLES: Record<Kind, { url: string; name: string }> = {
  ora: { url: "/samples/gifts-at-the-manger.ora", name: "Gifts-at-the-Manger.ora" },
  psd: { url: "/samples/gifts-at-the-manger.psd", name: "Gifts-at-the-Manger.psd" },
};
const VIEWS: View[] = ["layers", "apart", "saved"];
/** What each target is called; the zip's name is `viewer.target.zip`. */
const TARGETS: { id: SaveTarget; label?: string }[] = [
  { id: "ora", label: ".ora" },
  { id: "psd", label: ".psd" },
  { id: "png", label: "PNG" },
  { id: "zip" },
];

/** OpenRaster op → CSS mix-blend-mode, for the stage only. */
const BLEND: Record<string, CSSProperties["mixBlendMode"]> = {
  "svg:multiply": "multiply",
  "svg:screen": "screen",
  "svg:overlay": "overlay",
  "svg:darken": "darken",
  "svg:lighten": "lighten",
  "svg:color-dodge": "color-dodge",
  "svg:color-burn": "color-burn",
  "svg:hard-light": "hard-light",
  "svg:soft-light": "soft-light",
  "svg:difference": "difference",
  "svg:exclusion": "exclusion",
  "svg:hue": "hue",
  "svg:saturation": "saturation",
  "svg:color": "color",
  "svg:luminosity": "luminosity",
  "svg:plus": "plus-lighter",
};

const seg = (on: boolean) => (on ? "lf-seg lf-on" : "lf-seg");
const pct = (a: number, b: number) => `${(a / b) * 100}%`;
const percent = (l: OraLayer) =>
  words(formats)("viewer.percent", { value: formatNumber(Math.round(l.opacity * l.group * 100)) });

/** A blend mode by name. One the page has no word for keeps the file's own. */
function opName(op: string) {
  const name = op.replace(/^svg:/, "");
  const key = `blend.${name}` as "blend.multiply";
  return key in formats.messages ? words(formats)(key) : name;
}

/** A saved file's size in decimal units, as lib/ora.ts `kb` counts them. */
function fileSize(n: number) {
  const t = words(formats);
  if (n < 1_000) return t("viewer.size.b", { size: n });
  if (n < 999_500) return t("viewer.size.kb", { size: Math.round(n / 1_000) });
  return t("viewer.size.mb", {
    size: formatNumber(n / 1_000_000, { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }),
  });
}

const sayIt = (s: Said) => say(words(formats) as Parameters<typeof say>[0], s);
/** What went wrong, for a person: the readers' own reason, or `other`. */
const problem = (e: unknown, other: "viewer.error.open" | "viewer.error.save") =>
  e instanceof LayeredError ? sayIt(e.said) : words(formats)(other);

/** What the bytes are, by their first four: a PSD says 8BPS, a ZIP says PK. */
function sniff(buf: ArrayBuffer): Kind {
  const b = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  const head = String.fromCharCode(...b);
  if (head === "8BPS") return "psd";
  if (head.startsWith("PK")) return "ora";
  throw new LayeredError("said.notLayered");
}

function layerMeta(l: OraLayer, kind: Kind) {
  const t = words(formats);
  if (!l.bmp) return t(kind === "psd" ? "viewer.layer.empty" : "viewer.layer.missing");
  return [
    `${l.bmp.width} × ${l.bmp.height}`,
    l.opacity * l.group < 1 ? percent(l) : null,
    l.op !== "svg:src-over" ? opName(l.op) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

function layerNote(d: OraDoc, l: OraLayer) {
  const t = words(formats);
  if (!l.bmp && d.kind === "ora") {
    return l.src ? t("viewer.layer.notInZip", { file: l.src }) : t("viewer.layer.noFile");
  }
  const where =
    d.kind === "ora"
      ? t("viewer.layer.inZip", { file: l.src })
      : l.record
        ? t("viewer.layer.inPsd", { number: l.record })
        : t("viewer.layer.flat");
  if (!l.bmp) return t("viewer.layer.unread", { where });
  const placed = t("viewer.layer.placed", { where, width: l.bmp.width, height: l.bmp.height, x: l.x, y: l.y });
  const faint = l.opacity * l.group < 1;
  const blend = l.op !== "svg:src-over";
  if (faint && blend) return `${placed} ${t("viewer.layer.opacityBlend", { percent: percent(l), mode: opName(l.op) })}`;
  if (faint) return `${placed} ${t("viewer.layer.opacity", { percent: percent(l) })}`;
  if (blend) return `${placed} ${t("viewer.layer.blend", { mode: opName(l.op) })}`;
  return placed;
}

function saveNote(d: OraDoc | null, target: SaveTarget) {
  const t = words(formats);
  const count = d ? d.layers.filter((l) => l.bmp).length : 0;
  const fresh = (note: string) => (d?.kind === target ? `${t("viewer.save.fresh")} ${note}` : note);
  switch (target) {
    case "ora":
      return fresh(d ? t("viewer.save.ora", { count }) : t("viewer.save.ora.empty"));
    case "psd":
      return fresh(d ? t("viewer.save.psd", { count }) : t("viewer.save.psd.empty"));
    case "png":
      return d ? t("viewer.save.png", { width: d.w, height: d.h }) : t("viewer.save.png.empty");
    case "zip":
      return d ? t("viewer.save.zipNote", { count }) : t("viewer.save.zipNote.empty");
  }
}

export default function OraViewer({ sampleAs = "ora", target: initialTarget = "psd" }: { sampleAs?: Kind; target?: SaveTarget }) {
  const t = words(formats);
  const [doc, setDoc] = useState<OraDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** What the panel is doing right now, as the bar says it. */
  const [busy, setBusy] = useState<string | null>(null);
  /** A file (or the sample) is being opened: the stage shows the loading bar.
   *  True from the start, since the sample opens on mount. */
  const [opening, setOpening] = useState(true);
  /** The last thing written or reopened, for the line under the Save row. */
  const [notice, setNotice] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [view, setView] = useState<View>("layers");
  const [target, setTarget] = useState<SaveTarget>(initialTarget);
  const [sel, setSel] = useState(0);
  /** Renaming the selected layer, and the name typed so far. */
  const [draft, setDraft] = useState<string | null>(null);
  const docRef = useRef<OraDoc | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const busyRef = useRef(false);
  /** Bumped per load so a slow file can't land after a faster one. */
  const loadId = useRef(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  /** The sample's loader plays for 3 s once the viewer is on screen. */
  const intro = useSampleIntro(stageRef);
  /** A file the visitor opened; the sample never replaces it. */
  const userFile = useRef(false);

  const load = useCallback(async (blob: Blob, name: string, after?: string) => {
    const id = ++loadId.current;
    setBusy(words(formats)("viewer.reading"));
    setOpening(true);
    setError(null);
    setDrag(false);
    try {
      const buf = await blob.arrayBuffer();
      const next = sniff(buf) === "psd" ? await parsePsd(buf, name, blob.size) : await parseOra(buf, name, blob.size);
      if (id !== loadId.current) {
        releaseOra(next);
        return;
      }
      releaseOra(docRef.current);
      for (const l of next.layers) if (l.unnamed) l.name = words(formats)(`viewer.unnamed.${l.unnamed}`);
      docRef.current = next;
      setDoc(next);
      setSel(Math.max(0, next.layers.find((l) => l.selected)?.id ?? 0));
      setDraft(null);
      setView((v) => (v === "saved" && !next.merged ? "layers" : v));
      setNotice(after ?? null);
    } catch (e) {
      if (id !== loadId.current) return;
      setError(problem(e, "viewer.error.open"));
    } finally {
      if (id === loadId.current) {
        setBusy(null);
        setOpening(false);
      }
    }
  }, []);

  const openSample = useCallback(async () => {
    // A file opened while the sample downloads wins; so does unmounting.
    const id = loadId.current;
    const sample = SAMPLES[sampleAs];
    setBusy(words(formats)("viewer.fetching"));
    setOpening(true);
    try {
      const res = await fetch(sample.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (id === loadId.current) await load(blob, sample.name);
    } catch {
      if (id === loadId.current) {
        setBusy(null);
        setOpening(false);
        setError(words(formats)("viewer.error.sample"));
      }
    }
  }, [load, sampleAs]);

  useEffect(() => {
    // After the page has loaded, never with it; a file opened first wins.
    const cancel = afterPageLoad(() => {
      if (!userFile.current) void openSample();
    });
    return () => {
      cancel();
      loadId.current++;
      releaseOra(docRef.current);
      docRef.current = null;
    };
  }, [openSample]);

  const base = () => (docRef.current?.fileName || "image").replace(/\.(ora|psd)$/i, "");

  /** Run one export or reopen; one at a time. */
  const run = async (label: string, fn: (d: OraDoc) => Promise<void>) => {
    const d = docRef.current;
    if (!d || busyRef.current) return;
    busyRef.current = true;
    setBusy(label);
    setError(null);
    setNotice(null);
    try {
      await tick();
      await fn(d);
    } catch (e) {
      setError(problem(e, "viewer.error.save"));
    } finally {
      busyRef.current = false;
      setBusy((b) => (b === label ? null : b));
    }
  };

  const reopenAs = (k: Kind) =>
    run(t("viewer.writingAs", { kind: k }), async (d) => {
      const blob = k === "psd" ? await makePsd(d) : await makeOra(d);
      const name = `${base()}.${k}`;
      await load(blob, name, t("viewer.reopened", { file: name, kind: d.kind }));
    });

  const save = () =>
    run(t("viewer.writing"), async (d) => {
      const [blob, name] =
        target === "png"
          ? [await makePng(d), `${base()}.png`]
          : target === "zip"
            ? [makeLayersZip(d), `${base()}-layers.zip`]
            : target === "psd"
              ? [await makePsd(d), `${base()}.psd`]
              : [await makeOra(d), `${base()}.ora`];
      download(blob, name);
      setNotice(t("viewer.wrote", { file: name, size: fileSize(blob.size) }));
    });

  /** Change the layer list. Bitmaps and URLs are shared with the old document,
   *  so nothing is released here, only on load and unmount. */
  const patch = (fn: (ls: OraLayer[]) => OraLayer[]) => {
    setNotice(null);
    setDoc((d) => {
      if (!d) return d;
      const next = { ...d, layers: fn(d.layers.slice()) };
      docRef.current = next;
      return next;
    });
  };
  const toggle = (id: number) => {
    setView((v) => (v === "saved" ? "layers" : v));
    patch((ls) => ls.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)));
  };
  const move = (by: number) =>
    patch((ls) => {
      const i = ls.findIndex((l) => l.id === sel);
      const j = i + by;
      if (i >= 0 && j >= 0 && j < ls.length) [ls[i], ls[j]] = [ls[j], ls[i]];
      return ls;
    });
  const commitRename = () => {
    const name = draft?.trim();
    setDraft(null);
    if (name) patch((ls) => ls.map((l) => (l.id === sel && l.name !== name ? { ...l, name } : l)));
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

  const n = doc?.layers.length ?? 0;
  const shown = doc ? doc.layers.filter((l) => l.visible).length : 0;
  const saved = view === "saved" && !!doc?.merged;
  const apart = view === "apart" && !!doc;
  const curIndex = doc ? Math.max(0, doc.layers.findIndex((l) => l.id === sel)) : 0;
  const cur = doc?.layers[curIndex];
  const step = n > 1 ? Math.min(24, 480 / (n - 1)) : 0;
  const viewNote = saved
    ? t(doc.kind === "psd" ? "viewer.note.savedPsd" : "viewer.note.savedOra")
    : apart
      ? t("viewer.note.apart", { count: n })
      : t("viewer.note.layers");
  const saveLabel =
    target === "zip" ? t("viewer.save.zip") : t("viewer.save.as", { format: target === "png" ? "PNG" : `.${target}` });

  return (
    <div
      className={`lf-viewer${drag ? " lf-drag" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!drag) setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false);
      }}
      onDrop={onDrop}
    >
      <p className="ih-tab">{doc ? t("viewer.tab", { file: doc.fileName }) : t("viewer.tab.empty", { file: SAMPLES[sampleAs].name })}</p>

      <div className="lf-bar">
        <span className="lf-label">{t("viewer.openedAs")}</span>
        <div role="group" aria-label={t("viewer.fileType")} className="lf-segs">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className={seg(doc?.kind === k)}
              aria-pressed={doc?.kind === k}
              title={doc && doc.kind !== k ? t("viewer.reopenAs", { kind: k }) : undefined}
              disabled={!doc || !!busy}
              onClick={() => doc && doc.kind !== k && void reopenAs(k)}
            >
              .{k}
            </button>
          ))}
        </div>
        <span className="lf-hint" aria-live="polite">
          {busy ?? (t(drag ? "viewer.hint.drag" : "viewer.hint"))}
        </span>
        <button type="button" className="lf-seg" onClick={() => inputRef.current?.click()}>
          {t("viewer.choose")}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".ora,.psd,image/openraster,image/vnd.adobe.photoshop"
          hidden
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
        <span className="lf-label">{t("viewer.view")}</span>
        <div role="group" aria-label={t("viewer.view")} className="lf-segs">
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              className={seg(view === v)}
              aria-pressed={view === v}
              disabled={!doc || (v === "saved" && !doc.merged)}
              onClick={() => setView(v)}
            >
              {t(`viewer.view.${v}`)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="lf-error">
          {error}
        </p>
      )}

      <div className="lf-body">
        <div className="lf-stagewrap" ref={stageRef}>
          {(opening || intro.playing) && (
            <ViewerLoading
              key={intro.seenAt === null ? "unseen" : "seen"}
              word={t("viewer.loading")}
              detail={busy}
              fillFrom={intro.playing ? intro.seenAt : null}
            />
          )}
          <div
            className={`lf-stage${apart ? " lf-apart" : ""}`}
            role="img"
            aria-label={
              !doc
                ? t("viewer.stage.empty")
                : saved
                  ? t("viewer.stage.saved", { file: doc.fileName })
                  : t("viewer.stage.layers", { file: doc.fileName, shown, total: n })
            }
            style={{ aspectRatio: doc ? `${doc.w} / ${doc.h}` : "16 / 10" }}
          >
            {doc && saved && (
              <div className="lf-layer">
                <img src={doc.merged!.url} alt="" className="lf-img" style={{ inset: 0, width: "100%" }} />
              </div>
            )}
            {doc &&
              !saved &&
              doc.layers
                .map((l, i) => ({ l, k: n - 1 - i }))
                .reverse()
                .map(({ l, k }) => (
                  <div
                    key={l.id}
                    className={`lf-layer${l.visible ? "" : " lf-off"}${apart && l.id === cur?.id ? " lf-sel" : ""}`}
                    style={{ transform: apart ? `translateZ(${(k - (n - 1) / 2) * step}px)` : "none" }}
                  >
                    {l.url && l.bmp && (
                      <img
                        src={l.url}
                        alt=""
                        className="lf-img"
                        style={{
                          left: pct(l.x, doc.w),
                          top: pct(l.y, doc.h),
                          width: pct(l.bmp.width, doc.w),
                          opacity: Math.min(1, l.opacity * l.group),
                          mixBlendMode: apart ? undefined : BLEND[l.op],
                        }}
                      />
                    )}
                    {apart && l.id === cur?.id && <span className="lf-ltag">{l.name}</span>}
                  </div>
                ))}
          </div>
          {doc ? (
            <p className="lf-viewnote">{viewNote}</p>
          ) : (
            <div className="lf-load">
              <p>
                <strong>{t("viewer.sample.title")}</strong>
                <span>{t("viewer.sample.text")}</span>
              </p>
              <button type="button" className="lf-loadbtn" disabled={!!busy} onClick={() => void openSample()}>
                {t("viewer.sample.load")}
              </button>
            </div>
          )}
        </div>

        <div className="lf-side">
          <p className="lf-sidehead">
            <span>{t("viewer.list")}</span>
            <span>{doc ? t("viewer.list.showing", { shown, total: n }) : ""}</span>
          </p>
          <div className="lf-list" tabIndex={0} role="group" aria-label={t("viewer.list.label")}>
            {doc?.layers.map((l) => (
              <div
                key={l.id}
                className={`lf-lrow${l.id === cur?.id ? " lf-sel" : ""}${l.visible ? "" : " lf-dim"}`}
                style={l.depth ? { paddingLeft: l.depth * 12 } : undefined}
              >
                <button
                  type="button"
                  className="lf-eye"
                  aria-pressed={l.visible}
                  aria-label={t(l.visible ? "viewer.hide" : "viewer.show", { layer: l.name })}
                  onClick={() => toggle(l.id)}
                >
                  {t(l.visible ? "viewer.on" : "viewer.off")}
                </button>
                <button
                  type="button"
                  className="lf-pick"
                  aria-current={l.id === cur?.id ? "true" : undefined}
                  onClick={() => {
                    setSel(l.id);
                    setDraft(null);
                  }}
                >
                  <strong>{l.name}</strong>
                  <span>{layerMeta(l, doc.kind)}</span>
                </button>
              </div>
            ))}
          </div>
          <div className="lf-selnote">
            {doc && cur ? (
              <>
                {draft === null ? (
                  <p className="lf-seltitle">{cur.name}</p>
                ) : (
                  <input
                    className="lf-rename"
                    value={draft}
                    aria-label={t("viewer.layer.name")}
                    autoFocus
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitRename();
                      else if (e.key === "Escape") setDraft(null);
                    }}
                  />
                )}
                <p className="lf-seltext">{layerNote(doc, cur)}</p>
                <div className="lf-tools" role="group" aria-label={t("viewer.layer.tools", { layer: cur.name })}>
                  <button type="button" className="lf-tool" disabled={curIndex === 0} onClick={() => move(-1)}>
                    {t("viewer.layer.up")}
                  </button>
                  <button type="button" className="lf-tool" disabled={curIndex === n - 1} onClick={() => move(1)}>
                    {t("viewer.layer.down")}
                  </button>
                  <button type="button" className="lf-tool" onClick={() => setDraft(cur.name)}>
                    {t("viewer.layer.rename")}
                  </button>
                  {cur.url && (
                    <a className="lf-tool" href={cur.url} download={`${safeName(cur.name)}.png`}>
                      {t("viewer.layer.save")}
                    </a>
                  )}
                </div>
              </>
            ) : (
              <p className="lf-seltext">{t("viewer.layer.pick")}</p>
            )}
          </div>
        </div>
      </div>

      {doc && doc.warnings.length > 0 && (
        <div className="lf-notes">
          <p className="lf-label">{t("viewer.about")}</p>
          <ul>
            {doc.warnings.map((w) => (
              <li key={w.id + JSON.stringify(w.vars)}>{sayIt(w)}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="lf-save">
        <span className="lf-label">{t("viewer.convert")}</span>
        <div role="group" aria-label={t("viewer.convert")} className="lf-segs lf-segs--wrap">
          {TARGETS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={seg(target === id)}
              aria-pressed={target === id}
              onClick={() => {
                setTarget(id);
                setNotice(null);
              }}
            >
              {label ?? t("viewer.target.zip")}
            </button>
          ))}
        </div>
        <p className="lf-savenote">{saveNote(doc, target)}</p>
        <button type="button" className="cta cta--ink" disabled={!doc || !!busy} onClick={() => void save()}>
          {saveLabel}
        </button>
      </div>
      <p role="status" className={notice ? "lf-notice" : "lf-notice lf-notice--empty"}>
        {notice}
      </p>
    </div>
  );
}
