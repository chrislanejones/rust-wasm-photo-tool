/* What the .ora and .psd readers say to a person: errors, and notes on what a
 * file has that the viewer doesn't draw. The readers return ids and values
 * (`Said`), so this lib stays free of the site's dictionaries; the viewer says
 * them in the page's language. i18n/en-US/formats.ts takes its English from
 * here. */
import { createTranslate, type PluralMessage } from "../../../shared/i18n/t.ts";

export const LAYERED = {
  // {names} is up to three layer names, joined with commas.
  "said.names.more": "{names} and {count} more",

  "said.notLayered": "That isn't a .ora or a .psd file.",
  "said.png": "The browser couldn't encode the PNG.",

  "said.zip": "This isn't a ZIP archive, so it can't be a .ora file.",
  "said.zip.method": "{name} uses a compression method this viewer can't read.",
  "said.ora.mimetype": 'Not a .ora file — its mimetype says "{mimetype}".',
  "said.ora.noMimetype": "Not a .ora file — there's no mimetype entry inside.",
  "said.ora.noStack": "Not a valid .ora file — stack.xml is missing.",
  "said.ora.badStack": "stack.xml couldn't be read — the XML is malformed.",
  "said.ora.noLayers": "This .ora file's stack.xml lists no layers.",
  "said.ora.offset": {
    one: "One layer is placed at an offset ({names}). Image Horse's importer puts every layer at the top-left today, so these may come in blank. The PSD export keeps the offsets.",
    other: "{count} layers are placed at an offset ({names}). Image Horse's importer puts every layer at the top-left today, so these may come in blank. The PSD export keeps the offsets.",
  },
  "said.ora.odd": {
    one: "{names} isn't the size of the canvas. Import expects full-size layers.",
    other: "{names} aren't the size of the canvas. Import expects full-size layers.",
  },
  "said.ora.groups":
    "This file has layer groups. They're shown flattened here, saved back as a flat stack, and Image Horse imports them the same way.",
  "said.ora.blend":
    "Some layers use a blend mode. It's drawn here and written into the PSD, but Image Horse imports every layer as normal.",
  "said.ora.missing": "stack.xml names {names}, but the PNG isn't in the archive.",

  "said.psd.cutOff": "The file ends too early. It may have been cut off while downloading.",
  "said.psd.damaged": "A layer record is damaged: its blend mode signature is missing.",
  "said.psd.notPsd": "This isn't a Photoshop file: a .psd starts with 8BPS, and this one doesn't.",
  "said.psd.psb": "This is a .psb, Photoshop's large-document format. The viewer reads .psd files only.",
  "said.psd.version": "This PSD says it is version {version}, which the viewer doesn't know.",
  "said.psd.depth": {
    one: "This PSD uses {count} bit per channel. The viewer reads 8-bit files only: in Photoshop, Image › Mode › 8 Bits/Channel, then save a copy.",
    other: "This PSD uses {count} bits per channel. The viewer reads 8-bit files only: in Photoshop, Image › Mode › 8 Bits/Channel, then save a copy.",
  },
  // {mode} is one of said.mode.*.
  "said.psd.mode":
    "This PSD is in {mode} color. The viewer reads RGB files only: in Photoshop, Image › Mode › RGB Color, then save a copy.",
  "said.mode.0": "Bitmap",
  "said.mode.1": "Grayscale",
  "said.mode.2": "Indexed",
  "said.mode.4": "CMYK",
  "said.mode.7": "Multichannel",
  "said.mode.8": "Duotone",
  "said.mode.9": "Lab",
  "said.mode.other": "an unknown",
  "said.psd.empty": "This PSD says its canvas is empty.",
  "said.psd.tooBig": "This PSD is {width} × {height}, more than a browser canvas holds.",
  "said.psd.layerTooBig": 'The layer "{name}" is {width} × {height}, more than a browser canvas holds.',
  "said.psd.nothing":
    "Nothing in this PSD could be read: it has no layers this viewer can open and no flattened picture.",
  "said.psd.noLayers": "This PSD has no layers, only its flattened picture, so that is shown as one layer.",
  "said.psd.groups": {
    one: "This file has {count} layer group. It is shown flattened into one stack, each layer at its group's opacity and visibility.",
    other: "This file has {count} layer groups. They are shown flattened into one stack, each layer at its group's opacity and visibility.",
  },
  "said.psd.adjustments": {
    one: "{names} is an adjustment or fill layer, which this viewer doesn't apply. As saved shows the picture with it.",
    other: "{names} are adjustment or fill layers, which this viewer doesn't apply. As saved shows the picture with them.",
  },
  // {mode} is one of blend.*, by Photoshop's name for it.
  "said.psd.undrawn": {
    one: "{names} uses {mode}, a blend mode the browser can't draw, so it is drawn as Normal.",
    other: "{names} use {mode}, a blend mode the browser can't draw, so they are drawn as Normal.",
  },
  "blend.diss": "Dissolve",
  "blend.lbrn": "Linear Burn",
  "blend.dkCl": "Darker Color",
  "blend.lgCl": "Lighter Color",
  "blend.vLit": "Vivid Light",
  "blend.lLit": "Linear Light",
  "blend.pLit": "Pin Light",
  "blend.hMix": "Hard Mix",
  "blend.fsub": "Subtract",
  "blend.fdiv": "Divide",
  "said.psd.masks": "Layer masks on {names} aren't applied here.",
  "said.psd.clipped": {
    one: "{names} is a clipping mask, drawn here without the clipping.",
    other: "{names} are clipping masks, drawn here without the clipping.",
  },
  "said.psd.styles": "Layer styles (shadows, strokes, glows) on {names} aren't drawn here. As saved shows them.",
  "said.psd.text": {
    one: "Text layers are shown as the pixels Photoshop saved for them, so it isn't editable here.",
    other: "Text layers are shown as the pixels Photoshop saved for them, so they aren't editable here.",
  },
  "said.psd.zipped": {
    one: "{names} is ZIP-compressed, which this viewer doesn't read, so it is left empty.",
    other: "{names} are ZIP-compressed, which this viewer doesn't read, so they are left empty.",
  },
  "said.psd.mergedZipped":
    "The file's flattened picture is ZIP-compressed, which this viewer doesn't read, so As saved is unavailable.",
} as const;

