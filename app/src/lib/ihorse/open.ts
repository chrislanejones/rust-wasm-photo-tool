// Open a .ihorse project as a new photo, with its layers, live text and
// shapes, masks and overlays back as they were. ADR-117.
import type { ImageHorseTool } from "stamp_tool";
import { applyFrame } from "@/lib/docFrame";
import type { PersistedLayer } from "@/lib/editPersistence";
import { restoreLayerStack, type PngDecoder } from "@/lib/restoreLayerStack";
import type { AddPhotosResult } from "@/lib/addPhotosResult";
import { restoreOpenedPhoto, settleOpenedSave, stillOnOpenedPhoto } from "@/lib/layered/importAsNewPhoto";
import { fileMessage } from "@/lib/fileMessage";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { beginProjectFileSave, endProjectFileSave, projectFileSaved, projectMarkOf, type ProjectSave } from "./projectFile";
import { takeFileHandle } from "./fileHandles";
import { IhorseError } from "./format";
import { readIhorse, type IhorseProject } from "./read";
import { noteRecentProject } from "./recentProjects";
import { rememberProjectHandle, stampOf } from "./saveTarget";

/** useImageSession's add-images step, narrowed. Its result says whether the
 *  photo really went in: the gallery cap can refuse it. */
type AddPhotosFn = (
  files: File[],
  opts?: { skipArtboard?: boolean },
) => Promise<AddPhotosResult | void>;

export interface OpenIhorseResult {
  /** The new gallery entry, when the add funnel reported one. */
  photoId?: string;
  name: string;
  layers: number;
  texts: number;
  shapes: number;
  masks: number;
}

/** The engine's PNG decoder (the .ora import's reason applies: encode and
 *  decode on the same codec). Throws on a PNG that will not decode. */
async function engineDecode(png: Uint8Array) {
  const { default: init, decode_png_to_rgba } = await import("stamp_tool");
  await init();
  const d = decode_png_to_rgba(png);
  const out = { rgba: d.rgba, w: d.width, h: d.height };
  d.free();
  return out;
}

/** Rebuild `tool`'s whole document from `project`. Replaces the stack and
 *  clears history, so callers land it on a NEW photo, never the open one. */
async function restoreIhorse(tool: ImageHorseTool, project: IhorseProject): Promise<OpenIhorseResult> {
  const m = project.manifest;
  const layers: PersistedLayer[] = [];
  for (let i = 0; i < m.layers.length; i++) {
    const l = m.layers[i];
    layers.push({
      id: i + 1,
      // The engine recognises the artboard by its name and a uniform fill
      // (`finish_layer_restore`), the same test the autosave restore relies on.
      name: l.kind === "canvas" ? "Canvas" : l.name,
      visible: l.visible,
      opacity: l.opacity,
      png: await project.layerPng(i),
      annotations: l.texts,
      shapes: l.shapes,
    });
  }

  // Every layer must be the canvas's size: `push_restored_layer` silently
  // leaves a wrong-sized layer blank, which would look like lost work.
  const decode: PngDecoder = async (png) => {
    let d: { rgba: Uint8Array; w: number; h: number };
    try {
      d = await engineDecode(png);
    } catch {
      throw new IhorseError(fileMessage("files.project.layerDamaged"));
    }
    if (d.w !== m.width || d.h !== m.height) {
      throw new IhorseError(
        fileMessage("files.project.layerSize", { width: d.w, height: d.h, canvasWidth: m.width, canvasHeight: m.height }),
      );
    }
    return { rgba: new Uint8ClampedArray(d.rgba.buffer, d.rgba.byteOffset, d.rgba.byteLength), w: d.w, h: d.h };
  };

  await restoreLayerStack(tool, layers, m.activeLayer + 1, decode);
  applyFrame(tool, m.frame);

  // Masks and overlays go on by INDEX after the stack is rebuilt: the restore
  // hands out new layer ids, and the index is what both sides agree on.
  let masks = 0;
  for (let i = 0; i < m.layers.length; i++) {
    const png = await project.maskPng(i);
    if (!png) continue;
    const { rgba, w, h } = await decode(png);
    const gray = new Uint8Array(w * h);
    for (let p = 0; p < gray.length; p++) gray[p] = rgba[p * 4];
    if (await tool.restore_layer_mask(i, gray)) masks++;
  }

  const overlays = m.layers.map((l, i) => ({ i, o: l.overlay })).filter((x) => x.o);
  if (overlays.length > 0) {
    const stack = await tool.capture_layer_stack();
    const ids = (JSON.parse(stack.layers_json) as Array<{ id: number }>).map((x) => x.id);
    stack.free();
    for (const { i, o } of overlays) {
      const hex = o!.color;
      const id = ids[i];
      if (id === undefined) continue;
      await tool.set_layer_color_overlay(
        id,
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16),
        o!.opacity,
      );
    }
    // `set_layer_color_overlay` is an edit and snaps "Color Overlay"; an
    // opened project starts with no history, like every other open.
    await tool.clear_history();
  }

  if (m.exportQuality !== undefined) await tool.set_export_quality(m.exportQuality);

  return {
    name: m.name,
    layers: m.layers.length,
    texts: m.layers.reduce((n, l) => n + l.texts.length, 0),
    shapes: m.layers.reduce((n, l) => n + l.shapes.length, 0),
    masks,
  };
}

