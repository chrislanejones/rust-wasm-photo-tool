// Where the desktop Gallery's Previous / Next pair goes (PhotoNav.tsx). Pure
// geometry in window px, so the rule is testable without a browser.
//
//   gutter  one arrow at each side of the stage, on its middle line
//   below   both round "5 of 9", under the photo
//   bar     in the Gallery's own count area: always there, never on the photo
//
// STEADY BY RULE. The gutters and the room underneath are judged against EVERY
// photo in the gallery at Fit, not just the open one. Judged one photo at a
// time, a set that mixes portrait and landscape would move the arrows from
// under the pointer on every other click. The open canvas is checked as it is
// drawn too, so zooming or panning into the arrows' room moves them out.

export interface NavBox {
  l: number;
  t: number;
  r: number;
  b: number;
}

/** Touch-size targets on the stage. */
export const NAV_SIZE = 44;
/** Stage edge to arrow. */
const EDGE = 8;
/** Arrow to photo, both on the sides and underneath. With EDGE, a 3:2 photo at
 *  1440×900 beside one sidebar leaves 62px a side: 60 are needed. */
const CLEAR = 8;
/** The "5 of 9" cluster: two arrows, two 8px gaps and the readout. */
const CLUSTER_W = 2 * NAV_SIZE + 2 * 8 + 64;

export type NavPlacement =
  | { mode: "gutter"; prevX: number; nextX: number; y: number }
  | { mode: "below"; x: number; y: number; width: number }
  | { mode: "bar" };

export interface NavStage {
  /** The part of the stage no panel covers. */
  free: NavBox;
  /** The canvas's Fit box: photos are centered in it and never enlarged. */
  fit: NavBox;
  photos: readonly { w: number; h: number }[];
  /** The canvas as drawn right now, zoom and pan included. */
  canvas: NavBox | null;
  /** Thickness of the rulers along the photo's left and top edges; 0 when off. */
  rulers?: number;
  /** Something else on the stage that takes a press there: edit handles, an
   *  action bar. */
  blocked?: (box: NavBox) => boolean;
}

const hits = (a: NavBox, b: NavBox) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const grow = (b: NavBox, by: number): NavBox => ({ l: b.l - by, t: b.t - by, r: b.r + by, b: b.b + by });

export function placePhotoNav({ free, fit, photos, canvas, rulers = 0, blocked }: NavStage): NavPlacement {
  const fitW = fit.r - fit.l;
  const fitH = fit.b - fit.t;
  if (fitW <= 0 || fitH <= 0) return { mode: "bar" };
  const cx = (fit.l + fit.r) / 2;
  const cy = (fit.t + fit.b) / 2;
  let halfW = 0;
  let halfH = 0;
  for (const { w, h } of photos) {
    if (!(w > 0 && h > 0)) continue;
    const s = Math.min(1, fitW / w, fitH / h);
    halfW = Math.max(halfW, (w * s) / 2);
    halfH = Math.max(halfH, (h * s) / 2);
  }
  // The rulers are part of the photo here, for every photo alike.
  const ruled = (b: NavBox): NavBox => ({ ...b, l: b.l - rulers, t: b.t - rulers });
  const everyPhoto = ruled({ l: cx - halfW, r: cx + halfW, t: cy - halfH, b: cy + halfH });
  const drawn = canvas && ruled(canvas);
  const clear = (box: NavBox) => {
    const room = grow(box, CLEAR);
    return (
      box.l >= free.l && box.r <= free.r && box.t >= free.t && box.b <= free.b &&
      !hits(room, everyPhoto) &&
      !(drawn && hits(room, drawn)) &&
      !blocked?.(box)
    );
  };

  const y = Math.round(cy - NAV_SIZE / 2);
  const prevX = Math.round(free.l + EDGE);
  const nextX = Math.round(free.r - EDGE - NAV_SIZE);
  const at = (x: number): NavBox => ({ l: x, t: y, r: x + NAV_SIZE, b: y + NAV_SIZE });
  if (clear(at(prevX)) && clear(at(nextX))) return { mode: "gutter", prevX, nextX, y };

  const x = Math.round(cx - CLUSTER_W / 2);
  const top = Math.round(free.b - EDGE - NAV_SIZE);
  if (clear({ l: x, t: top, r: x + CLUSTER_W, b: top + NAV_SIZE })) {
    return { mode: "below", x, y: top, width: CLUSTER_W };
  }
  return { mode: "bar" };
}
