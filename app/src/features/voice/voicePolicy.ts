// What voice may do right now. ONE pure function, asked at every door: the
// mic button, Alt+M, each recognizer start (retries included) and the moment
// a heard command is about to run (ADR-115 addendum, docs/19 Phase II).
//
// THE INPUTS ARE EXISTING SWITCHES, not new ones:
//   • preference — Settings › Security › Voice commands (voiceStore.ts),
//   • online     — Settings › Security's online-features switch (useUIStore),
//   • ai         — whether AI commands may run. There is no separate AI switch
//                  in the product today: the AI tools sit behind the online
//                  switch, so the caller passes the same value. The resolver
//                  keeps the two apart so a real AI switch is a one-line
//                  change at the call site, not a rewrite here.
//
// THE RULES (the plan's table, row for row in voicePolicy.test.ts):
//   • Off, or never chosen: no recognizer, no microphone.
//   • On-device only: recognition must run on this device. Never a remote
//     recognizer, whatever else is on, and never as a fallback.
//   • Browser recognition: the browser may send audio to its maker, so it
//     needs the online switch as well as this explicit choice.
//   • AI commands need `ai` AND `online`, whichever recognizer heard them.
//     Deterministic editing commands need neither.
import { isNetworkPathAllowed } from "@/lib/networkPaths";

/** Settings › Security › Voice commands. "unset" is a device that has never
 *  chosen: it behaves as Off (nothing is constructed, nothing is asked for),
 *  but the mic stays visible so the feature can be found and switched on. */
export type VoicePreference = "unset" | "off" | "local" | "browser";

/** The browser's on-device language pack, as far as this page knows.
 *  - unknown:      not asked yet
 *  - unsupported:  this browser has no on-device recognition (or not for
 *                  this language)
 *  - downloadable: supported, the pack is not installed
 *  - downloading:  the browser is fetching it
 *  - available:    installed; recognition can run on this device
 *  - failed:       a download or a local start failed */
export type LocalPackState = "unknown" | "unsupported" | "downloadable" | "downloading" | "available" | "failed";

export type VoiceReason =
  | "ok"
  | "voice-off"
  | "not-chosen"
  | "no-recognizer"
  | "local-unsupported"
  | "local-checking"
  | "local-not-installed"
  | "local-downloading"
  | "local-failed"
  | "remote-needs-online";

export interface VoicePolicyInput {
  preference: VoicePreference;
  /** The online-features switch. */
  online: boolean;
  /** AI commands allowed (today: the online switch; see the header). */
  ai: boolean;
  /** The browser has a SpeechRecognition constructor at all. */
  recognizer: boolean;
  localPack: LocalPackState;
}

export interface VoiceCapability {
  /** The recognizer the preference names; "off" for off and unset. */
  mode: "off" | "local" | "browser";
  /** A recognizer may be constructed and started now. */
  canListen: boolean;
  /** Why not, or "ok". */
  reason: VoiceReason;
  /** Recognition must stay on this device (set before start, every start). */
  processLocally: boolean;
  /** A heard AI command may run. */
  aiCommands: boolean;
  /** The language-pack download may be started now (an explicit click). */
  canDownloadPack: boolean;
}

export function resolveVoiceCapability(input: VoicePolicyInput): VoiceCapability {
  const { preference, online, ai, recognizer, localPack } = input;
  const aiCommands = ai && online;
  const blocked = (mode: VoiceCapability["mode"], reason: VoiceReason, canDownloadPack = false): VoiceCapability => ({
    mode,
    canListen: false,
    reason,
    processLocally: mode === "local",
    aiCommands,
    canDownloadPack,
  });

  if (preference === "off") return blocked("off", "voice-off");
  if (preference === "unset") return blocked("off", "not-chosen");

  if (preference === "local") {
    if (!recognizer) return blocked("local", "no-recognizer");
    switch (localPack) {
      case "available":
        return { mode: "local", canListen: true, reason: "ok", processLocally: true, aiCommands, canDownloadPack: false };
      case "unknown":
        return blocked("local", "local-checking");
      case "unsupported":
        return blocked("local", "local-unsupported");
      case "downloading":
        return blocked("local", "local-downloading");
      // A download is the one thing on-device mode needs the network for, and
      // only on an explicit click with online features on.
      case "downloadable":
        return blocked("local", "local-not-installed", online);
      case "failed":
        return blocked("local", "local-failed", online);
    }
  }

  // Browser recognition: the audio may leave the device.
  if (!recognizer) return blocked("browser", "no-recognizer");
  if (!isNetworkPathAllowed("voice_commands", online)) return blocked("browser", "remote-needs-online");
  return { mode: "browser", canListen: true, reason: "ok", processLocally: false, aiCommands, canDownloadPack: false };
}

/** One line for the bubble, the mic's tooltip and Settings: why voice is not
 *  listening. Empty for "ok". */
export function voiceReasonMessage(reason: VoiceReason): string {
  switch (reason) {
    case "ok":
      return "";
    case "voice-off":
      return "Voice commands are off";
    case "not-chosen":
      return "Voice commands are off until you choose how they listen";
    case "no-recognizer":
      return "This browser has no speech recognition";
    case "local-unsupported":
      return "This browser can't recognize speech on this device";
    case "local-checking":
      return "Checking for on-device speech…";
    case "local-not-installed":
      return "On-device speech needs a language pack first";
    case "local-downloading":
      return "The language pack is still downloading";
    case "local-failed":
      return "On-device speech didn't start";
    case "remote-needs-online":
      return "Browser recognition sends audio out, so it needs Online features on";
  }
}
