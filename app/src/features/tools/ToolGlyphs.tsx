import type { ReactNode, SVGProps } from "react";

type GlyphProps = SVGProps<SVGSVGElement>;

function Glyph({ children, ...props }: GlyphProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

// The five parent tools share an open, drafted-line style: spacious silhouettes
// that remain distinct at the small size of the group rail.
export function EnhanceGroupGlyph(props: GlyphProps) {
  return <Glyph {...props}><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h7A2.5 2.5 0 0 1 16 6.5v1" /><path d="M8 9h9.5A2.5 2.5 0 0 1 20 11.5v6a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 8 17.5z" /><path d="m17.5 3 .7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7z" /><path d="m5 15 .45 1.3 1.3.45-1.3.45L5 18.5l-.45-1.3-1.3-.45 1.3-.45z" /></Glyph>;
}

export function SelectGroupGlyph(props: GlyphProps) {
  return <Glyph {...props}><path d="M18.8 5.6c2.1 3.5.3 9.5-3.8 13-3.5 3-8.2 2.2-10.5-.8-2.4-3.1-1.6-7.4 1.8-10.3 3.7-3.1 9.8-4.7 12.5-1.9Z" /><path d="m8.2 15.9 2.4-6.1 4.8 4.4z" /><path d="m10.6 9.8 1.5 4.1" /></Glyph>;
}

export function CreateGroupGlyph(props: GlyphProps) {
  return <Glyph {...props}><path d="M12 3.3 14 9l5.7 2-5.7 2-2 5.7-2-5.7-5.7-2L10 9z" /><path d="m19 15 .9 2.1 2.1.9-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" /><path d="m5 3 .7 1.7L7.5 5.5l-1.8.7L5 8l-.7-1.8-1.8-.7 1.8-.8z" /></Glyph>;
}

export function EditGroupGlyph(props: GlyphProps) {
  return <Glyph {...props}><path d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4" /><path d="M8 16.5 16.5 8l2 2-8.5 8.5-3 .8z" /><path d="m15.5 9 2 2" /></Glyph>;
}

export function BatchGroupGlyph(props: GlyphProps) {
  return <Glyph {...props}><rect x="5" y="7" width="12" height="13" rx="2" /><path d="M8 4h10a2 2 0 0 1 2 2v11" /><path d="M8.5 16l3-3 2.2 2 2.3-2.5" /><circle cx="9.5" cy="10.5" r="1" /></Glyph>;
}

// Enhance gets a contrasting, compact instrument-panel style: solid anchors
// and cut-through controls make the five adjustment actions easy to scan.
export function ResizeEnhanceGlyph(props: GlyphProps) {
  return <Glyph {...props} strokeWidth="1.7"><path d="M8 3H4v4M16 3h4v4M4 17v4h4M20 17v4h-4" /><path d="M8 5 5 8m11-3 3 3M5 16l3 3m11-3-3 3" /><path d="M9 12h6" /></Glyph>;
}

export function AdjustmentsEnhanceGlyph(props: GlyphProps) {
  return <Glyph {...props} strokeWidth="1.65"><path d="M4 6h16M4 12h16M4 18h16" /><rect x="8" y="4" width="3" height="4" rx="1" fill="currentColor" stroke="none" /><rect x="14" y="10" width="3" height="4" rx="1" fill="currentColor" stroke="none" /><rect x="6" y="16" width="3" height="4" rx="1" fill="currentColor" stroke="none" /></Glyph>;
}

export function LevelsEnhanceGlyph(props: GlyphProps) {
  return <Glyph {...props} strokeWidth="1.6"><path d="M4 19V5M4 19h16" /><path d="M6.5 17v-3M10 17V9M13.5 17v-6M17 17V7M20 17v-2" /><path d="M5.5 15.5c2-5 3.5-7 6-7s3.4 3 6 1.2S19 7 20 6" strokeWidth="1.3" /></Glyph>;
}

export function PresetsEnhanceGlyph(props: GlyphProps) {
  return <Glyph {...props} strokeWidth="1.7"><rect x="4" y="7" width="12" height="13" rx="2" /><path d="M8 4h9a2 2 0 0 1 2 2v10" /><path d="m10 15 2-3 1.5 2 1.5-1.5 2 3.5z" /><path d="m18.5 3 .55 1.45L20.5 5l-1.45.55L18.5 7l-.55-1.45L16.5 5l1.45-.55z" /></Glyph>;
}

export function AIEnhanceGlyph(props: GlyphProps) {
  return <Glyph {...props} strokeWidth="1.7"><path d="M7 8a5 5 0 0 1 10 0v7a5 5 0 0 1-10 0z" /><path d="M4 11H2.8v3H4m16-3h1.2v3H20" /><path d="M9.5 12h.1m4.8 0h.1M10 16c1.3 1 2.7 1 4 0" /><path d="m18.5 3 .45 1.3 1.3.45-1.3.45-.45 1.3-.45-1.3-1.3-.45 1.3-.45z" /></Glyph>;
}
