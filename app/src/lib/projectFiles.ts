// Files the add funnel opens as a layered document instead of decoding as an
// image: a .ihorse project (ADR-117), a Photoshop .psd (docs/22) or an
// OpenRaster .ora (docs/07). Every
// routing gate (the window drop, the New dialog, `handleAddPhotos`) asks
// this, by extension, because a browser can hand either over with an empty
// type, or an `image/` one the image decoder cannot read.
import { isIhorseFile } from "@/lib/ihorse/format";
import { isOraFile } from "@/lib/openraster/format";
import { isPsdFile } from "@/lib/psd/format";

export function isProjectFile(f: { name: string; type?: string }): boolean {
  return isIhorseFile(f) || isPsdFile(f) || isOraFile(f);
}
