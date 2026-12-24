# 24. Remove Without the Static (plan)

[← Time Machine (plan)](23-Time-Machine-Plan.md) · [Contents](README.md) · [Localization (plan) →](25-Localization-Plan.md)

> **Status: planned, not started** (2026-12-18). A task for a Claude Code cloud
> session. The fix lands on the branch this page arrived on,
> `fix/remove-static`.

Chris, 12-18: he selected the background of a pasted card with the Magic Wand,
then with Edge-aware, pressed **Remove**, and both times got gray static, "like
a TV from the 90s". He wants a white background and never wants to see the
static again. He also couldn't tell why **Apply** was gray.

## What to fix

| # | Today | After |
| --- | --- | --- |
| 1 | Remove on a **background** fills it with static | It turns **white** |
| 2 | Remove on an **object** fills it with static | A smooth, believable fill |
| 3 | The fill comes out partly see-through | Solid wherever the photo around it is solid |
| 4 | A big gray **Apply** that looks like it belongs to the whole panel | It says **Apply refine**, and only shows with a selection |

The Magic Eraser brush calls the same engine function, so 1, 2 and 3 fix it too.

## Measured (master `4112c7ae`, 799 × 450 card, native release build)

"Noise" is the mean step between neighboring pixels inside the filled area.

| Selection | Share of photo | Photo edge covered | Noise before | Noise after | Lowest alpha | Time |
| --- | --- | --- | --- | --- | --- | --- |
| Magic Wand, background, tolerance 45 | 78% | **100%** | 0.69 | **6.95** | **16** | 1.03 s |
| Edge-aware, background, 45 / 90 | 76% | **100%** | 0.56 | **6.97** | **151** | 1.19 s |
| Rectangle over the phone | 25% | **0%** | 7.41 | **4.62** | **193** | 0.39 s |
| Rectangle over two text lines | 9% | **0%** | 14.13 | **4.51** | **193** | 0.17 s |

The selection tools did their job. The fill after them is what's broken, and
it's broken for every size tried here, not only for backgrounds.

## Why it happens

**The static.** `src/patchmatch.rs` starts every hole pixel on a random match,
then looks for a better one by comparing the 7 × 7 patch around it.
`patch_distance` compares only known pixels. More than 3 px inside the hole
there are none, so it returns `0.0`, a perfect score. A new match has to beat
that (`d < best_d`), and nothing beats zero. The pixel keeps its random start,
`fill_from_nnf` averages 49 random picks, and that average is the static. The
comment on `patch_distance` says a neighbor's good match spreads inward. It
can't, for the same reason.

ADR-018 planned a multi-resolution pyramid as day 3 to fix this. It was never
built, and v7.46 turned Remove on for everyone without it.

**The see-through fill.** A photo opens with a 10 px transparent margin. Those
pixels count as good source material, so they get averaged into the fill.

**The background.** When the background is the hole, the only source left is
the phone and the text. Even a perfect fill would paint the background with
bits of phone. No fill can be right here, so it needs its own rule.

**Apply.** It belongs to Refine, which cleans up the selection's outline.
Remove runs at once and clears the selection, and that turns Apply gray.

## The work, in order

Red test first each time. One commit per step.

### 1. A background turns white

In `remove_object` (`src/selection.rs`), before the fill:

- Measure how much of the **photo's** edge the selection covers. Use
  `photo_bounds()`, not the document, because of the 10 px margin. Count an
  edge position as covered when any pixel within 4 px of it is selected: the
  wand can leave a thin unselected rim.
- At **60% or more**, it is a background: fill the selection with opaque white
  on the active layer and skip the patch fill. The measured cases sit at 100%
  and 0%.
- Keep it to one undo step, named **Remove Background**.
- Don't extend white into the transparent margin around the photo.

**Delete** stays the way to get a see-through background.

### 2. A fill that isn't static

Finish `src/patchmatch.rs` as ADR-018 planned:

