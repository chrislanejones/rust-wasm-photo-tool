// Pick a few of these and put them in order: every option is a badge on top,
// and the chosen ones sit in a field below it. Drag a badge into the field,
// drag inside it to reorder, drag it back up (or press its ✕) to remove it.
//
// shadcn/ui has the Badge but no draggable tag field, so the dragging is here,
// on pointer events: one path for mouse, pen and touch. Everything a drag does
// has a key as well: Enter or a click adds, the arrows move, Delete removes.
import * as React from "react";
import type { ComponentType, SVGProps } from "react";
import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { HOVER_RING } from "@/lib/styles";
import { t as tNow, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface BadgeOption<K extends string> {
  key: K;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

interface BadgeFieldProps<K extends string> {
  options: readonly BadgeOption<K>[];
  /** The chosen keys, in order. */
  value: readonly K[];
  onChange: (next: K[]) => void;
  /** The most that may be chosen. */
  max: number;
  /** Shown in the field when nothing is chosen. */
  emptyHint: string;
  "aria-labelledby": string;
}

interface Drag<K> {
  key: K;
  dx: number;
  dy: number;
  /** Where it would land, counted among the OTHER chosen badges; null when it
   *  is not over the field. */
  at: number | null;
}

/** A press becomes a drag after this many px, so a click stays a click. */
const DRAG_START = 4;

const inside = (r: DOMRect, x: number, y: number) =>
  x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

export function BadgeField<K extends string>({
  options,
  value,
  onChange,
  max,
  emptyHint,
  ...aria
}: BadgeFieldProps<K>) {
  const t = useT();
  const helpId = React.useId();
  const fullId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const trayRef = React.useRef<HTMLDivElement>(null);
  const fieldRef = React.useRef<HTMLOListElement>(null);
  const [drag, setDrag] = React.useState<Drag<K> | null>(null);
  const [said, setSaid] = React.useState("");
  /** The press in progress. The badges' boxes are read once, at its start:
   *  nothing in the field moves until the drop. */
  const press = React.useRef<{ key: K; x: number; y: number; boxes: DOMRect[] } | null>(null);
  /** The last press was a drag, so the click that ends it is not a click. */
  const dragged = React.useRef(false);
  const pendingFocus = React.useRef<string | null>(null);

  const full = value.length >= max;
  const byKey = (k: K) => options.find((o) => o.key === k);
  const labelOf = (k: K) => byKey(k)?.label ?? k;

  // Reordering moves the focused badge in the DOM and removing one deletes it;
  // either would drop focus to the dialog, so it is put back by name.
  React.useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-badge="${target}"]`)?.focus();
  });

  const place = (key: K, at: number) => {
    const next = value.filter((k) => k !== key);
    if (next.length >= max) return;
    const i = Math.max(0, Math.min(at, next.length));
    next.splice(i, 0, key);
    if (next.join() === value.join()) return;
    setSaid(tNow("badgeField.said.placed", { label: labelOf(key), place: i + 1, total: next.length }));
    onChange(next);
  };

  const remove = (key: K, refocus: boolean) => {
    const i = value.indexOf(key);
    if (i < 0) return;
    const next = value.filter((k) => k !== key);
    const neighbor = next[i] ?? next[i - 1];
    if (refocus) pendingFocus.current = neighbor ? `field-${neighbor}` : `tray-${key}`;
    setSaid(tNow("badgeField.said.removed", { label: labelOf(key) }));
    onChange(next);
  };

  const endDrag = () => {
    press.current = null;
    setDrag(null);
  };

  // Escape puts a dragged badge back. On the window in the capture phase, so
  // the dialog around the field does not take the same key as "close me".
  const dragging = drag !== null;
  React.useEffect(() => {
    if (!dragging) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      endDrag();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [dragging]);

  /** The slot under the pointer, in reading order (the field can wrap). */
  const slotAt = (key: K, x: number, y: number): number | null => {
    const field = fieldRef.current?.getBoundingClientRect();
    if (!field || !inside(field, x, y)) return null;
    const boxes = press.current?.boxes ?? [];
    return value.filter((k, i) => {
      const r = boxes[i];
      return k !== key && !!r && (y > r.bottom || (y >= r.top && x > r.left + r.width / 2));
    }).length;
  };

  const dragProps = (key: K, off = false) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      dragged.current = false;
      if (off || e.button !== 0) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const items = fieldRef.current?.querySelectorAll<HTMLElement>("[data-chosen]") ?? [];
      press.current = {
        key,
        x: e.clientX,
        y: e.clientY,
        boxes: [...items].map((el) => el.getBoundingClientRect()),
      };
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const p = press.current;
      if (!p || p.key !== key) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      if (!dragging && Math.hypot(dx, dy) < DRAG_START) return;
      dragged.current = true;
      setDrag({ key, dx, dy, at: slotAt(key, e.clientX, e.clientY) });
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      if (press.current && dragging) {
        const at = slotAt(key, e.clientX, e.clientY);
        const tray = trayRef.current?.getBoundingClientRect();
        if (at !== null) place(key, at);
        else if (tray && inside(tray, e.clientX, e.clientY)) remove(key, false);
      }
      endDrag();
    },
    onPointerCancel: endDrag,
  });

  const lift = (key: K, from: "tray" | "field"): React.CSSProperties | undefined =>
    drag?.key === key && (from === "field") === value.includes(key)
      ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, position: "relative", zIndex: 1 }
      : undefined;

  const others = value.filter((k) => k !== drag?.key);
  const HANDLE = "flex cursor-grab touch-none select-none items-center gap-1.5 rounded-md py-1.5 active:cursor-grabbing";

  return (
    <div ref={rootRef} className="space-y-2">
      <div ref={trayRef} role="group" aria-label={t("badgeField.available")} className="flex flex-wrap gap-2 py-1">
        {options.map(({ key, label, icon: Icon }) => {
          const used = value.includes(key);
          const off = used || full;
          return (
            <Badge
              key={key}
              variant="secondary"
              style={lift(key, "tray")}
              className={cn("transition-shadow", off ? "opacity-60" : HOVER_RING)}
            >
              <button
                type="button"
                data-badge={`tray-${key}`}
                aria-disabled={off || undefined}
                aria-label={t(used ? "badgeField.added" : "badgeField.add", { label })}
                aria-describedby={full && !used ? fullId : undefined}
                className={cn(HANDLE, "px-2", off && "cursor-default active:cursor-default")}
                onClick={(e) => {
                  // `detail` 0 is a key press, never the end of a drag.
                  if (off || (dragged.current && e.detail !== 0)) return;
                  place(key, value.length);
                }}
                {...dragProps(key, off)}
              >
                {used ? <Check aria-hidden /> : <Icon aria-hidden />}
                {label}
              </button>
            </Badge>
          );
        })}
      </div>

      <ol
        ref={fieldRef}
        {...aria}
        aria-describedby={helpId}
        className={cn(
          "flex min-h-12 flex-wrap items-center gap-2 rounded-lg border border-dashed bg-theme-muted p-2 transition-colors",
          drag && drag.at !== null ? "border-theme-ring" : "border-theme-border",
        )}
      >
        {value.length === 0 && <li className="px-1 text-xs text-text-muted">{emptyHint}</li>}
        {value.map((key) => {
          const { label, icon: Icon } = byKey(key) ?? { label: key, icon: Check };
          // Where the dragged badge would land: a bar in the gap before this
          // one, or after the last. Out of the flow, so nothing shifts.
          const i = others.indexOf(key);
          const at = drag?.at ?? null;
          const before = at !== null && i >= 0 && at === i;
          const after = at !== null && i === others.length - 1 && at === others.length && i >= 0;
          return (
            <li key={key} data-chosen={key} className="relative">
              {(before || after) && (
                <span
                  aria-hidden
                  data-drop-mark=""
                  className={cn(
                    "absolute inset-y-0 w-0.5 rounded-full bg-theme-ring",
                    before ? "-left-1" : "-right-1",
                  )}
                />
              )}
              <Badge style={lift(key, "field")} className={cn("transition-shadow", HOVER_RING)}>
                <button
                  type="button"
                  data-badge={`field-${key}`}
                  aria-keyshortcuts="ArrowLeft ArrowRight Delete"
                  className={cn(HANDLE, "pl-2")}
                  onKeyDown={(e) => {
                    const from = value.indexOf(key);
                    const to =
                      e.key === "ArrowLeft" || e.key === "ArrowUp" ? from - 1
                      : e.key === "ArrowRight" || e.key === "ArrowDown" ? from + 1
                      : e.key === "Home" ? 0
                      : e.key === "End" ? value.length - 1
                      : null;
                    if (e.key === "Delete" || e.key === "Backspace") remove(key, true);
                    else if (to === null) return;
                    else {
                      pendingFocus.current = `field-${key}`;
                      place(key, to);
                    }
                    e.preventDefault();
                  }}
                  {...dragProps(key)}
                >
                  <Icon aria-hidden />
                  {label}
                </button>
                <button
                  type="button"
                  aria-label={t("badgeField.remove", { label })}
                  title={t("badgeField.remove", { label })}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-text-muted hover:text-text-primary"
                  onClick={() => remove(key, true)}
                >
                  <X aria-hidden />
                </button>
              </Badge>
            </li>
          );
        })}
      </ol>

      <p id={helpId} className="text-2xs text-text-muted">
        {t("badgeField.help")}
        {full && <span id={fullId}>{" "}{t("badgeField.full", { max })}</span>}
      </p>
      <span role="status" className="sr-only">{said}</span>
    </div>
  );
}
