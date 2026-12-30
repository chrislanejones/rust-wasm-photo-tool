import type { Partly } from "../words";
import type { faq } from "../en-US/faq";

export default {
  "ihorse.2.a": "Both are ZIPs of PNG layers. A <a>.ora</a> is the open format other editors read, so Image Horse writes its text, arrows and pins into it as paint. Masks and colour overlays go in both drawn in and as a copy Image Horse can open again. A .ihorse is Image Horse's own: the same layers, masks and colour overlays, plus every text and shape as an object you can still edit.",
} satisfies Partly<typeof faq>;
