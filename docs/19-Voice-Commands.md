# 19. Voice commands: how the mic works, and the plan to make it work better

[← Contents](README.md)

> See also: [ADR-115](adr/115-voice-commands-use-the-browsers-own-speech-recognizer-and-the-microphone-is-allowed-for-this-origin-only.md)
> (what leaves the tab, the header, the off switch) · `app/src/features/voice/`.

Written 12-05-2026, after #248 (`claude/sweet-mayer-e3d3i7`) and its safety pass
(`feat/voice-adr-privacy`). The rules ADR-115 sets do not move here: the
browser's own recognizer, no AI, no server of ours, palette-only matching,
never a guess, destructive commands ask first.

## How it works now (after phase 1)

| Step | Where | What it does |
|---|---|---|
| Press | `MicButton.tsx`, Alt+M (`useKeyboardShortcuts.ts`) | calls the toggle `VoiceHost` registered in `voiceStore` |
| Listen | `speech.ts` `listenForCommand` | one `SpeechRecognition`, `continuous = true`, `interimResults = true`, `maxAlternatives = 3`, English |
| Level | `VoiceHost.tsx` `showLevel` | moves the five bars from the recognizer's own sound, speech and result events. No second microphone: nothing calls `getUserMedia` |
| End | the app | 1.2 s after the last word, at 8 s, when a final result names one command, or when the user presses again |
| Match | `matchVoiceCommand.ts` | normalize, fixed starter table, then the palette's labels and keywords; exactly one hit or nothing |
| Run | `VoiceHost.tsx` `run` | the palette command's `run()` or a fixed action; destructive ones ask first, and `speech.ts` `listenOnce` (`continuous = false`) hears the yes or no |

## How it worked before phase 1

The problems below were read from this version.

| Step | Where | What it did |
|---|---|---|
| Listen | `speech.ts` `listenOnce` | one `SpeechRecognition`, `continuous = false`, `interimResults = true`, `maxAlternatives = 3`, English |
| Meter | `VoiceHost.tsx` `startMeter` | a **second** `getUserMedia({ audio: true })` + `AnalyserNode` to move five bars |
| End | the browser | the recognizer stopped itself at the first pause |

## Where it falls short (read from the code; no field reports yet)

| # | Problem | Why it happens | Cost to the user |
|---|---|---|---|
| P1 | **Cut off mid-sentence.** "Um… zoom in" or "open… the gallery" ends after "um" | `continuous = false`: the recognizer ends at the first pause, and the phrase so far is all we get | the most common "it didn't work" |
| P2 | **Two microphones.** The meter opens its own capture next to the recognizer's | `startMeter` calls `getUserMedia` again once audio starts | Safari's recognizer can lose the mic to a second capture; Windows and macOS show the mic indicator twice; on a slow device the meter's capture competes with the one that matters |
| P3 | **Mis-heard tool names.** "Liquify", "Perspective", "Levels", "Redo" are rare words to a general recognizer | the recognizer knows nothing about this app's vocabulary | "Didn't match a command" for a command that exists |
| P4 | **Common mis-hearings aren't mapped.** "undue", "read oh", "zoom inn", "room in" | only the recognizer's own alternatives are tried | the same |
| P5 | **No help on a miss.** "Didn't match a command" and nothing else | the matcher returns null and stops | the user has to guess what to say |
| P6 | **Online only (Chrome, Edge).** Offline = "Voice needs an internet connection"; the audio goes to Google/Microsoft | the default recognizer is the vendor's cloud | no voice on a plane; the one privacy cost ADR-115 lists |
| P7 | **One shot per press.** Three zooms = three presses | by design ("speak and go") | slower than the keyboard for repeats |

## The plan

Three phases. Each is its own PR, each red-first with the fake recognizer
(`VoiceHost.test.tsx` already drives one), and none changes what leaves the
tab except phase 3, which makes it **less**.

### Phase 1 (this PR, `feat/voice-mic-better`): hear the whole phrase, once

| Fix | For | How | Test (red first) |
|---|---|---|---|
| **1a. Patient listening** | P1 | `continuous = true`; the app decides when the phrase is over: **1.2 s** after the last word (any result, interim or final), **8 s** at most, or the user presses again. A final result that names exactly one command ends at once (no wait after "zoom in") | "um" … pause … "zoom in" → zoom in runs; silence after "um" → ends at 1.2 s with "Didn't match"; a matching final ends without waiting |
| **1b. One microphone** | P2 | the meter stops opening its own stream. The bars follow the recognizer's own `onsoundstart` / `onspeechstart` / `onspeechend` and each result (a bump per new word) | no `getUserMedia` call during a session |
| **1c. The app's words, boosted** | P3 | where `SpeechRecognitionPhrase` exists (Chrome 142+), set `recognition.phrases` from the starter table and the palette's tool names, boost 3. If the recognizer refuses (`phrases-not-supported` or any error on start with phrases), retry the same press once **without** them and remember that for the session | phrases set when supported; a refusal retries without them and still runs the command; never set when unsupported |
| **1d. Known mis-hearings** | P4 | a small alias table in the matcher (`undue`/`undo it` → undo, `read oh`/`redo it` → redo, `zoom inn`/`room in` → zoom in, …), each one a phrase in `VOICE_PHRASES` so the "claimed by two actions" check still guards it | each alias matches; the uniqueness check still throws on a clash |
| **1e. Suggest on a miss** | P5 | on no match, the bubble lists up to three commands that share a word with what was heard ("Try: Zoom in · Zoom out"). **Display only; nothing runs** | "zoom" alone → suggestions include Zoom in and Zoom out; nothing runs |

### Phase 2 (next PR): repeat without pressing again

| Fix | For | How |
|---|---|---|
| 2a. "Again" | P7 | "again" / "one more" re-runs the last voice command if it is not destructive |
| 2b. Hold to talk | P7 | holding Alt+M (or the mic) listens until release, then matches what was said. A tap keeps today's behavior |
| 2c. Numbers | — | "zoom to 100", "brush size 20": only where a palette command takes a number, matched by pattern, never fuzzy |

### Phase 3 (needs Chris + an ADR-115 addendum): on this device

| Fix | For | How |
|---|---|---|
| 3a. On-device when it's there | P6 | `SpeechRecognition.available({ langs: [lang], processLocally: true })`; when `"available"`, set `processLocally = true`: the audio never leaves the device, and voice works offline. The bubble and Settings say which one is in use |
| 3b. Download for offline | P6 | Settings › Security › Voice commands › "Use on this device only": calls `SpeechRecognition.install()` on that click (a user gesture), shows progress, then 3a applies |
| Why not now | | the API is new and still moving: browsers report `"downloadable"` by default to hide what is installed, a `language-not-supported` error after install has been reported, Brave hangs in `"downloading"`, and ChromeOS was switched off. It needs a real-browser pass on Chrome, Edge and a Chromium fork before it ships, and the privacy page changes with it |

## Open for Chris

1. Phase 1's timings: 1.2 s of silence ends a phrase, 8 s at most. Longer is
   more forgiving and slower to run.
2. Phase 3: offer "on this device only" at all? It is the one change that takes
   the audio cost in ADR-115 to zero, at the price of a language-pack download.
