// Image Horse • Selected • 24 × 24 • color inherited from the tile.
import { createElement, type SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;
const defaults = {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  width: 24,
  height: 24,
  fill: "none",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

// enhance · Enhance
export function EnhanceIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M13 4.5H5q-2.5 0-2.5 2.5v10.8q0 2.5 2.5 2.5h14q2.5 0 2.5-2.5V11M3 17l4.5-4.4 3.25 3 4.28-4.55 6.1 5.95", fill: "none", stroke: "currentColor", strokeWidth: "1.85"}),
    createElement("path", {d: "M6.35 8.75a1.45 1.45 0 1 0 2.9 0a1.45 1.45 0 1 0 -2.9 0Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("g", {transform: "translate(18.9 5.45) scale(0.884)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
  );
}

// enhance/compress · Resize & Compress
export function EnhanceCompressIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.05 3.05l6.86 6.86M9.91 4.86v5.05H4.86m16.09 11.04-6.86-6.86m0 5.05v-5.05h5.05M15 3h4q2 0 2 2v4M9 21H5q-2 0-2-2v-4", fill: "none", stroke: "currentColor", strokeWidth: "2"}),
  );
}

// enhance/adjustments · Adjustments
export function EnhanceAdjustmentsIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.6 12a9.4 9.4 0 1 0 18.8 0a9.4 9.4 0 1 0 -18.8 0Z", fill: "none", stroke: "currentColor", strokeWidth: "1.94"}),
    createElement("path", {d: "M12 2.68a9.32 9.32 0 0 0 0 18.64Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// enhance/levels · Levels
export function EnhanceLevelsIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.45 14.94V9.71M7.71 14.94V5.31M12 14.94V3.06M16.29 14.94V7.15M20.55 14.94V12.11", fill: "none", stroke: "currentColor", strokeWidth: "2.38"}),
    createElement("path", {d: "M1.7 21.6 4.8 17.45l3.1 4.15Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("path", {d: "M9 21.6l3.1-4.15 3.1 4.15Z", fill: "currentColor", fillRule: "evenodd", opacity: "0.55"}),
    createElement("path", {d: "M16.7 21.1l2.6-3.25 2.6 3.25Z", fill: "none", stroke: "currentColor", strokeWidth: "1.35"}),
  );
}

// enhance/presets · Presets
export function EnhancePresetsIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M4.25 2.6h4q1.65 0 1.65 1.65v4q0 1.65 -1.65 1.65h-4q-1.65 0 -1.65 -1.65v-4q0 -1.65 1.65 -1.65ZM4.25 14.1h4q1.65 0 1.65 1.65v4q0 1.65 -1.65 1.65h-4q-1.65 0 -1.65 -1.65v-4q0 -1.65 1.65 -1.65ZM15.75 14.1h4q1.65 0 1.65 1.65v4q0 1.65 -1.65 1.65h-4q-1.65 0 -1.65 -1.65v-4q0 -1.65 1.65 -1.65Z", fill: "none", stroke: "currentColor", strokeWidth: "1.9"}),
    createElement("g", {transform: "translate(17.65 6.28) scale(0.968)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
  );
}

// enhance/ai · AI
export function EnhanceAIIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M7.95 4.65h8.1q3.3 0 3.3 3.3v8.1q0 3.3 -3.3 3.3h-8.1q-3.3 0 -3.3 -3.3v-8.1q0 -3.3 3.3 -3.3ZM8.4 2V5M15.6 2V5M8.4 19v3M15.6 19v3M2 8.4H5M2 15.6H5M19 8.4h3M19 15.6h3", fill: "none", stroke: "currentColor", strokeWidth: "1.85"}),
    createElement("g", {transform: "translate(12 12) scale(0.95)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
  );
}

// select · Select
export function SelectIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M9.6 20q-1-.11-2.2-.76M4.6 17q-.82-.9-1.21-2.07M2.6 11.4q0-1.28.37-2.42M4.61 5.95q.64-.9 1.79-1.57M9.52 3.08q1.24-.3 2.42-.2M15.2 3.65q1.1.49 2 1.32M19.36 7.6q.72 1.08.86 2.4", fill: "none", stroke: "currentColor", strokeWidth: "1.92"}),
    createElement("path", {d: "M12.3 11.6 22 16.1l-4.15 1.2 2.14 3.72-2.9 1.36-2.02-3.86-2.44 2.72Z", fill: "none", stroke: "currentColor", strokeWidth: "1.72"}),
  );
}

