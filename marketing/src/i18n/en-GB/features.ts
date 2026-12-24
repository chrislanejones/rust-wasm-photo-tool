import type { Partly } from "../words";
import type { features } from "../en-US/features";

export default {
  "group.annotate.blurb":
    "Arrows, numbered pins, labels, shapes and text on a screenshot or a photo. Every mark is its own object until you flatten it, so you can move it, recolour it or undo it later.",
  "group.select.blurb":
    "Pick exactly the pixels you mean — by colour, by edge, or by hand — and everything you do next stays inside the marching ants.",
} satisfies Partly<typeof features>;
