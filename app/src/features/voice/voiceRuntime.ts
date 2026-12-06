// The live answer to "what may voice do right now": the pure policy
// (voicePolicy.ts) fed from the real switches. Every door asks through here,
// so there is one place that reads them.
import { useUIStore } from "@/stores/useUIStore";
import { getRecognitionCtor } from "./speech";
import { resolveVoiceCapability, type VoiceCapability } from "./voicePolicy";
import { useVoiceStore } from "./voiceStore";

/** `recognizer`: whether this page has a SpeechRecognition constructor (the
 *  controller passes its own, so a test's fake counts). */
export function readVoiceCapability(recognizer: boolean = getRecognitionCtor() !== null): VoiceCapability {
  const voice = useVoiceStore.getState();
  const online = useUIStore.getState().onlineFeaturesEnabled;
  return resolveVoiceCapability({
    preference: voice.preference,
    online,
    // No separate AI switch exists: the AI tools are behind the online
    // switch (ADR-115 addendum, "AI and Online").
    ai: online,
    recognizer,
    localPack: voice.localPack,
  });
}

/** The same, as a hook: re-renders when a switch it reads changes. Whether
 *  there is a recognizer is the controller's finding (`status`), so a
 *  recognizer handed to the controller (a test's, the Voice Lab's) counts. */
export function useVoiceCapability(): VoiceCapability {
  const preference = useVoiceStore((s) => s.preference);
  const localPack = useVoiceStore((s) => s.localPack);
  const recognizer = useVoiceStore((s) => s.status !== "unsupported");
  const online = useUIStore((s) => s.onlineFeaturesEnabled);
  return resolveVoiceCapability({ preference, online, ai: online, recognizer, localPack });
}