// select/magic-wand · Magic Wand
export function SelectMagicWandIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.74 18.51 14 7.26l2.83 2.83L5.46 21.43q-.84.81-1.64 0l-1.08-1.14q-.93-.93 0-1.78ZM11.31 10l2.7 2.76", fill: "none", stroke: "currentColor", strokeWidth: "1.85"}),
    createElement("g", {transform: "translate(19.15 4.88) scale(0.79)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
    createElement("g", {transform: "translate(7.65 5.28) scale(0.554)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
    createElement("g", {transform: "translate(18.31 15.61) scale(0.632)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
  );
}

// select/edge-aware · Edge-aware
export function SelectEdgeAwareIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M15.6 2.8 8.4 9.4l5.5 5.25-7.2 6.6", fill: "none", stroke: "currentColor", strokeWidth: "1.8"}),
    createElement("path", {d: "M13.65 2.8a1.95 1.95 0 1 0 3.9 0a1.95 1.95 0 1 0 -3.9 0ZM6.45 9.4a1.95 1.95 0 1 0 3.9 0a1.95 1.95 0 1 0 -3.9 0ZM11.95 14.65a1.95 1.95 0 1 0 3.9 0a1.95 1.95 0 1 0 -3.9 0ZM4.75 21.25a1.95 1.95 0 1 0 3.9 0a1.95 1.95 0 1 0 -3.9 0Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("path", {d: "M3 7V3h4M21 17v4h-4M3 11.25v2M21 10.9v1.9", fill: "none", stroke: "currentColor", strokeWidth: "1.7"}),
  );
}

// select/magnetic-lasso · Magnetic Lasso
export function SelectMagneticLassoIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M5.2 15.75C3.23 14.54 2 12.56 2 10.31c0-4.16 4.38-7.6 10-7.6s10 3.44 10 7.6c0 4.25-4.34 7.34-10 7.34q-1.4 0-2.33-.14M7.94 19.41Q8.81 22 13.41 21.4", fill: "none", stroke: "currentColor", strokeWidth: "1.85"}),
    createElement("path", {d: "M4.59 17.02a2.44 2.44 0 1 0 4.88 0a2.44 2.44 0 1 0 -4.88 0Z", fill: "none", stroke: "currentColor", strokeWidth: "1.85"}),
    createElement("path", {d: "M9.44 7.92v2.93a2.56 2.56 0 1 0 5.12 0V7.92", fill: "none", stroke: "currentColor", strokeWidth: "2.1"}),
  );
}

// select/color-range · Color Range
export function SelectColorRangeIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M4.3 2.3h3.05q1.85 0 1.85 1.85v15.5q0 1.85 -1.85 1.85h-3.05q-1.85 0 -1.85 -1.85v-15.5q0 -1.85 1.85 -1.85ZM10 8.4l4.04-4.01q.92-.87 1.81 0l2.86 2.89q.83.86.01 1.69L8.02 20.6M16.13 14.84h4q1.55 0 1.55 1.55V20q0 1.51-1.55 1.51H6M2.85 8.35h6m-6 5.15h6", fill: "none", stroke: "currentColor", strokeWidth: "1.75"}),
    createElement("path", {d: "M4.8 17.66a1.02 1.02 0 1 0 2.04 0a1.02 1.02 0 1 0 -2.04 0Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// select/rectangle · Rectangle
export function SelectRectangleIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.4 7.04V4.28h2.75m4.85 0h4m4.85 0h2.75v2.76M21.6 10.53v2.94m0 3.49v2.76h-2.75m-4.85 0h-4m-4.85 0H2.4v-2.76M2.4 13.47v-2.94", fill: "none", stroke: "currentColor", strokeWidth: "1.95"}),
  );
}

// select/ellipse · Ellipse
export function SelectEllipseIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M10.1 3.65q1.9-.31 3.8 0M17.6 4.93q1.76.99 2.89 2.71M21.57 10.68q.24 1.32 0 2.64M20.49 16.36q-1.13 1.72-2.89 2.71M13.9 20.35q-1.9.31-3.8 0M6.4 19.07q-1.76-.99-2.89-2.71M2.43 13.32q-.24-1.32 0-2.64M3.51 7.64q1.13-1.72 2.89-2.71", fill: "none", stroke: "currentColor", strokeWidth: "1.95"}),
  );
}

