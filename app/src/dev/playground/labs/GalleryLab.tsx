// Gallery Lab: the real full-screen gallery (features/gallery/GalleryViewer)
// against GENERATED photos. No sign-in, no IndexedDB, no canvas: the viewer is
// signed-in only in the app, which is why earlier Gallery QA could not reach
// it end to end; here it renders as is, with the same props GalleryBar gives.
//
// What is real: the grid, the photo view, zoom, the filmstrip, the selection
// rules, Batch and Compare suppression, the Export handoff's checks, focus.
// What is recorded instead of done: every full-size read (so "the grid reads
// no originals" is visible), Open in Editor, the Export handoff, and any key
// that gets past the dialog to the window (where the editor's shortcuts
// listen). The ticks live in this lab, as the store holds them in the app.
// Select ▾ is the one control that writes the app's gallery store directly;
// that store persists to IndexedDB, which the playground refuses, so its
// rules do not reach this lab's ticks.
//
// The pictures are drawn here, not photographs: a gradient, shapes, the name,
// and a 1px line chart so 100% has something to be sharp about.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { GalleryViewer } from "@/features/gallery/GalleryViewer";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";
import { useToolStore } from "@/stores/useToolStore";
import { GALLERY_FIXTURES, type GalleryPhotoSpec } from "../fixtures";
import type { Log } from "../model";

