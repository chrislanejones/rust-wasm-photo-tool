# Op-log fixtures — real bytes from older formats, v7 to v18

The v7, v8 and v13 files are **bytes a browser actually wrote to IndexedDB**, and the
v15 to v18 files were written by the engine itself. None are bytes a test typed. They exist to answer one question that nothing in this repo asked
before: *after a change to the op-log format, does a file written by the
PREVIOUS format still read?*

That question is not academic. `OP_FORMAT_VERSION` has collided twice on
parallel branches (v6 and v8), and the v8 step shipped with the encode side
reviewed and the decode side merged quietly. PR #187 renumbers v8 → v9; these
are its oracle.

The v7 and v8 files were captured 2026-09-20, before the renumber.

## What each file is

| File | Format version (verified in the bytes) | Session it came from |
|---|---|---|
| `v8-text-font-wrap-shape.frames.bin` | **8** | text in Liberation Serif, its box dragged narrower, then a 50%-sloppy rectangle |
| `v8-text-font-shape.frames.bin` | **8** | text in Liberation Serif + one rectangle |
| `v8-shape-sloppiness.frames.bin` | **8** | one rectangle re-rendered at 50% sloppiness |
| `v7-text-wrap-shape.frames.bin` | **7** | same script as the v8 capture, on a build that predates the font selector |
| `base-annotations.v8.bin` | **8** (23 B) | the base keyframe's annotation blob, `[8] ++ postcard((texts, shapes, canvas, …))` |
| `base-annotations.v7.bin` | **7** (22 B) | its v7 twin — one byte shorter, which is the ninth tuple element (per-text `font_id`) that v8 appended |
| `base-keyframe-276x276.png` | — | the base keyframe pixels at op 0. Byte-identical across all four captures, so one copy serves them all |
| `v15-text-wrap.frames.bin` (+ `.annotations.bin`) | **15** | a boxed text, then an unboxed label. Engine-written by master `a83c8b70` (generator: `capture-text-align.rs.txt`), not a browser. Its writer could not replay its own box (33a), see the sidecar |
| `v16-text-align.frames.bin` (+ `.annotations.bin`) | **16** | the same session, then Center and Right (ADR-104). Engine-written, same generator |
| `v16-text-in-box.frames.bin` (+ `.annotations.bin`) | **16** | two boxed texts, then Center on the first and Bottom center on the second. Engine-written, generator `capture-text-in-box.rs.txt` |
| `v17-text-border.frames.bin` (+ `.annotations.bin`) | **17** | a stamp with a 3 px border, a white speech bubble, then a 2 px border on the bubble. Engine-written, generator `capture-text-border.rs.txt` |
| `v18-color-alpha.frames.bin` (+ `.annotations.bin`) | **18** | a text at alpha 128 (add + joined `TextColorAlpha`), a 60% rect stroke, a 50% double arrow, then the rect down to 25% (one `ShapeStrokeAlpha`). Engine-written (ADR-114, generator `capture-color-alpha.rs.txt`); `tests/oplog_v18_color_alpha.rs` |
| `v18-strokes.frames.bin` (+ `.annotations.bin`) | **18** | a Regular Brush stroke across a hard edge, a soft 50% stabilized stroke, an Eraser stroke: three `Op::Stroke`. Engine-written by master `4f1ae868` (v9.98) before `Op::SmartStroke` existed (ADR-116, generator `capture-strokes-v18.rs.txt`); `tests/oplog_v19_smart_stroke.rs` |
| `base-keyframe-strokes-160x120.png` | — | the base keyframe the `v18-strokes` fixture starts from |
| `base-keyframe-320x200.png` | — | the base keyframe those (and the v17/v18 fixtures) start from |
| `v8-archive-edit-record.json` | — | the OTHER persisted copy of the same document (the `image-horse-edits` archive), pixels replaced by byte counts |
| `v8-engine-text-annotations.json` | — | `get_text_annotations()` straight out of the engine, for comparison with the archive record above |

Each `*.frames.bin` has a `*.json` sidecar naming the serving commit, the op
sequence, the chunk boundaries the Dexie writer used, the cursor, and sha256s.

## Provenance

| Capture | Where it came from |
|---|---|
| v8 (three of them) | `https://edit.imagehorse.app`, logged out, shipped defaults, serving commit `34dd0d9` (wasm 814,202 B) |
| v7 | a local production build of `6a3de6be`, the commit before #131, served on its own port (wasm 858,087 B) |

Both were driven through the real UI — import `e2e/fixtures/checker.png`, add
text, drag the box, draw shapes — and then the raw rows were read back out of
IndexedDB. Nothing was hand-assembled.

## Framing

```
frames.bin  :=  ( [u32 LE frame length] [format-version u8] postcard(Op) ) *
annotations :=  [format-version u8] postcard( (texts, shapes, canvas, …) )
```

`oplog_restore(basePng | baseRgba, baseAnnotations, frames, cursor)` is the
entry point these feed. The cursor for each capture is in its sidecar.

## Two things to know before you trust a version number

**1. The version byte is in the FRAME, and nowhere else.** Do not read the
filename, and do not read the Dexie record either:

```
oplogManifests.formatVersion = 1      ← not the op format version
opLogs[].formatVersion       = 1      ← not the op format version
frame bytes                  = 8      ← the op format version
```

`lib/dexie/db.ts` documents that field as "Engine op-encoding version
(`OP_FORMAT_VERSION` at write time)". It is not, and never has been:
`lib/oplogPersistence.ts` writes the literal `1` at both sites and the restore
path rejects anything that is not `1`. The `1` is a container version. Every
capture here — v7 and v8 alike — carries `formatVersion: 1` in its manifest.

The practical consequence for the v9 work: **"fixing" the JS to write the real
`OP_FORMAT_VERSION` there would make every log already on a user's disk fail
the `!== 1` check and be discarded.** Version discrimination happens inside the
engine (`decode_op` accepts `2..=OP_FORMAT_VERSION`), not in the JS.

**2. Verify, don't assume.** Confirming a fixture's version is three lines:

```js
const b = readFileSync("v8-text-font-wrap-shape.frames.bin");
const len = b.readUInt32LE(0);      // first frame length
console.log(b[4]);                  // → 8, the version byte
```

This is how the first v7 capture attempt was caught: the preview server lost a
port race, the capture ran against somebody else's v8 build, and the bytes said
`8` while the folder said v7.

## Which tests read them

| Fixtures | Test |
|---|---|
| v7, v8 | `tests/oplog_v7_v8_fixture_resume.rs`, `tests/oplog_v8_text_settings_replay.rs` |
| v13 | `tests/oplog_v13_fixture_resume.rs` |
| v15, v16 | `tests/oplog_v16_text_align.rs` |
| v17 | `tests/oplog_v17_text_border.rs` |
| v18 | `tests/oplog_v18_color_alpha.rs`, `tests/oplog_v19_smart_stroke.rs` |

## v13 preset (2026-10-17)

`v13-preset.frames.bin`, `v13-preset.annotations.bin` and `v13-preset.base.png`
were read from IndexedDB after importing `checker.png` and clicking Vivid on
production master `d486fd4b`. The sidecar records SHA-256 hashes and the browser's
composite hash. `tests/oplog_v13_fixture_resume.rs` verifies that v14 still opens
these bytes, undoes/redoes the preset, and can continue with Adjustments.

The capture recipe is `capture-v13.spec.ts`, run from the repository root with
`pnpm exec playwright test --config tests/fixtures/oplog/capture-v13.config.ts`.
It deliberately checks for v13 bytes and must not be used to overwrite this
historical fixture after production advances.
