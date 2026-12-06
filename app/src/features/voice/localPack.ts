// The browser's on-device language pack: asking whether it is there, and
// downloading it. The pack is the browser's own (nothing is bundled with the
// app, no server of ours is involved) and the download happens only on an
// explicit click with online features on (voicePolicy.ts `canDownloadPack`).
import {
  getRecognitionCtor,
  hasLocalSpeechApi,
  installLocalSpeech,
  queryLocalSpeech,
  recognitionLang,
  type RecognitionCtor,
} from "./speech";
import { readVoiceCapability } from "./voiceRuntime";
import { LOCAL_PACK_KEY, setLocalPack, useVoiceStore } from "./voiceStore";

const lang = () => recognitionLang(typeof navigator === "undefined" ? undefined : navigator.language);

function remembered(): string | null {
  try {
    return localStorage.getItem(LOCAL_PACK_KEY);
  } catch {
    return null;
  }
}
function remember(value: string | null): void {
  try {
    if (value) localStorage.setItem(LOCAL_PACK_KEY, value);
    else localStorage.removeItem(LOCAL_PACK_KEY);
  } catch {
    // Storage blocked: the answer holds for this tab.
  }
}

/** Ask the browser where the pack stands. Constructs no recognizer and
 *  touches no microphone, and sends no audio: it is a question about the
 *  browser itself. */
export async function refreshLocalPack(Ctor: RecognitionCtor | null = getRecognitionCtor()): Promise<void> {
  if (!hasLocalSpeechApi(Ctor)) {
    setLocalPack("unsupported");
    return;
  }
  // Our own download is in flight; its result is the answer.
  if (useVoiceStore.getState().localPack === "downloading") return;
  const answer = await queryLocalSpeech(Ctor, lang());
  if (useVoiceStore.getState().localPack === "downloading") return;
  // Browsers may keep saying "downloadable" after an install so a page cannot
  // read what is installed. Our own successful install is remembered instead.
  setLocalPack(answer === "downloadable" && remembered() === lang() ? "available" : answer);
}

/** Download the pack. ONLY from a click on the Settings button. Returns
 *  whether the pack is now usable. */
export async function downloadLocalPack(Ctor: RecognitionCtor | null = getRecognitionCtor()): Promise<boolean> {
  if (!readVoiceCapability(Ctor !== null).canDownloadPack) return false;
  setLocalPack("downloading");
  const ok = await installLocalSpeech(Ctor, lang());
  remember(ok ? lang() : null);
  // Not through setLocalPack's own guard: this IS the download finishing.
  useVoiceStore.setState({ localPack: ok ? "available" : "failed" });
  return ok;
}

/** A local start failed for want of the pack: forget that it was installed. */
export function markLocalPackFailed(): void {
  remember(null);
  useVoiceStore.setState({ localPack: "failed" });
}
