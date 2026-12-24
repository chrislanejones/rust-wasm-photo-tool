// Build + parse OpenRaster's stack.xml — the layer manifest. See
// docs/07-OpenRaster.md for the format and the "order gotcha":
// the engine's own layer order is bottom-first, but the real OpenRaster
// convention (and what Krita/GIMP/MyPaint expect) is <stack> children listed
// TOP-FIRST. `OraStack.layers` is always top-first — the codec (codec.ts)
// does one reversal each way against the engine's bottom-first order.
import { fileMessage } from "@/lib/fileMessage";
import { OraError } from "./format";
import type { OraLayerMeta, OraStack } from "./types";

/** Non-standard extension namespace for the "active layer" marker — real
 *  OpenRaster readers ignore unrecognized namespaced attributes entirely. */
const IH_NS = "https://image-horse.app/ns/ora";

function escapeXmlAttr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Image Horse's own attributes on a <layer>: the active marker and the
 *  mask/Color Overlay style (types.ts). Other readers skip them. */
function imageHorseAttrs(l: OraLayerMeta, active: boolean): string {
  let out = active ? ` imagehorse:active="true"` : "";
  if (l.raw) out += ` imagehorse:raw="${escapeXmlAttr(l.raw)}"`;
  if (l.mask) out += ` imagehorse:mask="${escapeXmlAttr(l.mask)}"`;
  if (l.overlay) {
    out += ` imagehorse:overlay="${escapeXmlAttr(l.overlay)}"`;
    out += ` imagehorse:overlay-opacity="${(l.overlayOpacity ?? 1).toFixed(3)}"`;
  }
  return out;
}

export function buildStackXml(stack: Pick<OraStack, "width" | "height" | "layers" | "activeIndex">): string {
  const layerLines = stack.layers.map((l, i) => {
    return (
      `    <layer name="${escapeXmlAttr(l.name)}" src="${escapeXmlAttr(l.src)}" ` +
      `x="${l.x}" y="${l.y}" opacity="${l.opacity.toFixed(3)}" ` +
      `visibility="${l.visible ? "visible" : "hidden"}"${imageHorseAttrs(l, i === stack.activeIndex)}/>`
    );
  });

  return (
    `<?xml version='1.0' encoding='UTF-8'?>\n` +
    `<image w="${stack.width}" h="${stack.height}" version="0.0.3" xmlns:imagehorse="${IH_NS}">\n` +
    `  <stack>\n` +
    layerLines.join("\n") +
    `\n  </stack>\n` +
    `</image>\n`
  );
}

/** An integer attribute, or 0: a file is untrusted input. */
function intAttr(el: Element, name: string): number {
  const v = parseInt(el.getAttribute(name) ?? "0", 10);
  return Number.isFinite(v) ? v : 0;
}

export function parseStackXml(xml: string): OraStack {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) {
    throw new OraError(fileMessage("files.ora.stackBroken"));
  }
  const imageEl = doc.querySelector("image");
  if (!imageEl) {
    throw new OraError(fileMessage("files.ora.stackNoImage", { tag: "<image>" }));
  }
  const width = parseInt(imageEl.getAttribute("w") ?? "0", 10);
  const height = parseInt(imageEl.getAttribute("h") ?? "0", 10);

  // First <stack> in document order is the top-level one (our own exports —
  // and the vast majority of real .ora files — never nest groups).
  const stackEl = imageEl.querySelector("stack");
  if (!stackEl) {
    throw new OraError(fileMessage("files.ora.stackNoStack", { tag: "<stack>" }));
  }

  const children = Array.from(stackEl.children);
  const layerEls = children.filter((el) => el.tagName === "layer");
  const nestedGroups = children.filter((el) => el.tagName === "stack");
  if (nestedGroups.length > 0) {
    console.info(
      `[openraster] stack.xml has ${nestedGroups.length} nested layer group(s) — ` +
        `not supported in this version, ignoring their contents.`,
    );
  }

  const KNOWN_ATTRS = new Set([
    "name",
    "src",
    "x",
    "y",
    "opacity",
    "visibility",
    "imagehorse:active",
    "imagehorse:raw",
    "imagehorse:mask",
    "imagehorse:overlay",
    "imagehorse:overlay-opacity",
    "composite-op",
  ]);

  let activeIndex: number | null = null;
  let blendModes = 0;
  const layers: OraLayerMeta[] = layerEls.map((el, i) => {
    const op = el.getAttribute("composite-op");
    if (op && op !== "svg:src-over") blendModes++;
    for (const attr of Array.from(el.attributes)) {
      if (!KNOWN_ATTRS.has(attr.name)) {
        console.info(
          `[openraster] Ignoring unknown layer attribute "${attr.name}" ` +
            `(layer "${el.getAttribute("name") ?? i}").`,
        );
      }
    }
    if (el.getAttribute("imagehorse:active") === "true") activeIndex = i;
    // `parseFloat` alone is how #79 got in: it returns NaN for any
    // non-numeric attribute, and `opacityAttr` is truthy for ANY non-empty
    // string, so `opacity="abc"` in a .ora reached the engine as NaN. The
    // engine now sanitises it too (`sane_opacity`), which is the real fix —
    // this guard is the belt: a file is untrusted input and should not be
    // handing the engine values it has to defend against.
    const opacityAttr = el.getAttribute("opacity");
    const parsedOpacity = opacityAttr ? parseFloat(opacityAttr) : 1;
    const meta: OraLayerMeta = {
      name: el.getAttribute("name") ?? `Layer ${i}`,
      opacity: Number.isFinite(parsedOpacity) ? parsedOpacity : 1,
      visible: el.getAttribute("visibility") !== "hidden",
      src: el.getAttribute("src") ?? "",
      x: intAttr(el, "x"),
      y: intAttr(el, "y"),
    };
    const raw = el.getAttribute("imagehorse:raw");
    const mask = el.getAttribute("imagehorse:mask");
    const overlay = el.getAttribute("imagehorse:overlay");
    if (raw) meta.raw = raw;
    if (mask) meta.mask = mask;
    if (overlay !== null) {
      const opacityAttr = el.getAttribute("imagehorse:overlay-opacity");
      // `Number("")` and `Number(" ")` are 0, not NaN: a blank value is as
      // broken as a wrong one, never "fully transparent".
      const o = opacityAttr === null ? 1 : opacityAttr.trim() === "" ? NaN : Number(opacityAttr);
      if (/^#[0-9a-f]{6}$/i.test(overlay) && Number.isFinite(o) && o >= 0 && o <= 1) {
        meta.overlay = overlay;
        meta.overlayOpacity = o;
      } else {
        meta.styleBroken = true;
      }
    }
    return meta;
  });

  return { width, height, layers, activeIndex, groups: nestedGroups.length, blendModes };
}
