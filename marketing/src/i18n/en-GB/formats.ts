import type { Partly } from "../words";
import type { formats } from "../en-US/formats";

export default {
  "openraster.years.2006": "Adobe narrows the licence on the PSD specification. Krita developers Boudewijn Rempt and Cyrille Berger propose an open layered format: a ZIP of PNGs described by one XML file.",
  "blend.color-dodge": "colour-dodge",
  "blend.color-burn": "colour-burn",
  "blend.color": "colour",
  "said.psd.mode": "This PSD is in {mode} colour. The viewer reads RGB files only: in Photoshop, Image › Mode › RGB Color, then save a copy.",
  "said.mode.1": "Greyscale",
  "blend.dkCl": "Darker Colour",
  "blend.lgCl": "Lighter Colour",
} satisfies Partly<typeof formats>;
