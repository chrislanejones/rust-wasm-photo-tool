import type { Partly } from "../words";
import type { post } from "../en-US/post";

export default {
  "queue.canceled": "cancelled",
  "queue.rejected": " · rejected: 1 (cancelled)",
} satisfies Partly<typeof post>;
