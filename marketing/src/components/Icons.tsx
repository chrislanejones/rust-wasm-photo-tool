// The site's icons, in one place.
//
// Inlined as components rather than pulled from an icon package: there are a
// handful, they never change, and a dependency to draw a few paths is a
// dependency to keep patched forever.

interface IconProps {
  size?: number;
  className?: string;
}

/** Line icons share these — stroke-based, currentColor, no fill. */
const line = (size: number) => ({
  viewBox: "0 0 24 24",
  width: size,
  height: size,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export function SearchIcon({ size = 18 }: IconProps) {
  return (
    <svg {...line(size)}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function DownloadIcon({ size = 18 }: IconProps) {
  return (
    <svg {...line(size)}>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}
