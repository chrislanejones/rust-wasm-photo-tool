import type { Overlay } from "../../t";
import type { commands as source } from "../en-US/commands";

export const commands = {
} as const satisfies Overlay<typeof source>;