// create · Create
export function CreateIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M12.11 2.9C18.08 2.05 22.76 6.18 21.99 11.91 21.37 16.54 17.87 20.97 13.66 21.13 11.13 21.24 12.91 17.55 10.73 16.91 8.08 16.1 6.46 20.72 3.84 17.96 1.52 15.53 1.43 11.15 3.85 7.77 5.74 5.1 8.84 3.37 12.11 2.9Z", fill: "none", stroke: "currentColor", strokeWidth: "1.82"}),
    createElement("path", {d: "M5.09 11.2a1.48 1.48 0 1 0 2.96 0a1.48 1.48 0 1 0 -2.96 0ZM9.55 7.14a1.48 1.48 0 1 0 2.96 0a1.48 1.48 0 1 0 -2.96 0ZM15.11 8.93a1.48 1.48 0 1 0 2.96 0a1.48 1.48 0 1 0 -2.96 0Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("path", {d: "M14.24 14.74a1.94 1.94 0 1 0 3.88 0a1.94 1.94 0 1 0 -3.88 0Z", fill: "none", stroke: "currentColor", strokeWidth: "1.62"}),
  );
}

// create/brush · Brush
export function CreateBrushIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("g", {transform: "rotate(38 12 12)"},
      createElement("path", {d: "M5.35 11.6q0-1.43 1.45-1.43h2.75V4.4a2.45 2.45 0 0 1 4.9 0v5.77h2.75q1.45 0 1.45 1.43V19q0 2.18-2.2 2.18h-8.9q-2.2 0-2.2-2.18ZM5.55 14.51h12.79m-8.87 6.21v-2.24m4.14 2.24v-1.36", fill: "none", stroke: "currentColor", strokeWidth: "1.85"}),
    ),
  );
}

// create/pen · Pen
export function CreatePenIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.52 21.36 6.05 8.43l6.86-2.03 4.77 4.74-2.03 6.94ZM2.9 21.02l6.07-6.06M11.67 5.11l3.18-3.18 7.24 7.24-3.19 3.18Z", fill: "none", stroke: "currentColor", strokeWidth: "1.8"}),
    createElement("path", {d: "M8.25 13.64a2.14 2.14 0 1 0 4.28 0a2.14 2.14 0 1 0 -4.28 0Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// create/clone-stamp · Clone Stamp
export function CreateCloneStampIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M8.55 12.6c1.94-2.49-1.03-4.25-1.03-6.36a4.48 4.48 0 0 1 8.96 0c0 2.11-2.97 3.87-1.03 6.36h2.35q2.68 0 2.68 2.79v2.12H3.52v-2.12q0-2.79 2.68-2.79ZM5.19 21.1h13.62M8.55 12.6h6.9", fill: "none", stroke: "currentColor", strokeWidth: "1.9"}),
  );
}

// create/blur-brush · Blur Brush
export function CreateBlurBrushIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M7.35 17.71a7.36 7.18 0 0 0 14.16-2.88c0-4.03-5.69-9.64-7.38-12.57Q12.94 4.4 9.73 8.21M2 14.49h8.93M4.01 11.01h3.8M3.1 17.71h4.25", fill: "none", stroke: "currentColor", strokeWidth: "1.9"}),
    createElement("path", {d: "M14.5 18.22q3.26-.5 3.58-3.77", fill: "none", stroke: "currentColor", strokeWidth: "1.7"}),
  );
}

