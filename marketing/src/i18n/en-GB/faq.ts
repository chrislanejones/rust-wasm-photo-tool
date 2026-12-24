import type { Partly } from "../words";
import type { faq } from "../en-US/faq";

export default {
  "ihorse.2.a": "Both are ZIPs of PNG layers. A <a>.ora</a> is the open format other editors read, so Image Horse writes its text, arrows and pins into it as paint. A .ihorse is Image Horse's own: the same layers, plus every text and shape as an object you can still edit, masks, and colour overlays.",
} satisfies Partly<typeof faq>;
