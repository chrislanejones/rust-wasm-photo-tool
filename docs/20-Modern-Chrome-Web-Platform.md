# 20. Modern Chrome & Web Platform Features

[← Voice Commands](19-Voice-Commands.md) · [Contents](README.md)

Last reviewed: 2026-12-30 (Image Horse v10.13): File System Access and File Handling adopted for the project file.

This chapter tracks the newer browser capabilities Image Horse uses, the
experiments in the repository, and the ones worth evaluating next. These
are web platform APIs, not Chrome Web Store extensions or Image Horse
[plugins](08-Plugins.md). Some are available outside Chrome, too.

The editor remains local-first: the Rust/WASM engine owns the document,
the worker keeps pixel work off the UI thread, and the existing editor
actions own changes to the document. A newer browser API is an optional
capability, not a reason to make core editing Chrome-only.

This is a living record. When a capability moves from one column to
another, change it here in the same pull request.

## Status at a glance

| Adopted | Experimental | Considering next |
| --- | --- | --- |
| Web Speech API voice commands (Beta) | On-device speech recognition (opt-in) | HTML-in-Canvas (Chrome origin trial) |
| File System Access: save a project in place, and open one that saves back into its file | | |
| File Handling and Launch Handler: open `.ihorse` from the desktop | | |
| Speech contextual biasing, with fallback | WebGPU compute blur (`ih_webgpu`) | WebMCP |
| WebGPU graphics on the marketing site | | Built-in AI APIs (Prompt, Translator, Proofreader, Summarizer) |
| | | CSS anchor positioning, further WebGPU compute |

**Adopted** means shipped and on by default where the browser supports it.
**Experimental** means the code is present behind an opt-in or a
feature flag. **Considering next** means not in the code yet.

## What is in the code today