| Part | What it does |
| --- | --- |
| Pyramid | Shrink image and hole until the hole is only a few pixels deep. A small pixel is hole if **any** pixel under it is; average colors from known pixels only |
| Coarsest level | Fill the hole inward from its edge, ring by ring, so every pixel starts with a real color |
| Matching | Compare against the **current estimate** inside the hole, so a patch is never scored on nothing. Source patches still come only from outside the hole |
| Each finer level | Scale the matches up, vote, then match again with a short search |
| Voting | Good matches count more than poor ones; weight color by alpha |
| Transparent pixels | Not source material when the hole sits in an opaque photo. Still allowed when the hole's surroundings are mostly transparent, such as a cut-out on its own layer |

- Work in a box around the hole instead of the whole photo, to keep memory and
  time down.
- Same seed, same pixels: keep it deterministic.
- Don't retry rayon. ADR-018 measured it 8–31× slower.

### 3. The Select panel

`app/src/features/tools/settings/SelectSettings.tsx`:

- The button always reads **Apply refine**.
- With nothing selected, don't show it. The line there reads: "Select something
  to refine it. Delete, Cut and Remove above happen right away, no Apply."
- Remove's tooltip: "Remove: erase the selection and fill it from the rest of
  the photo. A whole background turns white; use Delete to make it
  see-through."
- Update the same claim in the Magic Eraser's lightbulb (`AISettings.tsx`) and
  in `docs/04-Features.md`.

Tests that name the old label: `SelectSettings.states.test.ts` (306, 366, 373).

### 4. The record

Add a dated follow-up to ADR-018: the pyramid is built, why the old kernel made
static, and the background rule. No new ADR.

## Limits

| Rule | Why |
| --- | --- |
| Don't touch `OP_FORMAT_VERSION` | Remove isn't recorded in the op log, so saved photos aren't affected |
| `remove_object()` keeps returning a bool | `lib/patchmatch.ts` and the engine worker depend on it |
| Don't hide or switch off Remove | Chris wants it working |
| Don't raise the noise limit to pass | If a good-looking fill misses it, show the picture in the PR and ask |
| No slower than the table above | Also time a 12 MP photo with a 1,000 × 1,000 hole, before and after |
| Don't put Chris's card in the repo | It's somebody else's artwork. The test draws its own |

## Done means

- The three tests below pass, and the old `patchmatch` tests still pass or are
  replaced by ones that check the same promise.
- One browser test: wand, Remove, background is white, **one** undo brings the
  photo back.
- Before and after pictures in the PR: background, object, text line, and a
  real photo with grass or sky.
- `pnpm gate` is green (this is at least **L2**), with the wasm size before and
  after in the commit.
- Chris looks at the fill on a real photo before it merges. ADR-018 asked for
  that look, and skipping it is how the static shipped.

## Start here

```bash
git fetch origin && git checkout fix/remove-static
bash scripts/cloud-setup.sh
```

Save this as `tests/remove_object_fill.rs`, then run
`cargo test --features tiles,patchmatch --test remove_object_fill`. On
`4112c7ae` all three fail:

| Test | Fails with |
| --- | --- |
| `removing_an_object_leaves_no_static` | noise **4.94**, limit 1.0 |
| `a_fill_in_an_opaque_photo_is_opaque` | alpha **193**, wants 255 |
| `removing_the_background_leaves_white` | `[42, 91, 135, 229]`, wants white |