function draw(spec: GalleryPhotoSpec, scale: number): HTMLCanvasElement {
  const w = Math.max(1, Math.round(spec.w * scale));
  const h = Math.max(1, Math.round(spec.h * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const s = Math.min(w, h);
  if (!spec.transparent) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `hsl(${spec.hue} 60% 55%)`);
    g.addColorStop(1, `hsl(${(spec.hue + 60) % 360} 55% 22%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = `hsla(${(spec.hue + i * 47) % 360} 70% ${spec.transparent ? 50 : 70}% / ${spec.transparent ? 0.75 : 0.35})`;
    ctx.beginPath();
    ctx.arc(w * (0.15 + i * 0.18), h * (0.3 + ((i * 37) % 40) / 100), s * (0.08 + i * 0.02), 0, Math.PI * 2);
    ctx.fill();
  }
  // The sharpness chart: 1px lines, 1px apart, then 2px; only crisp at 100%.
  const cx = w * 0.55;
  const cy = h * 0.55;
  const size = s * 0.3;
  ctx.fillStyle = spec.transparent ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.9)";
  ctx.fillRect(cx, cy, size, size);
  ctx.fillStyle = "#111";
  for (let x = 0; x < size / 2; x += 2) ctx.fillRect(Math.round(cx + x), cy, 1, size / 2);
  for (let y = 0; y < size / 2; y += 4) ctx.fillRect(cx + size / 2, Math.round(cy + y), size / 2, 2);
  ctx.font = `${Math.max(8, Math.round(s * 0.012))}px monospace`;
  for (let r = 0; r < 6; r++) ctx.fillText("The quick brown horse 0123456789", cx + 4, cy + size / 2 + 14 + r * s * 0.016);
  ctx.fillStyle = spec.transparent ? "#222" : "white";
  ctx.font = `600 ${Math.round(s * 0.07)}px "DM Sans", sans-serif`;
  ctx.fillText(spec.name.replace(/\.[a-z]+$/i, "").slice(0, 28), w * 0.05, h * 0.15);
  return c;
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), type, q));

async function buildPhotos(specs: GalleryPhotoSpec[]): Promise<PhotoEntry[]> {
  return Promise.all(
    specs.map(async (spec, i) => {
      const thumb = draw(spec, 360 / Math.max(spec.w, spec.h));
      const type = spec.transparent ? "image/png" : "image/jpeg";
      return {
        id: `p${i}`,
        name: spec.name,
        mimeType: type,
        // About what a photo this size weighs; the readout only formats it.
        byteSize: Math.round(spec.w * spec.h * (spec.transparent ? 1.1 : 0.6)),
        originalByteSize: Math.round(spec.w * spec.h * 0.6),
        origWidth: spec.w,
        origHeight: spec.h,
        workingWidth: spec.w,
        workingHeight: spec.h,
        thumbBlob: await toBlob(thumb, "image/webp", 0.8),
        originalKey: `fixture-${i}`,
        // The "edited" fixture: a stored copy that is not the upload.
        uploadKey: spec.edited ? `fixture-upload-${i}` : undefined,
      };
    }),
  );
}

export function GalleryLab({ fixture, log }: { fixture: string; log: Log }) {
  const fx = GALLERY_FIXTURES[fixture] ?? Object.values(GALLERY_FIXTURES)[0]!;
  const [photos, setPhotos] = useState<PhotoEntry[] | null>(null);
  const [open, setOpen] = useState(false);
  const [ticks, setTicks] = useState<Set<string>>(() => new Set(fx.ticked.map((i) => `p${i}`)));
  const reads = useRef(0);
  const [readCount, setReadCount] = useState(0);

  useEffect(() => {
    let live = true;
    void buildPhotos(fx.photos).then((list) => live && setPhotos(list));
    return () => {
      live = false;
    };
  }, [fx]);

  // Batch and Compare are app state the viewer reads; set them for the
  // fixtures that ask, and put them back after.
  useEffect(() => {
    const tool = useToolStore.getState().activeTool;
    if (fx.mode === "batch") useToolStore.setState({ activeTool: "emoji" });
    if (fx.mode === "compare") useScreenshotCompareStore.setState({ picking: true });
    return () => {
      useToolStore.setState({ activeTool: tool });
      useScreenshotCompareStore.setState({ picking: false });
    };
  }, [fx]);

  // A key that reaches the window would reach the editor's shortcuts.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => log(`LEAKED key ${e.key} to the window`);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, log]);

  // The full-size read. Drawn on demand, at full size, as the stored file.
  const readOriginal = useCallback(
    async (key: string) => {
      reads.current += 1;
      setReadCount(reads.current);
      const i = Number(key.replace("fixture-", ""));
      const spec = fx.photos[i];
      log(`read original ${spec?.name ?? key}`);
      if (!spec || spec.fails) return null;
      if (spec.slowMs) await new Promise((r) => setTimeout(r, spec.slowMs));
      const blob = await toBlob(draw(spec, 1), spec.transparent ? "image/png" : "image/jpeg", 0.9);
      return URL.createObjectURL(blob);
    },
    [fx, log],
  );

  const tickedNames = useMemo(
    () => (photos ?? []).filter((p) => ticks.has(p.id)).map((p) => p.name),
    [photos, ticks],
  );

  return (
    <div className="space-y-3" data-testid="gallery-lab">
      <p className="text-sm text-text-secondary">{fx.note}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => setOpen(true)} disabled={!photos} data-testid="open-viewer">
          Open the full-screen gallery
        </Button>
        <span className="text-xs text-text-muted" data-testid="lab-reads">
          Full-size reads: {readCount}
        </span>
        <span className="text-xs text-text-muted" data-testid="lab-ticks">
          Ticked: {tickedNames.length ? tickedNames.join(", ") : "none"}
        </span>
      </div>
      {photos && (
        <GalleryViewer
          open={open}
          onOpenChange={setOpen}
          photos={photos}
          startId={photos[Math.min(fx.canvas, photos.length - 1)]?.id ?? null}
          onOpenInEditor={(p) => log(`open in editor ${p.name}`)}
          selectedIds={ticks}
          onToggleSelect={(id) =>
            setTicks((prev) => {
              const next = new Set(prev);
              if (next.has(id)) next.delete(id);
              else next.add(id);
              return next;
            })
          }
          onSelectRange={(ids) => setTicks((prev) => new Set([...prev, ...ids]))}
          onClearSelection={() => setTicks(new Set())}
          onExportSelected={() =>
            log(`export handoff: ${(photos ?? []).filter((p) => ticks.has(p.id)).map((p) => p.name).join(", ")}`)
          }
          modifiedPhotos={new Set(photos.filter((_, i) => fx.photos[i]?.edited).map((p) => p.id))}
          readOriginal={readOriginal}
        />
      )}
    </div>
  );
}
