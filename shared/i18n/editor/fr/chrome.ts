import type { Overlay } from "../../t";
import type { chrome as source } from "../en-US/chrome";

export const chrome = {
} as const satisfies Overlay<typeof source>;