| Capability | Browser milestone | Image Horse status | Where |
| --- | --- | --- | --- |
| Web Speech API | Existing API | Voice (Beta), deterministic commands | [speech.ts](../app/src/features/voice/speech.ts) |
| On-device speech recognition | Chrome 139 | Implemented, opt-in; real-device verification outstanding | [Voice Commands](19-Voice-Commands.md) |
| Speech language-pack setup | Chrome 139 | Implemented; only from an explicit Settings action | [speech.ts](../app/src/features/voice/speech.ts) |
| Speech recognition contextual biasing | Chrome 142 | Implemented where supported, with fallback | [speech.ts](../app/src/features/voice/speech.ts) |
| WebGPU compute blur | Existing WebGPU API | Experimental, opt-in; CPU parity measured on one GPU | [ADR-030](adr/030-webgpu-runs-in-js-not-in-the-crate.md) |
| WebGPU graphics | Existing WebGPU API | Implemented on the marketing site, separate from pixel processing | [ADR-067](adr/067-threejs-reaches-the-home-page-through-lazy-chunks-and-three-webgpu-never-meets-three.md) |
| File System Access (`showSaveFilePicker`, `showOpenFilePicker`, `createWritable`, `getAsFileSystemHandle`, handles kept in IndexedDB) | Chrome 86 | Implemented: Ctrl+S writes into the same `.ihorse` file, including one opened with Ctrl+O or a drop, across a reload; a download elsewhere | [saveTarget.ts](../app/src/lib/ihorse/saveTarget.ts), [The Project File](21-Ihorse-Project-Format.md#saving-in-place) |
| File Handling (`file_handlers`, `launchQueue`) and Launch Handler | Chrome 102 and 110, installed app only | Implemented; tested with a stand-in launch queue, not yet by double-clicking a file in an installed app | [launch.ts](../app/src/lib/ihorse/launch.ts), [manifest](../app/public/manifest.webmanifest) |

"Implemented" means the integration exists in the repository. It does not
mean every browser, device or production deployment has been verified.
WebGPU predates the latest Chrome releases; it is included because it
is part of the same browser-capability strategy.

## Voice without an LLM

The ordinary microphone command path is deterministic. The browser turns
speech into text; Image Horse matches a supported command and calls the
same editor action as the corresponding button or shortcut.

Chrome 139 introduced local speech recognition. The integration checks
the browser's support for `SpeechRecognition.available()` and
`SpeechRecognition.install()`, and requests `processLocally = true`
when the user enables **This device only** in Settings → Security.
A missing language pack may require an initial download. After setup,
device-only recognition is intended to run without a speech service.

Chrome 142 added contextual biasing through
`SpeechRecognitionPhrase` and `recognition.phrases`. Image Horse
supplies vocabulary from its command registry (for example, Perspective,
Lasso and Redo). If the recognizer rejects the phrase list, the code
retries without it. Biasing does not authorize a command or substitute
for the deterministic matcher.

Privacy and reliability are separate from browser support:

- AI off means no LLM in the command interpretation path; it does not
  automatically mean the browser's speech recognizer is offline.
- Browser-choice recognition may send audio to the browser vendor.
  Device-only recognition must never silently switch to that service.
- Language availability is checked only after an explicit setup action.
  The headless Chromium crash recorded in the development log is the
  reason not to probe on startup.
- Typed commands remain available on unsupported browsers or after
  microphone failure. Ambiguity and cancellation must not execute edits.
- Voice remains Beta: simulated recognizer tests do not establish
  microphone accuracy on physical hardware.

See [Chapter 19](19-Voice-Commands.md), [ADR-115](adr/115-voice-commands-use-the-browsers-own-speech-recognizer-and-the-microphone-is-allowed-for-this-origin-only.md),
and the [Day 1](day-logs/2026-12-07-voice-day-1.md) and
[Day 2](day-logs/2026-12-08-voice-day-2.md) logs. The latter records
that custom aliases and persistent favorites were deferred, and that the
real microphone acceptance pass was blocked by the test environment.

Chrome references: [139](https://developer.chrome.com/release-notes/139),
[142](https://developer.chrome.com/release-notes/142).

## GPU acceleration

WebGPU compute is an experiment beside the Rust engine, not a replacement
for it. The feature is gated by `ih_webgpu`. The prototype uses a
separable Gaussian blur shader and compares its output with the CPU
reference. The engine remains responsible for committing edits.

The September 7, 2026 measurements in ADR-030 report:

| Image size, radius 5 | Engine SIMD | GPU, device reused | Speedup |
| --- | ---: | ---: | ---: |
| 512 × 512 | 31.5 ms | 5.9 ms | 5.3× |
| 1024 × 1024 | 93.3 ms | 8.0 ms | 11.7× |
| 2048 × 2048 | 512.4 ms | 29.1 ms | 17.6× |

These are medians of five runs on Intel Xe-LPG using Chrome 149,
not general performance promises. The recorded parity tests had zero
channel difference. Buffer copies and GPU readback remain significant
costs. Normal editing must retain the WASM path when WebGPU is disabled
or unavailable.

Source: [detection](../app/src/lib/webgpu/detect.ts),
[blur](../app/src/lib/webgpu/gpuBlur.ts),
[parity harness](../app/src/lib/webgpu/selfTest.ts),
[ADR-030](adr/030-webgpu-runs-in-js-not-in-the-crate.md).

The marketing site's Three.js WebGPU scenes are a separate integration.
See [ADR-067](adr/067-threejs-reaches-the-home-page-through-lazy-chunks-and-three-webgpu-never-meets-three.md).
A graphics demonstration on the home page is not evidence that the editor
uses WebGPU for every filter.

## New capabilities to evaluate next

The following are candidates, not shipped Image Horse features.
Browser availability and eligibility can change independently of the
editor. Check the linked Chrome documentation before beginning a spike.

| Capability | Proposed use | Status in Image Horse |
| --- | --- | --- |
| HTML-in-Canvas (origin trial) | Smart Graphic Templates, rich text, editable visual overlays | Not integrated |
| WebMCP (early preview) | Structured browser-native editor commands | Not integrated |
| Built-in Prompt API | Optional on-device command interpretation, image captions where multimodal input is supported | Not integrated |
| Translator / Proofreader / Summarizer APIs | Translate or correct annotations, summarize OCR output | Not integrated |
| CSS anchor positioning | Contextual menus and floating controls, with existing positioning fallback | Candidate |
| Further WebGPU compute | Adjustments, sharpening and other measured filters | Candidate beyond the blur experiment |
| Cross-Origin Storage | Shared immutable public assets by hash | Proposal to watch |
| Digital Credentials issuance (Chrome 155) | Wallet credentials | No current editor need |

### HTML-in-Canvas: Smart Graphic Templates

Chrome's [HTML-in-Canvas origin trial](https://developer.chrome.com/blog/html-in-canvas-origin-trial)
lets a canvas draw real HTML elements into its scene with
`drawElementImage()`. It is still changing: the opt-in attribute was
[renamed during the trial](https://developer.chrome.com/blog/html-in-canvas-ot-changes),
so check the current trial status rather than relying on a version number.
This is a candidate for Create: lower thirds, watermarks, social media
graphics, business cards, price labels, certificates and infographic elements.

The spike should evaluate editable text, mixed typography, DOM
accessibility, hit testing, transformations, font loading, serialization,
export parity, and the fallback on browsers without the API. Do not
replace the existing worker/OffscreenCanvas pipeline without verifying
the API's compatibility with that architecture. Keep the normal Rust
rendering path and existing document format functional.

**Not the same as the layer warp that already ships.** Image Horse
v9.89 added layer-based Perspective, Distort and Skew while preserving
editable text and shapes. The transformation uses the engine's own
homography, not HTML-in-Canvas. The
[marketing article](../marketing/src/posts/warp-the-layer-keep-the-words.tsx)
explicitly distinguishes those implementations.

### WebMCP: browser-native editor tools

[WebMCP](https://developer.chrome.com/docs/ai/webmcp) would let an agent
discover structured tools exposed by the page. This is distinct from the
existing [Image Horse account MCP](09-MCP.md) and from Chrome DevTools MCP.

Start with read-only document metadata and tool discovery. Follow with
bounded commands that call existing actions: zoom, resize, compression,
adjustment values, text creation and export preparation. Validate arguments
and active-document identity; respect layer locks, entitlement and network
switches. Require explicit confirmation for destructive changes and
external transfers. Do not create a second privileged editing API.
See [WebMCP tool security](https://developer.chrome.com/docs/ai/webmcp/secure-tools).

### Built-in AI: optional, on-device assistance

The [built-in AI APIs](https://developer.chrome.com/docs/ai/built-in)
offer task-specific capabilities as well as a general
[Prompt API](https://developer.chrome.com/docs/ai/prompt-api).
Evaluate local captions and alt text, translation of annotations,
proofreading, OCR summaries and optional interpretation of commands.

Check the specific API, model availability, language, hardware, input
modality and permission requirements at runtime. Use explicit opt-in
for downloads and any external processing. The deterministic voice
matcher must keep working with AI off; generated suggestions never
bypass command validation or confirmation. Do not claim a local OCR
implementation merely because a local model can summarize OCR output.

### Lower-priority browser work

[Cross-Origin Storage](https://developer.chrome.com/blog/introducing-cross-origin-storage)
is a proposed hash-addressed resource-sharing API. Track it for public,
immutable model or library assets; do not move private photos, tokens or
IndexedDB document state into a shared cache. It is not a shipping
dependency.

[Digital Credentials issuance](https://developer.chrome.com/blog/digital-credentials-api-issuance)
is available from Chrome 155 on supported platforms, but Image Horse
does not currently need to issue wallet credentials.

## Developer tooling, not editor functionality

[Chrome DevTools for agents](https://developer.chrome.com/docs/devtools/agents/get-started/configuration/)
and [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance/)
are useful for engineering work. Repository search did not establish a
dedicated integration of these tools; local developer installations
are not visible from the repository alone.

Useful QC tasks:

- Inspect memory after repeatedly opening and closing large images,
  switching tools, and clearing the gallery. V8 heap snapshots measure
  JavaScript retention, not all WASM and GPU allocations.
- Trace brush latency, worker messages, long tasks and layout thrashing.
- Inspect IndexedDB persistence and service-worker caches.
- Check network requests when online features are disabled; use request
  replay only with safe test fixtures, not production mutations.
- Check accessibility names, keyboard focus, short-viewport panel
  overflow and both editor themes.
- Use Baseline and tested fallback patterns when adopting new APIs.

Chrome's [DevTools release notes](https://developer.chrome.com/docs/devtools/release-notes)
document changes to the debugging tools. The existing
[testing gate](18-Testing.md) remains the validation entry point.

## Adoption rules

1. Detect support, rather than assuming a Chrome version guarantees a
   working capability.
2. Record browser status separately from Image Horse implementation
   status (candidate, experiment, implemented, verified).
3. Retain the existing cross-browser editor path. An optional API must
   not break the ordinary tools.
4. Respect user consent, AI-off behavior, local-only preferences and
   explicit network gates.
5. Use existing editor actions, undo history and document ownership.
6. Test in a real browser on supported hardware, as well as in the
   deterministic test harness. Record failures and untested cases.
7. Update this chapter, [Features](04-Features.md), and relevant
   marketing copy only to the extent supported by the implementation.
   Do not advertise an experiment as a shipped feature.

## Reading and updating this chapter

Review [Chrome release notes](https://developer.chrome.com/release-notes),
[What's new in Chrome](https://developer.chrome.com/new),
[Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance/)
and the API-specific links above when considering new work. Record the
review date, browser milestone, implementation path, feature gate,
fallback, privacy implications and actual verification evidence.

[← Voice Commands](19-Voice-Commands.md) · [Contents](README.md) · [Next: The Image Horse Project File →](21-Ihorse-Project-Format.md)
