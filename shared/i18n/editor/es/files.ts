import type { Overlay } from "../../t";
import type { files as source } from "../en-US/files";

export const files = {
} as const satisfies Overlay<typeof source>;