```rust
//! Remove must never leave static. The card is drawn here: a pale gradient,
//! a dark phone and four text bars, on the default 10 px transparent artboard.
#![cfg(feature = "patchmatch")]

use stamp_tool::{decode_png_to_rgba, ImageHorseTool};

const W: usize = 799;
const H: usize = 450;
const PAD: usize = 10;

fn card() -> Vec<u8> {
    let mut v = Vec::with_capacity(W * H * 4);
    for y in 0..H {
        for x in 0..W {
            let t = 0.6 * x as f64 / W as f64 + 0.4 * y as f64 / H as f64;
            let mix = |a: f64, b: f64| (a + (b - a) * t).round() as u8;
            let within = |x0, y0, x1, y1| x >= x0 && x < x1 && y >= y0 && y < y1;
            let px = if within(80, 50, 260, 395) {
                [70, 140, 195, 255]
            } else if within(70, 40, 270, 405) {
                [20, 22, 26, 255]
            } else if within(320, 130, 690, 170)
                || within(320, 190, 720, 230)
                || within(320, 265, 640, 283)
                || within(320, 303, 720, 321)
            {
                [20, 60, 110, 255]
            } else {
                [mix(245., 200.), mix(248., 220.), mix(252., 236.), 255]
            };
            v.extend_from_slice(&px);
        }
    }
    v
}

fn open() -> ImageHorseTool {
    let mut t = ImageHorseTool::new((W + 2 * PAD) as u32, (H + 2 * PAD) as u32);
    t.load_image_artboard(&card(), W as u32, H as u32, PAD as u32, 0, 0, 0, 0);
    t.recomposite();
    t
}

fn pixels(t: &ImageHorseTool) -> Vec<u8> {
    decode_png_to_rgba(&t.export_png()).expect("own PNG").rgba
}

/// The photo pixel (x, y) in the padded document.
fn at(px: &[u8], x: usize, y: usize) -> [u8; 4] {
    let i = ((y + PAD) * (W + 2 * PAD) + x + PAD) * 4;
    px[i..i + 4].try_into().unwrap()
}

/// Mean step between horizontal neighbors: about 0 for a smooth fill, 5 for static.
fn noise(px: &[u8], x0: usize, y0: usize, x1: usize, y1: usize) -> f64 {
    let (mut sum, mut n) = (0.0, 0.0);
    for y in y0..y1 {
        for x in x0 + 1..x1 {
            let (a, b) = (at(px, x - 1, y), at(px, x, y));
            sum += (0..3).map(|c| a[c].abs_diff(b[c]) as f64).sum::<f64>() / 3.0;
            n += 1.0;
        }
    }
    sum / n
}

#[test]
fn removing_an_object_leaves_no_static() {
    let mut t = open();
    t.rect_select(65.0, 40.0, 300.0, 425.0);
    assert!(t.remove_object());
    let px = pixels(&t);
    let n = noise(&px, 60, 35, 285, 410);
    assert!(n < 1.0, "the fill is static: mean neighbor step {n:.2}");
}

#[test]
fn a_fill_in_an_opaque_photo_is_opaque() {
    let mut t = open();
    t.rect_select(65.0, 40.0, 300.0, 425.0);
    assert!(t.remove_object());
    let px = pixels(&t);
    let low = (30..415)
        .flat_map(|y| (55..290).map(move |x| (x, y)))
        .map(|(x, y)| at(&px, x, y)[3])
        .min()
        .unwrap();
    assert_eq!(low, 255, "the transparent margin leaked into the fill");
}

#[test]
fn removing_the_background_leaves_white() {
    for edge_aware in [false, true] {
        let mut t = open();
        if edge_aware {
            t.magic_wand_select_edges(410.0, 50.0, 45, 90);
        } else {
            t.magic_wand_select(410.0, 50.0, 45);
        }
        assert!(t.remove_object());
        let px = pixels(&t);
        for (x, y) in [(400, 40), (30, 225), (760, 400), (300, 100)] {
            assert_eq!(at(&px, x, y), [255; 4], "({x},{y}) edge_aware={edge_aware}");
        }
        assert_eq!(at(&px, 170, 200), [70, 140, 195, 255], "the phone stays");
    }
}
```

[← Time Machine (plan)](23-Time-Machine-Plan.md) · [Contents](README.md) · [Localization (plan) →](25-Localization-Plan.md)
