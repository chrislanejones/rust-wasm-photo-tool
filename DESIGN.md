# Image Horse design context

The editor preserves its existing light warm-paper and dark earth-tone themes. app/src/styles.css is the source of truth for colors, fonts, radii, elevation, motion, and stacking. docs/06.1-UI-Consistency.md defines the measured vocabulary; docs/06.3-UI-Exceptions.md records exceptions.

Typography uses DM Sans for interface text and JetBrains Mono for numeric or code-like readouts. Interface sizes are text-2xs, text-xs, and text-sm. Spacing uses 0, 0.5, 1, 1.5, 2, 3, 4, 6, and 8 Tailwind units. Radius classes are rounded-sm, rounded-md, rounded-lg, and rounded-full.

Reuse components/ui primitives: Button, IconButton, ToolButtonGroup, ToggleButtonGroup, Tooltip, Dialog, ControlRow, StatusMark, AsyncStatus, and Skeleton. Theme token classes and --z-* tokens determine color and stacking. Loading cues use existing delayed conventions and preserve layout. State feedback is functional, never decorative. A mode that changes what a surface does (Compare, a file drag, Alt over Fill Color or Corner Radius) is marked with the one tan ModeRing, never a new outline.

Panels come in two densities (docs/06.1-UI-Consistency.md §8 and §12). Regular is the default: a 16px rhythm and stacked rows. Compact is opt-in and used by the five Enhance panels: a 12px rhythm, SizeSlider layout="inline" rows (label, track, value box) inside a ControlCluster so tracks and values align, and settings that most people never change in one disclosure that names its value while closed. Compact never shrinks a target, hides a control behind hover, or drops a label. The floating Tools card has no outer stroke; its surface and the panel shadow separate it from the canvas. The docked box keeps its border because it is one outline with the tab strip.
