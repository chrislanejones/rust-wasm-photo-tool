// Public surface of the voice-command feature (repo-boundaries: other code
// imports from HERE, not from the feature's internals).
export { VoiceHost } from "./VoiceHost";
export { MicButton } from "./MicButton";
export { isVoiceEnabled, setVoiceEnabled, toggleVoice, useVoiceStore } from "./voiceStore";
