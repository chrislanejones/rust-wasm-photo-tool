// Open a plugin-format file as a NEW gallery photo with its layers restored.
// The plugin's codec reads the bytes; the shared funnel in lib/layered does
// the rest (the gallery-full guard, the restore, the race guard).
import type { ImageHorseTool } from "stamp_tool";
import { importLayeredAsNewPhoto, type AddPhotosFn } from "@/lib/layered/importAsNewPhoto";
import type { FormatSpec } from "./types";

export interface PluginImportResult {
  layers: number;
  /** What the codec could not keep — for the toast. */
  notes: string[];
}

export async function importPluginFormatAsNewPhoto(
  format: FormatSpec,
  file: File,
  toolRef: { current: ImageHorseTool | null },
  addPhotos: AddPhotosFn,
): Promise<PluginImportResult> {
  const codec = await format.load();
  const doc = codec.read(new Uint8Array(await file.arrayBuffer()));
  const stem = file.name.replace(new RegExp(`\\${format.extension}$`, "i"), "") || "Imported project";
  const { layers, notes } = await importLayeredAsNewPhoto(doc, stem, toolRef, addPhotos);
  return { layers, notes };
}