/**
 * Open a project as a brand-new gallery photo; the open photo is untouched.
 * The same two steps as `importLayeredAsNewPhoto` (read its header): add the
 * merged image as a photo with no artboard padding, then rebuild that
 * photo's document from the project and write its edit record, in one
 * document-queue turn (`restoreOpenedPhoto`).
 */
export async function openIhorseAsNewPhoto(
  file: File,
  toolRef: { current: ImageHorseTool | null },
  addPhotos: AddPhotosFn,
): Promise<OpenIhorseResult> {
  const project = await readIhorse(file);
  const merged = await project.mergedPng();
  const stem = file.name.replace(/\.ihorse$/i, "") || project.manifest.name;
  // Copy out of the ZIP's buffer so the File owns plain bytes.
  const added = await addPhotos([new File([merged.slice()], `${stem}.png`, { type: "image/png" })], {
    skipArtboard: true,
  });
  // THE NEW PHOTO MUST EXIST BEFORE ANYTHING IS RESTORED. When the gallery is
  // full the add funnel refuses (and says so), the open photo stays in the
  // engine, and a restore now would overwrite it with the project. Stop here.
  const outcome = added?.outcomes?.[0];
  if (outcome && outcome.status !== "added") {
    throw new IhorseError(
      outcome.status === "failed" ? outcome.message : fileMessage("files.project.galleryFull"),
    );
  }
  const photoId = outcome?.status === "added" ? outcome.photoId : undefined;
  // Restored and SAVED in one document-queue turn, right behind the new
  // photo's load, so picking another photo mid-open cannot leave this one flat
  // (`restoreOpenedPhoto`). Nothing may be awaited between the add and this.
  // What the file holds is the project as restored: read right after the
  // restore, before the turn's save, which can wait, and watched from there,
  // so an edit made meanwhile reads edited (projectFile.ts).
  // The restore is inside the try: its own save can throw after the watch
  // began (CodeRabbit on #804).
  const track: { save?: ProjectSave } = {};
  try {
    const opened = await restoreOpenedPhoto(photoId, toolRef, async (t) => {
      const restored = await restoreIhorse(t, project);
      if (photoId) track.save = beginProjectFileSave(photoId, await projectMarkOf(t).catch(() => null));
      return restored;
    });
    return await afterRestore(file, photoId, opened, toolRef, project, track.save);
  } finally {
    if (track.save) endProjectFileSave(track.save);
  }
}

async function afterRestore(
  file: File,
  photoId: string | undefined,
  opened: { tool: ImageHorseTool; value: OpenIhorseResult; saved: boolean } | null,
  toolRef: { current: ImageHorseTool | null },
  project: IhorseProject,
  tracked: ProjectSave | undefined,
): Promise<OpenIhorseResult> {
  if (!opened) throw new IhorseError(fileMessage("files.project.photoNotLoaded"));
  const { tool, value: result } = opened;
  settleOpenedSave(photoId, opened.saved, () => new IhorseError(fileMessage("files.project.notKept")));
  // The file it came from, where the way in knew it (the open picker, a drop,
  // the desktop): the photo's first Ctrl+S writes back into it (ADR-117 §6).
  // Only once the project really is that photo.
  // Not for a photo deleted while it opened: that cleanup has already run.
  const handle = await takeFileHandle(file);
  if (handle && photoId && useGalleryStore.getState().photos.some((p) => p.id === photoId)) {
    // The file as it was read, so a save can tell if anything changes it
    // later (ADR-117 §8).
    rememberProjectHandle(photoId, handle, stampOf(file));
    void noteRecentProject(handle); // Recent projects (ADR-117 §9)
    if (tracked) projectFileSaved(tracked, handle.name, true);
  }
  // Again on a new engine instance only while the new photo is still the one
  // asked for and loaded: after a switch, it would land on the photo picked.
  if (toolRef.current && toolRef.current !== tool && stillOnOpenedPhoto(photoId)) {
    return { ...(await restoreIhorse(toolRef.current, project)), photoId };
  }
  return { ...result, photoId };
}
