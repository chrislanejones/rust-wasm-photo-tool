import type { Overlay } from "../../t";
import type { account as source } from "../en-US/account";

export const account = {
} as const satisfies Overlay<typeof source>;