export type SaidId = keyof typeof LAYERED;
/** One thing to say. A list of layer names is shortened to three and "2 more";
 *  `{ id }` is a word that is itself translated. */
export interface Said {
  id: SaidId;
  vars?: Readonly<Record<string, string | number | readonly string[] | { id: SaidId }>>;
}
export const said = (id: SaidId, vars?: Said["vars"]): Said => ({ id, vars });

/** `s` in the language of `t`, which knows the keys above. */
export function say(t: (key: SaidId, vars: Record<string, string | number>) => string, s: Said): string {
  const vars: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(s.vars ?? {})) {
    if (typeof v === "string" || typeof v === "number") vars[k] = v;
    else if ("id" in v) vars[k] = t(v.id, {});
    else {
      const names = v.slice(0, 3).join(", ");
      vars[k] = v.length > 3 ? t("said.names.more", { names, count: v.length - 3 }) : names;
      // The names a plural message is about are what it counts.
      vars.count ??= v.length;
    }
  }
  return t(s.id, vars);
}

type Loose = (key: SaidId, vars: Record<string, string | number>) => string;
export const inEnglish = (s: Said) =>
  say(createTranslate("en-US", LAYERED as Record<SaidId, string | PluralMessage>) as Loose, s);

/** An error a person reads. `message` is the English. */
export class LayeredError extends Error {
  readonly said: Said;
  constructor(id: SaidId, vars?: Said["vars"], cause?: unknown) {
    const s = said(id, vars);
    super(inEnglish(s), cause === undefined ? undefined : { cause });
    this.said = s;
  }
}