// create/eraser · Eraser
export function CreateEraserIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.22 16.23q-1.45-1.5 0-2.99L13.68 2.78q1.31-1.34 2.7 0l4.74 4.75q1.4 1.45 0 2.82L10.55 20.92H7.91ZM8.17 8.29l7.5 7.5M9.85 20.92h11.52", fill: "none", stroke: "currentColor", strokeWidth: "1.8"}),
  );
}

// create/magic-eraser · Magic Eraser
export function CreateMagicEraserIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("g", {transform: "translate(0.14 5.29) scale(0.764)"},
      createElement("path", {d: "M3.22 16.23q-1.45-1.5 0-2.99L13.68 2.78q1.31-1.34 2.7 0l4.74 4.75q1.4 1.45 0 2.82L10.55 20.92H7.91ZM8.17 8.29l7.5 7.5", fill: "none", stroke: "currentColor", strokeWidth: "2.3"}),
    ),
    createElement("g", {transform: "translate(18.8 5.25) scale(0.86)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
    createElement("g", {transform: "translate(5.88 6.29) scale(0.578)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
    createElement("g", {transform: "translate(19.77 17.99) scale(0.624)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
  );
}

// create/text · Text
export function CreateTextIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.8 8.15V4.93q0-1 1-1h14.4q1 0 1 1v3.22M12 4v16.27M8.47 20.27h7.06", fill: "none", stroke: "currentColor", strokeWidth: "2.05"}),
  );
}

// create/ocr · OCR
export function CreateOCRIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.9 7.6V5q0-2.1 2.1-2.1h2.6M16.4 2.9H19q2.1 0 2.1 2.1v2.6M21.1 16.4V19q0 2.1-2.1 2.1h-2.6M7.6 21.1H5q-2.1 0-2.1-2.1v-2.6M7.85 17 12 6.95 16.15 17M9.12 14.01h5.76", fill: "none", stroke: "currentColor", strokeWidth: "1.9"}),
  );
}

// create/shapes · Shapes
export function CreateShapesIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M11.61 2.48q.39-.68.78 0l4.88 8.03q.39.65-.39.65H7.12q-.78 0-.39-.65ZM3.17 14.51h5.81q.91 0 .91.91v5.39q0 .91-.91.91H3.17q-.91 0-.91-.91v-5.39q0-.91.91-.91ZM13.77 18.04a3.91 3.91 0 1 0 7.82 0a3.91 3.91 0 1 0 -7.82 0Z", fill: "none", stroke: "currentColor", strokeWidth: "1.78"}),
  );
}

// create/pins · Pins
export function CreatePinsIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M12 22c-1.51-1.36-7.95-7.61-7.95-12.16a7.95 7.71 0 0 1 15.9 0C19.95 14.39 13.51 20.64 12 22ZM10.04 8.07l2.36-1.55v6.84M10.19 13.36h4.36", fill: "none", stroke: "currentColor", strokeWidth: "1.88"}),
  );
}

// create/select-objects · Select objects
export function CreateSelectObjectsIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.38 2.25h5.02q1.2 0 1.2 1.2v5.05q0 1.2 -1.2 1.2h-5.02q-1.2 0 -1.2 -1.2v-5.05q0 -1.2 1.2 -1.2ZM15.64 2.25h4.98q1.2 0 1.2 1.2v5.05q0 1.2 -1.2 1.2h-4.98q-1.2 0 -1.2 -1.2v-5.05q0 -1.2 1.2 -1.2ZM3.38 14.3h5.02q1.2 0 1.2 1.2v5.05q0 1.2 -1.2 1.2h-5.02q-1.2 0 -1.2 -1.2v-5.05q0 -1.2 1.2 -1.2Z", fill: "none", stroke: "currentColor", strokeWidth: "1.76"}),
    createElement("path", {d: "M12.3 11.6 22 16.1l-4.15 1.2 2.14 3.72-2.9 1.36-2.02-3.86-2.44 2.72Z", fill: "none", stroke: "currentColor", strokeWidth: "1.66"}),
  );
}

