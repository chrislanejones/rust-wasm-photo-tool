import type { Overlay } from "../../t";
import type { settings as source } from "../en-US/settings";

export const settings = {
} as const satisfies Overlay<typeof source>;
