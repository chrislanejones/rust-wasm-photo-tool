# 19. Voice commands: how the mic works, and the plan to make it work better

[← Contents](README.md)

> See also: [ADR-115](adr/115-voice-commands-use-the-browsers-own-speech-recognizer-and-the-microphone-is-allowed-for-this-origin-only.md)
> (what leaves the tab, the header, the off switch) · `app/src/features/voice/`.

Written 12-05-2026, after #248 (`claude/sweet-mayer-e3d3i7`) and its safety pass
(`feat/voice-adr-privacy`). The rules ADR-115 sets do not move here: the
browser's own recognizer, no AI, no server of ours, palette-only matching,
never a guess, destructive commands ask first.

## How it works now (after phase 2)

| Step | Where | What it does |
|---|---|---|
| Press | `MicButton.tsx` (both bars), Alt+M (`useKeyboardShortcuts.ts`) | calls `press` / `release`, which `VoiceHost` registers in `voiceStore`. A tap listens patiently; held past 300 ms it listens until you let go |
| Listen | `speech.ts` `listenForCommand` | one `SpeechRecognition`, `continuous = true`, `interimResults = true`, `maxAlternatives = 3`, English |
| Level | `VoiceHost.tsx` `showLevel` | moves the five bars from the recognizer's own sound, speech and result events. No second microphone: nothing calls `getUserMedia` |
| End | the app | 1.2 s after the last word, at 8 s, when a final result names one command, or when the user presses again |
| Match | `matchVoiceCommand.ts` | normalize, a number pattern (`voiceNumbers.ts`), the fixed starter table, a few exact palette phrases, then the palette's labels and keywords; exactly one hit or nothing |
| Run | `VoiceHost.tsx` `run` | the palette command's `run()`, a fixed action, or a number through the owning panel's road; destructive ones ask first, and `speech.ts` `listenOnce` (`continuous = false`) hears the yes or no |
| Again | `VoiceHost.tsx` `repeatLast` | the last command that ran, once more. Never a destructive one |
| Help | `VoiceHelpSheet.tsx` | "help" or "what can I say" opens a sheet built from the same tables the matcher reads |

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

### Phase 2 (`feat/voice-phase-2`, `bbeff0fd`): repeat without pressing again

| Fix | For | Status | How |
|---|---|---|---|
| 2a. "Again" | P7 | done | "again", "one more", "do that again", "repeat" re-run the last voice command. Nothing before it: "Nothing to repeat". A destructive one (even confirmed): "Won't repeat Delete layer", and nothing runs |
| 2b. Hold to talk | P7 | done | Alt+M, the Voice button (both bars) or Space on it, held past **300 ms**, listens until you let go: no 1.2 s silence end. Let go with nothing said: "Didn't hear anything". A tap is still patient listening. The pointer is captured, so letting go off the button still ends it |
| 2c. Numbers | — | done, two left out | by pattern only, 0–1000 in words or digits. Out of range is clamped and the bubble says so ("Brush size 50 (the most)"). See the table below |
| 2d. Every palette command reachable | P5 | done | a test says every palette label to the matcher (`voicePaletteAudit.test.ts`). Five failed: the group names **Enhance, Select, Create, Edit, Batch** are also keywords of every tool in the group. Each got exact phrases (`VOICE_PALETTE_PHRASES`); the matcher did not change |
| 2e. Help sheet | P5 | done | "help" or "what can I say" opens it. The Voice tooltip says so. Rows come from the phrase tables, so it can't list a phrase that doesn't work |

#### Numbers (2c)

| Say | Sets | Road | Range |
|---|---|---|---|
| "brush size 20", "size 20" | Brush size (Blur brush too) | the Brush panel's slider (`setToolSettings`) | the slider's, `paintLimits.ts` |
| "opacity 50", "opacity 50 percent" | Brush opacity | the Brush panel's slider | 1–100 |
| "opacity 50" with the Pen | the alpha in the Pen's color | the Pen's color row (`withAlpha`) | 0–100 |
| "zoom to 100" | 100 %, no pan | Alt+0 | 100 only |
| "rotate right", "rotate 90", "rotate left", "rotate 180" | quarter turns | the Transform panel's Rotate 90° (left is three, as its −90° is) | steps of 90 |

Left out, because the road doesn't exist outside `AppShell.tsx`:

| Pattern | Why |
|---|---|
| "zoom to 50" (any zoom but 100) | zoom has steps (Alt+= / Alt+-) and a reset, no "set to N". Voice says "say zoom in or zoom out" |
| "opacity 50" with Text | the Text panel's color goes through `AppShell`'s `handleToolSettingsChange`, which also updates the text box being typed. Voice says "pick Brush or Pen" |

### Phase 3 (`feat/voice-on-device`, stacked on phase 2): on this device

Built to be reverted. The code, the ADR-115 addendum and the privacy line are
three commits, so Chris can keep the code without the privacy wording, or drop
all three.

| Fix | For | Status | How |
|---|---|---|---|
| 3a. On-device by default when it's there | P6 | **not built** | the plan asked `available()` on load and used the device whenever it said so. In Playwright's Chromium 159 (headless, 12-07), **calling `available()` crashes the tab**: every app spec failed with "Page crashed" until the call came out. So nothing is asked on load or on a press |
| 3b. This device only | P6 | built | Settings › Security › Voice commands › "This device only". That click asks `SpeechRecognition.available({ langs: [lang], processLocally: true })`, runs `install()` if the pack is missing (with "Downloading…" and a result), and turns it on. While it's on, every session sets `processLocally = true`: the audio never leaves the device and voice works offline. It never falls back to the browser's service: if the recognizer can't do it, the bubble says why and a toast offers to set it up again |
| Indicator | | built | while listening, the bubble says "On this device" or "Browser's speech service"; the Voice tooltip says the same, and Settings says which is in use |
| Privacy | | built | one sentence in the privacy policy's Voice commands section |
| Real browsers | | **not done** | the API is new and still moving: `available()` crashes headless Chromium 159's tab (measured), browsers can report `"downloadable"` to hide what is installed, `language-not-supported` after install has been reported, Brave hangs in `"downloading"`. Tested here only with a stubbed recognizer. Before it ships: does the click crash real Chrome and Edge? A Chromium fork? |

## Open for Chris

1. Phase 1's timings: 1.2 s of silence ends a phrase, 8 s at most. Longer is
   more forgiving and slower to run. A hold (phase 2) also stops at 8 s.
2. "help" used to reach Keyboard Shortcuts by voice (its keyword); it now
   opens the voice help sheet. "keyboard shortcuts" still opens the dialog.
   Likewise "again" used to reach Redo (its keyword) and now repeats the last
   voice command. "redo" and "do again" still redo.
3. Phase 3 is built (`feat/voice-on-device`) as an opt-in only: keep it?
   "This device only" asks the browser and downloads a language pack on its
   click, and takes the audio cost in ADR-115 to zero where it works. The
   automatic default is out because `available()` crashed the tab in
   Chromium 159; it can come back once a real-browser pass says it's safe.