// create/arrow · Arrows & Diagram Shapes
export function CreateArrowIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.56 15.2h5.46q1.29 0 1.29 1.29v3.54q0 1.29 -1.29 1.29h-5.46q-1.29 0 -1.29 -1.29v-3.54q0 -1.29 1.29 -1.29ZM6.26 15.18V9.97q0-3.14 3.14-3.14h11.54M16.56 2.48l4.45 4.39-4.45 4.41", fill: "none", stroke: "currentColor", strokeWidth: "1.99"}),
  );
}

// create/emoji · Emoji
export function CreateEmojiIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.25 12a9.75 9.75 0 1 0 19.5 0a9.75 9.75 0 1 0 -19.5 0ZM7.4 14.16q4.6 6.32 9.2 0", fill: "none", stroke: "currentColor", strokeWidth: "1.83"}),
    createElement("path", {d: "M7.09 9.25a1.29 1.29 0 1 0 2.58 0a1.29 1.29 0 1 0 -2.58 0Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("path", {d: "M14.33 9.25a1.29 1.29 0 1 0 2.58 0a1.29 1.29 0 1 0 -2.58 0Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// create/stamps · Stamps
export function CreateStampsIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("g", {transform: "rotate(-15 12 12)"},
      createElement("path", {d: "M4.81 5.67h14.38q2.14 0 2.14 2.14v8.38q0 2.14 -2.14 2.14h-14.38q-2.14 0 -2.14 -2.14v-8.38q0 -2.14 2.14 -2.14ZM8.07 11.87l2.77 2.69 4.94-5.16", fill: "none", stroke: "currentColor", strokeWidth: "1.87"}),
      createElement("path", {d: "M6.56 2.45h10.88M6.56 21.55h10.88", fill: "none", stroke: "currentColor", strokeWidth: "1.6"}),
    ),
  );
}

// edit · Edit
export function EditIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M5.44 1.97V16.5q0 2.06 2.06 2.06h14.53M1.97 5.44H16.5q2.06 0 2.06 2.06v14.53", fill: "none", stroke: "currentColor", strokeWidth: "2.03"}),
    createElement("path", {d: "M5.8 14.71l4.13-4.21 5.51 5.48", fill: "none", stroke: "currentColor", strokeWidth: "1.71"}),
    createElement("path", {d: "M13.6 9.53a1.27 1.27 0 1 0 2.54 0a1.27 1.27 0 1 0 -2.54 0Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// edit/crop · Crop
export function EditCropIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M5.94 2.05v14.03q0 2 2 2h14.03M2.03 5.98h14.03q2 0 2 2v13.97", fill: "none", stroke: "currentColor", strokeWidth: "2.04"}),
    createElement("path", {d: "M10 14 21.45 2.55", fill: "none", stroke: "currentColor", strokeWidth: "1.66"}),
  );
}

// edit/transform · Transform
export function EditTransformIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M4.08 9.72a8.37 8.37 0 0 1 14.73-4.16l1.34 1.63m0-4.28v4.28h-4.36M19.92 14.28a8.37 8.37 0 0 1-14.73 4.16l-1.34-1.63m0 4.28v-4.28h4.36", fill: "none", stroke: "currentColor", strokeWidth: "1.88"}),
    createElement("g", {transform: "rotate(34 12 12)"},
      createElement("path", {d: "M9.7 9h4.6q0.7 0 0.7 0.7v4.6q0 0.7 -0.7 0.7h-4.6q-0.7 0 -0.7 -0.7v-4.6q0 -0.7 0.7 -0.7Z", fill: "none", stroke: "currentColor", strokeWidth: "1.6"}),
    ),
  );
}

