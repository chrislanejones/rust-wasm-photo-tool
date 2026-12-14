// Export › "Under N KB" — the dialog row's state, and the measured file the
// next Download writes. Session only (no persist): the switch starts off on
// every visit, and a measured blob must never outlive the dialog that made it.
// The row clears the outcome as it unmounts.
import { create } from "zustand";
import { DEFAULT_LIMIT_KB, type LimitOutcome } from "@/lib/exportUnderLimit";

type LimitStatus = "idle" | "waiting" | "searching" | "done" | "error";

interface ExportLimitState {
  enabled: boolean;
  /** The field as typed; parsed by `parseLimitKb`. */
  text: string;
  status: LimitStatus;
  /** The measured file for the settings on screen, or null. */
  outcome: LimitOutcome | null;
  setEnabled: (enabled: boolean) => void;
  setText: (text: string) => void;
}

export const useExportLimitStore = create<ExportLimitState>()((set) => ({
  enabled: false,
  text: String(DEFAULT_LIMIT_KB),
  status: "idle",
  outcome: null,
  setEnabled: (enabled) => set({ enabled }),
  setText: (text) => set({ text }),
}));
