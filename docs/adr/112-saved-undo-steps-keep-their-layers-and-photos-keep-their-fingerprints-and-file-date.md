# ADR-112: Saved undo steps keep their layers, and photos keep their fingerprints and file date
Date: 2026-11-28   Status: **Proposed**, Chris decides (`adr/112-stored-fields`, carried by `feat/243-archive-keeps-shapes`)   Relates to: ADR-031, ADR-060, ADR-086, ADR-088, ADR-093, ticket #243

## Context

Ticket #243 is four parked bugs that each wait on a stored field:

| Bug (PARKING_LOT) | Where it lives |
|---|---|
| The saved undo steps (`SnapEntry`) keep pixels and texts but **no shapes**, and restored texts get **fresh ids**. `e2e/text-placement-undo.spec.ts` case 4 is a `test.fixme` for it | the saved edit: `lib/editPersistence.ts` (local) and `lib/editArchive.ts` (cloud) |
| After an op-log resume, the next saved edit has **no undo history** (qc-1113 Q2d/Q2e) | the same record, filled from `capture_state` |
| Duplicate fingerprints aren't saved, and an edited photo stops matching its original | `features/gallery/photoFingerprints.ts` |
| `{date}` loses the file's date after a reload | `lib/photoNameFacts.ts` |

ADR-093 (draft, 10-25) already described the first one exactly, so this ADR
does not repeat its reading of the code. The short version, re-checked this
morning on `6440463`:

- A saved step is ONE PNG of the **composite** (`Snapshot::encoded_png`), with
  shapes and texts already baked into the pixels, plus the active layer's text
  list. `inject_undo_snapshot` rebuilds a single layer from that PNG; shapes are
  never pushed back. One fallback undo after a reload turns shapes into ink.
- After `oplog_restore` the engine's snapshot stacks are **empty on purpose**
  (`hist.clear()`, `src/lib.rs`); the log holds the history and undo walks it.
  `capture_state` reads the snapshot stacks, so the next save writes
  `undo_count = 0`. Retire the log and the reload has nothing to undo.
- There are **two** copies of a saved edit. Local: a structured-clone
  `SavedEdit` in the raw IndexedDB store `image-horse-edits`. Cloud: the binary
  archive, `editArchive.ts` **version 6**. The local one has no version number.

The shapes are not missing from the engine: every `Snapshot` holds the whole
layer stack, overlays included (`src/history.rs`). They are lost in transport,
because `capture_state` flattens each step before the JS sees it.

## Decision

### 1. The archive record: v6 + a trailer now, version 7 later, and each step carries its layers

**What the writer writes first: version 6 plus a trailer** (ADR-093's 1b,
taken 11-28 night, see §4). The v6 body is unchanged, byte for byte, and the
section table below comes after it, behind its own magic word:

```text
  magic(4) version(4)=6 canvas_w(4) canvas_h(4)
  … the v6 body, byte for byte …
  trailer_magic(4)="IHTX" compat(4)=7
  section_count(4) { tag(4) len(4) bytes(len) } × N
```

v9.84's reader stops after the v6 qualities and never looks at what follows,
so it reads this archive as a plain v6 one: composite, texts, shapes, the live
layer stack, flattened undo. A reader that knows the trailer checks the magic;
anything else after a v6 body is ignored (one diagnostics line), and a trailer
whose `compat` is newer than the reader reads as plain v6, not as "newer",
because the body is still fully readable.

**Version 7, written later.** The same section table straight after the
body, with `compat` moved into the header. The reader for it ships now and is
tested on bytes in that layout; nothing writes it until `WRITE_VERSION` in
`editArchive.ts` changes from 6 to 7. That switch waits until rolling back
past this build is no longer a real option (one or two releases after it).
The v7 layout:

```text
  magic(4) version(4)=7 compat(4)=7 canvas_w(4) canvas_h(4)
  … the v6 body, byte for byte (canvas, undo/redo steps with label, composite
    PNG and text JSON, live texts, live shapes, layer stack, active id,
    qualities) …
  section_count(4) { tag(4) len(4) bytes(len) } × N
```

Both define one section, **`STEP`**:

```text
  pool_count(4) { png } × P                 -- each distinct layer PNG once
  for each undo step, then each redo step:
    layer_count(4)                          -- 0 = this step carries no layers
    { id(4) name visible(4) opacity(f64) png_ref(4) texts_json shapes_json } × n
    active_layer_id(4)
```

