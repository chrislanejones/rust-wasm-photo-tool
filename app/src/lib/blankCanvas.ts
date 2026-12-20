// A new canvas is imported as a drawn PNG file, but nobody uploaded it. Its
// few hundred bytes are not an upload size, so the photo is stored with
// `originalByteSize: 0` ("no upload to compare with"): Resize & Compress used
// to call a picture pasted on one "11879% bigger" than the upload (12-18-2026).
const drawn = new WeakSet<Blob>();

export function markBlankCanvas(file: File): File {
  drawn.add(file);
  return file;
}

export const isBlankCanvas = (file: Blob): boolean => drawn.has(file);
