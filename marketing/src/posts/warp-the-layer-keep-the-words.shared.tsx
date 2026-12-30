/* FIG 1 — one layer, before and after. The right-hand polygons are the left
 * rectangles pushed through the SAME homography (unit square → the keystone
 * 45,0 155,0 200,130 0,130), computed once and written down, so the figure is
 * the claim rather than a sketch of it. */
export function LayerFigure({ label }: { label: string }) {
  const frame = "var(--color-rule-strong)";
  const ink = "var(--color-accent)";
  return (
    <svg
      viewBox="0 0 470 150"
      role="img"
      aria-label={label}
      style={{ width: "100%", height: "auto" }}
    >
      <g transform="translate(10,10)" fill="none" strokeWidth="1.5">
        <rect x="0" y="0" width="200" height="130" stroke={frame} />
        <path d="M66.7 0V130M133.3 0V130M0 43.3H200M0 86.7H200" stroke={frame} strokeDasharray="3 4" />
        <rect x="18" y="18" width="100" height="34" stroke={ink} />
        <text x="24" y="42" fill="currentColor" stroke="none" fontSize="20" fontFamily="inherit" fontWeight="700">
          SALE
        </text>
        <rect x="122" y="64" width="54" height="48" stroke={ink} />
      </g>
      <path d="M222 75h22m-6-6 6 6-6 6" stroke="currentColor" fill="none" strokeWidth="1.5" />
      <g transform="translate(258,10)" fill="none" strokeWidth="1.5">
        <polygon points="45,0 155,0 200,130 0,130" stroke={frame} />
        <path d="M81.7 0 66.7 130M118.3 0 133.3 130M35.3 28 164.7 28M21.4 68.1 178.6 68.1" stroke={frame} strokeDasharray="3 4" />
        <polygon points="51.9,10.6 110.6,10.6 112.1,34.9 45.0,34.9" stroke={ink} />
        {/* Fitted to the warped baseline (50.7 → 107.8 at y 28.5). */}
        <text x="51" y="29" textLength="57" lengthAdjust="spacingAndGlyphs" fill="currentColor" stroke="none" fontSize="16" fontFamily="inherit" fontWeight="700">
          SALE
        </text>
        <polygon points="115.5,45.2 153.7,45.2 168.3,100.6 119.8,100.6" stroke={ink} />
      </g>
    </svg>
  );
}
