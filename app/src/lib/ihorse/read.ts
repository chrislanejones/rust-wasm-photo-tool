// Read a .ihorse file into a manifest and its images. No engine. The /ihorse
// page on the site has its own small reader (marketing/src/lib/ihorse.ts): the
// site carries no jszip and imports nothing from the app.
import type JSZip from "jszip";
import {
  IHORSE_MANIFEST_PATH,
  IHORSE_MERGED_PATH,
  IHORSE_MIMETYPE,
  IHORSE_THUMBNAIL_PATH,
  IhorseError,
  parseManifest,
  type IhorseManifest,
} from "./format";

export interface IhorseProject {
  manifest: IhorseManifest;
  /** PNG bytes of layer `i`'s pixels (bottom = 0). */
  layerPng(i: number): Promise<Uint8Array>;
  /** PNG bytes of layer `i`'s mask, or null when it has none. */
  maskPng(i: number): Promise<Uint8Array | null>;
  /** The whole picture as it looked when saved. */
  mergedPng(): Promise<Uint8Array>;
  /** The small preview, or null when the file has none. */
  thumbnailPng(): Promise<Uint8Array | null>;
}

async function entryBytes(zip: JSZip, path: string, what: string): Promise<Uint8Array> {
  const entry = zip.file(path);
  if (!entry) throw new IhorseError(`This project is missing ${what}.`);
  return entry.async("uint8array");
}

/** Open the ZIP, check it is a project, and parse its manifest. Throws an
 *  `IhorseError` with a sentence for a person when it is not one. */
export async function readIhorse(file: Blob): Promise<IhorseProject> {
  const { default: JSZipCtor } = await import("jszip");
  let zip: JSZip;
  try {
    zip = await JSZipCtor.loadAsync(file);
  } catch {
    throw new IhorseError("This file is not an Image Horse project, or it is damaged.");
  }
  const mimetype = zip.file("mimetype");
  if (!mimetype || (await mimetype.async("string")).trim() !== IHORSE_MIMETYPE) {
    throw new IhorseError("This file is not an Image Horse project.");
  }
  const manifestEntry = zip.file(IHORSE_MANIFEST_PATH);
  if (!manifestEntry) throw new IhorseError("This project is missing its manifest.");
  const manifest = parseManifest(await manifestEntry.async("string"));

  return {
    manifest,
    layerPng: (i) => entryBytes(zip, manifest.layers[i].pixels, `the pixels of layer ${i + 1}`),
    maskPng: async (i) => {
      const path = manifest.layers[i].mask;
      return path ? entryBytes(zip, path, `the mask of layer ${i + 1}`) : null;
    },
    mergedPng: () => entryBytes(zip, IHORSE_MERGED_PATH, "its preview image"),
    thumbnailPng: async () => {
      const entry = zip.file(IHORSE_THUMBNAIL_PATH);
      return entry ? entry.async("uint8array") : null;
    },
  };
}
