import type { Overlay } from "../../t";
import type { toasts as source } from "../en-US/toasts";

export const toasts = {
} as const satisfies Overlay<typeof source>;