`png_ref` indexes the pool. Each step's layers use **the same encoding as the
live layer stack** (`PersistedLayer`: pixels as PNG, texts as
`annotations_to_json`, shapes as `shapes_to_json`, the op log's and the layer
JSON's existing encodings). There is no third one.

**The local record** gets the same data as optional fields:
`SnapEntry.layers?: PersistedLayer[]`, `SnapEntry.activeLayerId?: number`, and
`SavedEdit.archiveVersion?: 7`. A step layer whose pixels are the same as
another step's (a shape edit does not change the pixels under it) is the
**same `Uint8Array` object**, and structured clone stores a shared object once,
so the local copy dedups for free. Optional and not indexed: **no Dexie
`.version()` bump** (the store isn't Dexie at all), the reasoning `font_id`
states in `editPersistence.ts`.

The composite PNG stays on every step. It costs bytes, and it is what keeps an
older build able to read a newer **local** record (see 4).

**Stable text ids.** `annotations_to_json` already writes each text's `id`. On a
v7 restore that id is kept (`set_text_restore_id`, then
`restore_text_annotation`); `next_text_id` moves past the largest id seen, so a
new text never collides. Shapes still get fresh ids (nothing keys on a shape id
across a reload; case 4 compares objects, not ids).

**The transport frame** (`capture_state`, Rust) goes **v2 → v3**: the same
`STEP` data, appended. It is transport only; the JS still owns what lands on
disk (ADR-024). A layer's PNG is encoded once per distinct pixels: each
snapshot caches its layers' pixel prints, and the engine keeps the encoded
PNGs between saves the way `SavePngs` already does for the live layers. A step
whose single layer has no overlays reuses its own composite PNG
(`png_ref = u32::MAX`), because the two are the same pixels.

**Restore** (`useEngineCore.loadFromSaved`). An archive that carries step
layers rebuilds each step as a real document (`begin_layer_restore_keep_history`,
the layers, `finish_layer_restore`), then moves it into history
(`stash_live_as_snapshot`), oldest first, and builds the live document last.
An archive without step layers takes **today's path, unchanged**.

### 2. Undo after an op-log resume: rebuilt from the log at write time

When the op log is the source (resumed, in scope, not broken) and it holds
gestures older than the oldest snapshot, `capture_state` replays the log once,
forward from its base, and writes a step for each of those gestures: the
document before it, labelled with its name. The same for redo past the cursor
when the redo stack is empty. Rebuilt **at write time**, not carried and not at
resume: resume behavior, undo and the History panel stay exactly as they are
today, and the archive gets what the log knew.

**Cap.** The rebuilt steps share the **512 MB** undo budget (`max_bytes`,
ADR-086) with the snapshots the engine already holds, counted the same way
(`Snapshot::bytes`), and the step cap (`max_history`). Newest steps are kept;
the oldest go first. A restore pushes through the same trim, so a reload
cannot hold more than a live session could.

**Cost.** A save rebuilds those steps once, then reuses them (keyed by the
log's id, generation and op position) until the log changes. The measured
numbers are in "Measured" below.

### 3. Reading old archives

| Record | Read as |
|---|---|
| Cloud v1–v6, no trailer | Exactly as today: flattened steps, texts only, fresh ids. `decodeArchive` is the v6 reader with a tail added after it |
| Local, no `archiveVersion` | Exactly as today, through the old restore path |
| Cloud v6 with a trailer (this build's) | Real layers per step, text ids kept |
| Cloud v6 with bytes after the body that aren't a trailer | Plain v6, one diagnostics line |
| Either, v7 | Real layers per step, text ids kept |

An old record is **never rewritten in place**. It turns into v7 only when the
next normal save happens to write the photo.

### 4. An older build meeting newer data

| What the old build has | What it does |
|---|---|
| v9.84 (or older) reading a **v6 + trailer** cloud archive (what this build writes) | Works: it reads the v6 body and stops. The photo opens with its edit, and undo is today's flattened undo |
| v9.84 (or older) reading a **v7** cloud archive (once the writer switches) | Throws "Unknown archive version", logs "Cloud archive for this photo could not be read", and falls back to the local copy. On a device with no local copy, **the photo opens with no edit** |
| v9.84 reading a **local** record from this build | Works: it reads the composite PNG and text list it always read and ignores the new fields. Undo is today's flattened undo |
| v9.84 reading a future **v8+** cloud archive | If its `compat` word is 7 or lower, v9.84 reads what it knows and skips unknown sections. Otherwise `readArchive` returns `{ kind: "newer", version }` (no throw), the app logs "made by a newer version of Image Horse", and falls back to the local copy, changing nothing |

**Why the trailer first: a rollback is the bigger case.** The draft framed
row 2 as an old tab on a second device. The likelier way to meet it is our
own rollback: if the release with this ADR goes wrong, the fix is Vercel's
instant rollback to v9.84, and with a v7 writer every photo saved to the
cloud in between would open with **no edit** on any device without a local
copy (a new browser, a cleared one, a phone). With the trailer, the
rolled-back build opens those photos with their edit and today's flattened
undo. The check is a test, not a hope: `editArchive.rollback.test.ts` hands
this encoder's output to v9.84's reader, vendored verbatim from `8d48560`,
and `e2e/archive/rollback-drill.spec.ts` reopens a saved photo in v9.84's own
build.

What the trailer costs: 8 bytes, and one more layout to read for as long as
archives written now exist (forever, since they are user data). What it
doesn't change: the `compat` word, the section table, `STEP`, the reserved
`BRCH`, the local record, the restore path. Switching to v7 later is the one
line in `editArchive.ts`; it drops nothing, it only moves `compat` into the
header. Chris decides (Morning, 11-29): keep the trailer (recommended) or
take v7 now.

### 5. Photo fields

On `PhotoEntry`, the gallery manifest row (`image-horse-gallery`, a plain
structured-clone store, not Dexie):

| Field | Written | Read by |
|---|---|---|
| `fingerprintOriginal?: Fingerprint` | **once**, at import, from the first thumbnail | Find duplicates |
| `fingerprintCurrent?: Fingerprint` | every time the thumbnail is rewritten (an edit, crop, resize, Paste look), beside it | Find duplicates; skips the engine call on gallery open when it is still current |
| `fileDate?: number` | at import: the `File.lastModified` | `{date}` when there is no EXIF date |

All optional, not indexed, **no Dexie bump** (Dexie stays at `.version(2)`,
IDB version 20). A match between two photos is the closer of
{original, current} × {original, current}, with the limits the 11-23 day log
set (6 bits straight, 5 through a turn).

### 6. Older photos

No backfill. A photo saved before this has no `fingerprintOriginal`; the first
time it is hashed, its **current** fingerprint is stored as its original too.
That cannot recover a pre-edit original: a photo edited before v9.84 matches
its original only as well as it does today. A photo with no `fileDate` uses
today's `{date}` (the EXIF date, else today).

### 7. What Time Machine (ADR-113) adds later

History forks (ADR-086) keep abandoned timelines as `Branch { fork_node, steps }`,
in memory only. To save them without redesigning this record:

- A **`BRCH`** section, next to `STEP`, using the same pool and the same per-step
  layer encoding: `branch_count { id, label, fork_ref, step_count, steps… }`.
- `fork_ref` names a step by **position in this archive** (undo index, redo
  index or "the live document"), not by `Snapshot::node`, which is per
  session.
- A writer that adds `BRCH` and nothing else writes `version 8, compat 7`, so
  this build still reads the archive and drops only the branches (they are
  evicted first anyway, ADR-086). While the writer is still on the v6
  trailer, `BRCH` goes in the trailer's table with the trailer's `compat` left
  at 7: v9.84 then reads the body, this build skips `BRCH`
  (`editArchive.rollback.test.ts` pins that).
- Locally: `SavedEdit.branches?`, same shape as the section.

Nothing in v7 writes or reads `BRCH`; the section table is what reserves it.

## Tests (red first)

| Test | Red on master because |
|---|---|
| e2e `text-placement-undo.spec.ts:308` case 4, `fixme` → `test`: log forced broken, reload, two undos, no object lost | saved steps have no shapes |
| e2e: shape + text, op-log resume, save, retire the log, reload: undo count > 0, and the shape comes back on undo (qc-1113 Q2d/Q2e path) | undo is 0 |
| unit `editArchive.test.ts`: a step with 2 shapes, a callout and a boxed text round-trips identical, text ids the same | no shapes field; ids regenerate |
| unit: archives written by **master's encoder** (checked in as fixtures) decode with the v7 reader | can't be red (the reader only grows); kept as a guard, and said so |
| unit: a v8 archive with `compat` 8 → `{ kind: "newer" }`, no throw, input unchanged | master throws a generic "Unknown archive version" |
| unit `editArchive.rollback.test.ts`: **v9.84's reader** (vendored verbatim, hash-checked) decodes this encoder's output: composite, texts, shapes and live layers identical, undo flattened, no throw | on the v7 writer, v9.84 throws "Unknown archive version" |
| unit: a damaged trailer magic reads as plain v6 with one log line; a trailer needing a newer reader reads as plain v6; an unknown `BRCH` in the trailer is skipped | new path |
| unit: the v7 layout reads back exactly what the trailer reads | guard for the later switch |
| e2e `e2e/archive/rollback-drill.spec.ts` (by hand, needs v9.84's build): save in this build, reopen in v9.84 from the archive only → the photo opens with its edit | on the v7 writer the same drill opens with no edit |
| Rust: the capture's rebuilt steps respect the undo budget, oldest first out | new path |
| Rust: `capture_state` v3 carries each step's shapes, and step pixels are pooled | v2 has no step layers |
| PR B: `{date}` after reload; edited photo still groups with its original; old photos open and hash once; fingerprints not recomputed when stored; Dexie still v20 | see PR B |

## Measured (11-28, cloud box, 4 cores, release wasm under Node 22)

`capture_state` on a 2078 × 2078 photo (the size `strokeGate.ts` uses), master
`6440463` against `feat/243-archive-keeps-shapes`. "First save" encodes every
step; "next save" is the same document saved again (everything cached).

| Document | Frame bytes | First save | Next save |
|---|---|---|---|
| 10 shapes | 66,675,747 → 66,693,705 (**+0.03%**) | 1,225 → 1,307 ms | 84 → 83 ms |
| 5 brush strokes | 38,650,580 → 38,650,854 (+274 B) | 621 → 666 ms | 48 → 50 ms |
| 5 shapes, then 5 strokes | 66,197,447 → 93,965,853 (**+42%**) | 1,222 → 1,778 ms (**+46%**) | 91 → 127 ms |

What the three rows say:

- **Shape and text edits cost nothing extra.** A shape edit doesn't change the
  layer's pixels, so all ten steps name ONE pooled PNG, and that PNG is the live
  layer's, already in the frame (`POOL_LIVE_LAYER`).
- **Pixel edits on a layer with no overlays cost nothing extra.** The step's
  composite IS its layer, so the step names its own composite
  (`SAME_AS_COMPOSITE`) and nothing is encoded twice.
- **The cost is pixel edits made while overlays are on the layer**: each such
  step carries its raw layer beside its composite. That is the row ADR-093's
  pre-mortem was about, measured: +42% bytes, +46% on a cold save, +36 ms on a
  warm one, at 2078². The local record pays it in IndexedDB bytes; structured
  clone stores a pooled PNG once, so shape-only history adds nothing there
  either.

**Engine size:** 980,598 → 1,005,963 B (**+25,365 B**). Of that, the log
rebuild (§2) is 17,008 B (measured by building with it switched off: 988,955 B)
and the STEP trailer, `stash_live_as_snapshot`, `begin_layer_restore_keep_history`
and `set_text_restore_id` the other 8,357 B. Keeping the three rebuild helpers
out of line saved 30 B, so it wasn't kept. The deploy sentinel has a floor
(800,000 B) and no ceiling, so nothing trips.

### Measured, 11-28 night: the two numbers that were missing

Local box (WSL2, 12 GB), release wasm under Node 24, through
`app/src/lib/editArchive.bench.test.ts` (skipped unless `BENCH_ARCHIVE` is
set; the header says how to run it). One fresh wasm instance per run. The
photo is 2078² of smooth color with grain, so its PNG is 4.2 MB, photo-sized.
"v9.84" is master `8d48560`'s engine (`bf-525/pkg`, 980,450 B); "this" is
`feat/243-trailer` (1,005,815 B). The trailer changes nothing in the engine,
so these numbers are PR A's too. Every run was done twice; the spread is
under 2%.

**A save straight after an op-log resume** (10 shapes then 10 brush strokes,
one layer: the log restored into a fresh engine, then `capture_state`):

| | v9.84 | this |
|---|---|---|
| First save after the resume | 168 ms | **4,839 ms** |
| Next save | 28 ms | 190 ms |
| Frame bytes | 12,678,353 (no steps: the §2 bug) | 221,145,566 |
| wasm memory after the first save | 180 MB | **1,284 MB** |

For scale, the same document saved live (no resume):

| | v9.84 | this |
|---|---|---|
| First save | 1,907 ms | 2,975 ms (+56%) |
| Frame bytes | 148,076,335 | 221,145,566 (+49%) |
| wasm memory after it | 967 MB | 1,475 MB (+52%) |

**Memory after restoring a 4-layer document** (20 steps across the four
layers, shapes and strokes alternating; the 512 MB budget keeps **7**):

| | v9.84's restore (flattened steps) | this build's restore (steps keep layers) |
|---|---|---|
| wasm memory, peak | 244 MB | **607 MB (×2.5)** |
| Process RSS after | 645–663 MB | 991 MB |
| Restore time (Node, JS PNG decoder: compare, don't quote) | 2.9 s | 7.3 s |

wasm linear memory never shrinks, so for the tab the peak IS the settled
number. The ×2.5 is the design, not a leak: a flattened step holds one
2078² buffer (17 MB), a step that keeps its layers holds four (69 MB), and the
budget stops both at 512 MB of history; the rest is the restore's decode
buffers.

What the numbers say:

- **The first save after an op-log resume is ~4.8 s and lifts the tab to
  1.3 GB.** That is the §2 rebuild: it replays the log and encodes a PNG per
  rebuilt step, all at once, on the first save. It is over the 2 s line the
  night plan set, and it lands on the autosave after every resume of a big
  photo with pixel edits. `strokeGate.ts` keeps it off a stroke, but the save
  itself is that long.
- **A restore of a multi-layer document holds ~2.5× the memory** of today's,
  for the same 7 steps.
- A live save costs about half again what it did (time, bytes, memory).

**Can the strokes-after-shapes cost be cut by pooling?** (the +42% row, 11-28
night). Checked, no: the pool already dedupes ACROSS steps, not only within
one. On one layer of four (the photo, two layers with a stroke each, then
10 shapes and 10 strokes on layer 2; the budget keeps 7 steps), the frame is
57,220,199 B on v9.84 and 59,172,972 B here (**+3.4%**), first save 1,165 →
1,402 ms: the untouched layers are one pooled PNG each, and the edited layer
is mostly transparent, so its PNGs are small. The +42% is the case where the
strokes land on the PHOTO layer that also carries the shapes: every such step
has its own raw layer, which is genuinely different pixels from the step
before it, so there is nothing byte-identical to point at. Cutting it would
mean dropping the step's composite (what v9.84 reads, so not while the
trailer is the rollback guarantee) or storing the raw layer as a diff against
the previous step's (a new encoding; not tonight). `BENCH_ARCHIVE=frame4`
measures it.

## Consequences

+ A fallback undo after a reload gives back real shapes and layers, on every
  path, not only when the log survived. Case 4 comes off `fixme`.
+ An archive written after an op-log resume keeps its undo history.
+ Text ids survive a reload.
+ Find duplicates survives edits and reloads; `{date}` survives a reload.
- Saves are bigger: a step that changed pixels and has overlays stores its
  layer PNG beside its composite PNG.
- A save after an op-log resume rebuilds older steps once (cached after):
  **4.8 s and 1.3 GB of wasm memory** at 2078² with 20 pixel and shape steps,
  against 0.17 s and 180 MB today (Measured, 11-28 night). Over the 2 s line.
- A restore of a 4-layer document peaks at **2.5×** today's wasm memory
  (607 MB vs 244 MB for the same 7 steps), and wasm memory never shrinks.
- Two archive layouts to read for good (v6 + trailer, and v7 once the writer
  switches). v9.84 and older read the trailer as plain v6; they can't read v7
  (section 4, row 2), which is why v7 waits.
- One more restore path (`stash_live_as_snapshot`) to keep tested at v1–v7.

## Pre-mortem

It is six months later and this was a mistake. Most likely: the extra layer PNG
per step made saves slow on big multi-layer photos, and strokes lagged behind
autosave (`strokeGate.ts`). Second: a v9.83 tab left open on a second machine
opened a photo with no edit, the user re-edited it there, and the older save
won. Early warning sign: capture bytes per save on the `strokeGate.ts` 2078²
test doc up by more than one layer PNG per changed step, or "Cloud archive for
this photo could not be read" in a Diagnostics report after v9.84.
