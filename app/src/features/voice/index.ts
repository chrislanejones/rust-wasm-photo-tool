// Public surface of the voice-command feature (repo-boundaries: other code
// imports from HERE, not from the feature's internals).
export { VoiceHost } from "./VoiceHost";
export { MicButton } from "./MicButton";
export { isVoiceEnabled, setVoicePreference, toggleVoice, useVoiceStore } from "./voiceStore";
export { useVoiceCapability } from "./voiceRuntime";
export { voiceReasonMessage, type VoicePreference } from "./voicePolicy";
export { downloadLocalPack, refreshLocalPack } from "./localPack";
export { hasLocalSpeechApi, getRecognitionCtor } from "./speech";
export { VoicePhrases } from "./VoicePhrases";
