import type { Overlay } from "../../t";
import type { gallery as source } from "../en-US/gallery";

export const gallery = {
} as const satisfies Overlay<typeof source>;