// edit/perspective · Perspective
export function EditPerspectiveIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M7.58 4.18h8.84l4.75 15.64H2.83Z", fill: "none", stroke: "currentColor", strokeWidth: "1.8"}),
    createElement("path", {d: "M5.34 11.5h13.32M12 4.27v15.25", fill: "none", stroke: "currentColor", strokeWidth: "1.49"}),
    createElement("path", {d: "M5.81 4.18a1.77 1.77 0 1 0 3.54 0a1.77 1.77 0 1 0 -3.54 0ZM14.65 4.18a1.77 1.77 0 1 0 3.54 0a1.77 1.77 0 1 0 -3.54 0ZM19.4 19.82a1.77 1.77 0 1 0 3.54 0a1.77 1.77 0 1 0 -3.54 0ZM1.06 19.82a1.77 1.77 0 1 0 3.54 0a1.77 1.77 0 1 0 -3.54 0Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// edit/distort · Distort
export function EditDistortIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.65 6.91 20.38 3.32 16.55 16.38 5.31 20.51Z", fill: "none", stroke: "currentColor", strokeWidth: "1.84"}),
    createElement("path", {d: "M1.66 6.91a1.99 1.99 0 1 0 3.98 0a1.99 1.99 0 1 0 -3.98 0ZM18.39 3.32a1.99 1.99 0 1 0 3.98 0a1.99 1.99 0 1 0 -3.98 0ZM14.56 16.38a1.99 1.99 0 1 0 3.98 0a1.99 1.99 0 1 0 -3.98 0ZM3.32 20.51a1.99 1.99 0 1 0 3.98 0a1.99 1.99 0 1 0 -3.98 0Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("path", {d: "M11.89 11.97l4.6-4.76", fill: "none", stroke: "currentColor", strokeWidth: "1.62"}),
  );
}

// edit/skew · Skew
export function EditSkewIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M7.33 8.97h13.81l-4.47 11.5H2.86ZM6.28 4.36h11.09M14.93 1.97l2.44 2.39-2.44 2.33", fill: "none", stroke: "currentColor", strokeWidth: "1.9"}),
  );
}

// edit/color-picker · Color Picker
export function EditColorPickerIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M12.33 7.09 16.47 2.95a3.35 3.35 0 0 1 4.73 4.74l-4.11 4.13Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("path", {d: "M10.21 5.39l8.47 8.47M11.04 8.1l-7.3 7.32q-1.1 1.11-.6 2.74l-.84 3.4 3.44-.83q1.6.53 2.76-.62l7.29-7.38", fill: "none", stroke: "currentColor", strokeWidth: "1.85"}),
    createElement("path", {d: "M17.86 15.29q5.84 6.65 0 6.65t0-6.65Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// edit/resize-layer · Layers
export function EditResizeLayerIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.18 7.59 12 2.46l9.82 5.13L12 12.68ZM2.18 12.06 12 17.16l9.82-5.1M2.18 16.62 12 21.72l9.82-5.1", fill: "none", stroke: "currentColor", strokeWidth: "1.86"}),
  );
}

// edit/canvas-size · Canvas Size
export function EditCanvasSizeIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.25 7.08V3.53h3.54M17.21 3.53h3.54v3.55M20.75 16.92v3.55h-3.54M6.79 20.47H3.25v-3.55M7.64 7.5h8.72q1.13 0 1.13 1.13v6.74q0 1.13 -1.13 1.13h-8.72q-1.13 0 -1.13 -1.13v-6.74q0 -1.13 1.13 -1.13Z", fill: "none", stroke: "currentColor", strokeWidth: "1.86"}),
  );
}

// edit/guides · Guides
export function EditGuidesIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M8.26 6.41v15.23M6.41 15.47h15.23", fill: "none", stroke: "currentColor", strokeWidth: "1.88"}),
    createElement("path", {d: "M5.22 1.85h6.08L8.26 6.34ZM1.85 12.43v6.08l4.49-3.04Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("path", {d: "M12.5 4.55H19.5V11.3M12.5 20.4h2.3M3.35 8.92v-2.1", fill: "none", stroke: "currentColor", strokeWidth: "1.63"}),
  );
}

