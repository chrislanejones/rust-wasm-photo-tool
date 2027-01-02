// Resize & Compress's quick values, in one place: the preset circles over the
// Scale and Quality tracks, the Scale × Quality grid, and anything else that
// offers "the usual qualities" read these.

/** Scale's quick values, percent of the photo's size. */
export const SCALE_PRESETS = [10, 25, 50, 75, 100] as const;

/** Quality's quick values. 100 is not among them: it is typed or dragged. */
export const QUALITY_PRESETS = [50, 70, 80, 90] as const;

/** The grid's rows. 10% stays a Sliders value: at that size quality hardly
 *  shows, and a fifth row costs the room that lets the grid fit. */
export const GRID_SCALES: readonly number[] = SCALE_PRESETS.filter((s) => s >= 25);

/** Both sides at `percent`, each rounded on its own and never under 1 px:
 *  exactly what the Scale slider writes. */
export function scaledSize(width: number, height: number, percent: number): { w: number; h: number } {
  return {
    w: Math.max(1, Math.round((width * percent) / 100)),
    h: Math.max(1, Math.round((height * percent) / 100)),
  };
}
