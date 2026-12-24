import type { Overlay } from "../../t";
import type { tools as source } from "../en-US/tools";

export const tools = {
} as const satisfies Overlay<typeof source>;