// edit/rulers · Rulers and Grid
export function EditRulersIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M3.2 3.19h17.6V7.7H7.7v13.1H3.2ZM7.83 3.61v1.48M12.41 3.61v1.48M16.54 3.61v1.48M3.55 8h1.6M3.55 12.37h1.6M3.55 16.55h1.6", fill: "none", stroke: "currentColor", strokeWidth: "1.71"}),
    createElement("path", {d: "M11.51 11.51h9.32v9.32h-9.32ZM11.51 16.17h9.32M16.17 11.51v9.32", fill: "none", stroke: "currentColor", strokeWidth: "1.53"}),
  );
}

// batch · Batch
export function BatchIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M10.28 2.38q.73-.54 1.86-.1l8.2 3.23q2.58.99 1.63 3.71l-.89 2.42M5.75 5.69q.86-.91 2.39-.64l9.36 1.91q2.37.49 1.94 2.96l-1.08 6.06", fill: "none", stroke: "currentColor", strokeWidth: "1.76"}),
    createElement("path", {d: "M4.27 8.53h9.25q2.15 0 2.15 2.15v8.41q0 2.15-2.15 2.15H4.27q-2.16 0-2.16-2.15v-8.41q0-2.15 2.16-2.15ZM2.4 18.08l3.68-3.6 2.31 2.28 3.26-3.8 3.72 4.12", fill: "none", stroke: "currentColor", strokeWidth: "1.77"}),
  );
}

// batch/logo · Logo
export function BatchLogoIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.42 6.5v12.24c0 1.75 1.1 2.84 2.85 2.84h12.21", fill: "none", stroke: "currentColor", strokeWidth: "1.89"}),
    createElement("path", {d: "M6.42 11.54l4.36-5.48.08-3.95 3.38 2.22c4.13.05 7.21 3.26 7.21 8.43v4.42H11.5l3.26-6.19-5.02 3.04q-1.37.83-2.45-.29l-.9-.92q-.51-.6.03-1.28Z", fill: "none", stroke: "currentColor", strokeWidth: "1.79"}),
    createElement("path", {d: "M11.35 7.94a0.96 0.96 0 1 0 1.92 0a0.96 0.96 0 1 0 -1.92 0Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// batch/text · Text
export function BatchTextIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.42 6.5v12.24c0 1.75 1.1 2.84 2.85 2.84h12.21", fill: "none", stroke: "currentColor", strokeWidth: "1.89"}),
    createElement("g", {transform: "translate(4.3 -0.24) scale(0.79)"},
      createElement("path", {d: "M3.8 8.15V4.93q0-1 1-1h14.4q1 0 1 1v3.22M12 4v16.27M8.47 20.27h7.06", fill: "none", stroke: "currentColor", strokeWidth: "2.43"}),
    ),
  );
}

// batch/crop · Crop
export function BatchCropIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.42 6.5v12.24c0 1.75 1.1 2.84 2.85 2.84h12.21", fill: "none", stroke: "currentColor", strokeWidth: "1.89"}),
    createElement("g", {transform: "translate(4.54 0.06) scale(0.8)"},
      createElement("path", {d: "M5.94 2.05v14.03q0 2 2 2h14.03M2.03 5.98h14.03q2 0 2 2v13.97", fill: "none", stroke: "currentColor", strokeWidth: "2.49"}),
      createElement("path", {d: "M10 14 21.45 2.55", fill: "none", stroke: "currentColor", strokeWidth: "2.04"}),
    ),
  );
}

