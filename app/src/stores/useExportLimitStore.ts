// Export › "Under N KB" — the dialog row's state, and the measured file the
// next Download writes. Session only (no persist): the switch starts off on
// every visit, and a measured blob must never outlive the dialog that made it.
// The row clears the outcome as it unmounts.
import { create } from "zustand";
import { DEFAULT_LIMIT_KB, type LimitOutcome } from "@/lib/exportUnderLimit";

/** One capture: RGBA, `width`×`height`. */
export interface ExportRender {
  rgba: Uint8Array;
  width: number;
  height: number;
}

type LimitStatus = "idle" | "waiting" | "searching" | "done" | "error";

interface ExportLimitState {
  enabled: boolean;
  /** The field as typed; parsed by `parseLimitKb`. */
  text: string;
  status: LimitStatus;
  /** The measured file for the settings on screen, or null. */
  outcome: LimitOutcome | null;
  /** The pixels `outcome` was encoded from (the search's capture), set and
   *  cleared with it: Compare's Edited half. Never written to. */
  render: ExportRender | null;
  setEnabled: (enabled: boolean) => void;
  setText: (text: string) => void;
}

export const useExportLimitStore = create<ExportLimitState>()((set) => ({
  enabled: false,
  text: String(DEFAULT_LIMIT_KB),
  status: "idle",
  outcome: null,
  render: null,
  setEnabled: (enabled) => set({ enabled }),
  setText: (text) => set({ text }),
}));
