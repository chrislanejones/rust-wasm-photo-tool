import type { Overlay } from "../../t";
import type { canvas as source } from "../en-US/canvas";

export const canvas = {
} as const satisfies Overlay<typeof source>;