// batch/rename · Rename
export function BatchRenameIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.42 6.5v12.24c0 1.75 1.1 2.84 2.85 2.84h12.21", fill: "none", stroke: "currentColor", strokeWidth: "1.89"}),
    createElement("path", {d: "M6.7 3.26q0-.9.98-.9h6.19l7.82 7.77q.73.73 0 1.46l-5.82 5.83q-.75.75-1.48 0L6.7 9.73ZM12.03 11.18l3.16-3.16M16.61 9.46l-3.1 3.16", fill: "none", stroke: "currentColor", strokeWidth: "1.72"}),
    createElement("path", {d: "M9.04 5.79a1.09 1.09 0 1 0 2.18 0a1.09 1.09 0 1 0 -2.18 0Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}

// batch/ai-rename · AI Rename
export function BatchAIRenameIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.42 6.5v12.24c0 1.75 1.1 2.84 2.85 2.84h12.21", fill: "none", stroke: "currentColor", strokeWidth: "1.89"}),
    createElement("path", {d: "M14.26 4.78l-1.48-1.55H6.45v6.33l8.06 8.08q.66.64 1.33-.03l5.67-5.65-1.21-1.22", fill: "none", stroke: "currentColor", strokeWidth: "1.77"}),
    createElement("path", {d: "M8.73 6.73a1.04 1.04 0 1 0 2.08 0a1.04 1.04 0 1 0 -2.08 0Z", fill: "currentColor", fillRule: "evenodd"}),
    createElement("g", {transform: "translate(18.62 5.67) scale(0.836)"},
      createElement("path", {d: "M-.4-4.61Q0-5.7.4-4.61C1.25-1.76 1.76-1.25 4.61-.4Q5.7 0 4.61.4C1.76 1.25 1.25 1.76.4 4.61Q0 5.7-.4 4.61C-1.25 1.76-1.76 1.25-4.61.4Q-5.7 0-4.61-.4C-1.76-1.25-1.25-1.76-.4-4.61Z", fill: "currentColor", fillRule: "evenodd"}),
    ),
  );
}

// batch/stripinfo · Strip info
export function BatchStripinfoIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.42 6.5v12.24c0 1.75 1.1 2.84 2.85 2.84h12.21", fill: "none", stroke: "currentColor", strokeWidth: "1.89"}),
    createElement("path", {d: "M9.81 4.27a6.12 6.12 0 0 1 10.12 3.94q.14 1.92-1.46 4.46M16.67 15.29l-2.6 2.67q-6.01-5.63-6.01-9.32M6.61 2.69l14.9 14.91", fill: "none", stroke: "currentColor", strokeWidth: "1.97"}),
    createElement("path", {d: "M13.67 6.43q2.43-.14 2.43 2.34", fill: "none", stroke: "currentColor", strokeWidth: "1.58"}),
  );
}

// batch/resize · Resize & Compress
export function BatchResizeIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.42 6.5v12.24c0 1.75 1.1 2.84 2.85 2.84h12.21", fill: "none", stroke: "currentColor", strokeWidth: "1.89"}),
    createElement("path", {d: "M6.68 2.68l5.32 5.3M12 3.8v4.18H7.72m13.77 9.31-5.41-5.47m0 4.24v-4.24h4.24M16.12 2.54h5.24v5.28M6.64 12.08v5.24H12", fill: "none", stroke: "currentColor", strokeWidth: "1.88"}),
  );
}

// batch/redact · Redact
export function BatchRedactIcon(props: Props) {
  return createElement(
    "svg",
    { ...defaults, ...props },
    createElement("path", {d: "M2.42 6.5v12.24c0 1.75 1.1 2.84 2.85 2.84h12.21", fill: "none", stroke: "currentColor", strokeWidth: "1.89"}),
    createElement("path", {d: "M7.19 4.38h13.85M7.19 15.82h8.96", fill: "none", stroke: "currentColor", strokeWidth: "2.04"}),
    createElement("path", {d: "M6.92 7.58h14.45q1.01 0 1.01 1.01v3.04q0 1.01 -1.01 1.01h-14.45q-1.01 0 -1.01 -1.01v-3.04q0 -1.01 1.01 -1.01Z", fill: "currentColor", fillRule: "evenodd"}),
  );
}
