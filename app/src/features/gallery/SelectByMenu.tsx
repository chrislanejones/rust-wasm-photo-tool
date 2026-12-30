// Gallery › Select ▾ (Night 10-28, 233). Ticks photos by a rule: Portrait,
// Landscape, Square, Larger than…, Edited, Unedited, Invert. Below them, Copy
// look and Paste look to selected (Night 11-02, 228). Find duplicates…
// (ticket 232) opens FindDuplicatesDialog, which ticks look-alikes. A rule replaces
// the ticks; Shift-click (or Shift+Enter) adds its matches to them. The rules
// live in lib/selectBy.ts. The ticks are Batch's Exceptions (ADR-079).
//
// Hand-built menu in the shape of GalleryThumbMark's (no menu dependency in
// the app): a button with aria-haspopup, a role="menu" list of menuitems,
// Escape and an outside click close it. It opens UPWARD from the bottom strip
// and DOWN in the docked column, and scrolls inside itself when the room that
// way is short.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { copyLook, useLookStore } from "@/stores/useLookStore";
import { applyRule, parseSize, type SelectRule } from "@/lib/selectBy";
import { cn } from "@/lib/utils";
import { FindDuplicatesDialog } from "./FindDuplicatesDialog";
import { shortcutLabel } from "@/lib/platform";
import { useT, type MessageKey } from "@/lib/i18n";

const RULES: { labelKey: Extract<MessageKey, `gallery.selectBy.${string}`>; rule: SelectRule }[] = [
  { labelKey: "gallery.selectBy.portrait", rule: { kind: "portrait" } },
  { labelKey: "gallery.selectBy.landscape", rule: { kind: "landscape" } },
  { labelKey: "gallery.selectBy.square", rule: { kind: "square" } },
  { labelKey: "gallery.selectBy.edited", rule: { kind: "edited" } },
  { labelKey: "gallery.selectBy.unedited", rule: { kind: "unedited" } },
  { labelKey: "gallery.selectBy.invert", rule: { kind: "invert" } },
];

/** Ghost buttons, full width and left-aligned: a list, not a row of tiles. */
const ITEM = "w-full justify-start";
/** The least height the menu is held to: three items and its padding. */
const MENU_MIN = 3 * 36 + 8;

export function SelectByMenu({
  className,
  labelClassName,
  tile = false,
  placement,
  lookActions = true,
}: {
  className?: string;
  labelClassName?: string;
  /** Which way the menu opens. Defaults to the dock's rule (down from a
   *  tile, up from the bottom strip). The full-screen gallery's header is at
   *  the top of the window, so it opens down from a row button. */
  placement?: "up" | "down";
  /** Copy look and Paste look to selected. They edit photos, so the
   *  full-screen gallery, which only browses and ticks, leaves them out. */
  lookActions?: boolean;
  /** Compact gallery: draw as one of the 3-up tiles (icon over label) and fill
   *  the grid cell. The tile grid styles its BUTTON children, but this one sits
   *  inside a span for its menu, so it has to be told — left alone it stayed a
   *  wide row and covered Delete All beside it (Chris, 11-01-2026). */
  tile?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [larger, setLarger] = useState(false);
  const [typed, setTyped] = useState<string | null>(null);
  const sizeText = typed ?? t("size.kb", { size: 500 });
  // Outside the menu's `open` block: the dialog outlives the menu.
  const [dupesOpen, setDupesOpen] = useState(false);
  const menuId = useId();
  const down = placement ? placement === "down" : tile;
  const root = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    // First item takes focus, so the menu is usable from the keyboard.
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // The menu never runs past what shows it. Docked it opens down from the
  // actions, and in a short dock (1000×540: 367px of column) its ten items,
  // more with "Larger than…" open, ran under the card's clipping edge, out of
  // reach. So it is held to the room between its edge and the nearest
  // clipping ancestor (or the window), and scrolls inside itself past that.
  useLayoutEffect(() => {
    const m = menu.current;
    if (!open || !m) return;
    const fit = () => {
      m.style.maxHeight = "";
      let top = 0;
      let bottom = window.innerHeight;
      for (let p = m.parentElement; p; p = p.parentElement) {
        const st = getComputedStyle(p);
        if (st.overflowX === "visible" && st.overflowY === "visible") continue;
        const r = p.getBoundingClientRect();
        top = Math.max(top, r.top);
        bottom = Math.min(bottom, r.bottom);
      }
      const b = m.getBoundingClientRect();
      const room = down ? bottom - b.top : b.bottom - top;
      // At least three rows, whatever the room: the very short card scrolls.
      if (b.height > room - 4) m.style.maxHeight = `${Math.max(MENU_MIN, room - 4)}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open, larger, down]);

  const run = (rule: SelectRule, add: boolean) => {
    const { photos, selectedIds, modifiedPhotos, setSelectedIds } = useGalleryStore.getState();
    setSelectedIds(applyRule(photos, selectedIds, rule, modifiedPhotos, add));
    setOpen(false);
    setLarger(false);
  };
  const bytes = parseSize(sizeText);
  const hasLook = useLookStore((st) => st.copied !== null);

  return (
    // Docked, the root is NOT the menu's containing block: `.gallery-dock-actions`
    // is (styles.css), so the menu spans the column wherever this tile sits.
    // From the right column (Pair on puts Select there) a 192px menu hung off
    // the 252px dock and was clipped.
    <span ref={root} className={cn("inline-flex", tile ? "h-full w-full" : "relative", className)}>
      <Button
        size="default"
        className={tile ? "h-full w-full flex-col gap-1 px-1.5 py-2 text-2xs" : undefined}
        // "Select by" contains the visible "Select" (label-in-name), and
        // keeps it apart from the rail's Select tool.
        aria-label={t("gallery.selectBy.name")}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={t("gallery.selectBy.tooltip")}
        onClick={() => setOpen((o) => !o)}
      >
        <ListChecks className="h-3.5 w-3.5" />
        {/* Label and chevron stay on one line, so a tile reads "Select ▾"
            under its icon instead of stacking three rows. */}
        <span className="inline-flex items-center gap-1">
          <span className={labelClassName}>{t("gallery.selectBy")}</span>
          <ChevronDown className="h-3 w-3" />
        </span>
      </Button>
      {open && (
        <div
          id={menuId}
          ref={menu}
          role="menu"
          aria-label={t("gallery.selectBy.name")}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              setOpen(false);
            } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
              const i = items.indexOf(document.activeElement as HTMLElement);
              items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
            }
          }}
          // The bottom strip opens it UP, over the canvas. The docked column
          // opens it DOWN, over the photos: its Select button sits at the top
          // of the window, and up was off the screen (every item unreachable
          // at every docked height, measured on master 12-19-2026).
          className={cn(
            "absolute z-[var(--z-dialog)] min-w-48 overflow-y-auto overscroll-contain rounded-md border border-border bg-bg-elevated p-1 shadow-lg",
            tile ? "top-full right-0 left-0 mt-1" : down ? "top-full right-0 mt-1" : "bottom-full right-0 mb-1",
          )}
        >
          {RULES.slice(0, 3).map(({ labelKey, rule }) => (
            <Button key={labelKey} variant="ghost" role="menuitem" className={ITEM} onClick={(e) => run(rule, e.shiftKey)}>
              {t(labelKey)}
            </Button>
          ))}
          <Button variant="ghost" role="menuitem" aria-expanded={larger} className={ITEM} onClick={() => setLarger((v) => !v)}>
            {t("gallery.selectBy.larger")}
          </Button>
          {larger && (
            <form
              className="flex items-center gap-1.5 px-2 pb-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (bytes !== null) run({ kind: "larger", bytes }, false);
              }}
            >
              <input
                aria-label={t("gallery.selectBy.larger.size")}
                value={sizeText}
                onChange={(e) => setTyped(e.target.value)}
                className="h-8 w-24 rounded-sm border border-border bg-bg-primary px-2 text-xs text-theme-foreground"
              />
              <Button size="default" type="submit" disabled={bytes === null}>
                {t("gallery.selectBy.larger.apply")}
              </Button>
            </form>
          )}
          {RULES.slice(3).map(({ labelKey, rule }) => (
            <Button key={labelKey} variant="ghost" role="menuitem" className={ITEM} onClick={(e) => run(rule, e.shiftKey)}>
              {t(labelKey)}
            </Button>
          ))}
          <Button
            variant="ghost"
            role="menuitem"
            className={ITEM}
            title={t("gallery.selectBy.duplicates.tooltip")}
            onClick={() => {
              setOpen(false);
              setDupesOpen(true);
            }}
          >
            {t("gallery.selectBy.duplicates")}
          </Button>
          {/* Copy look → Paste to selected (lib/look.ts): the look travels to
              the ticks, so it sits with them. */}
          {lookActions && (
            <>
              <div role="separator" className="my-1 border-t border-border" />
              <Button
                variant="ghost"
                role="menuitem"
                className={ITEM}
                title={shortcutLabel(t("gallery.look.copy.tooltip"))}
                onClick={() => {
                  setOpen(false);
                  copyLook();
                }}
              >
                {t("gallery.look.copy")}
              </Button>
              <Button
                variant="ghost"
                role="menuitem"
                className={ITEM}
                disabled={!hasLook}
                title={hasLook ? shortcutLabel(t("gallery.look.paste.tooltip")) : t("gallery.look.paste.tooltip.empty")}
                onClick={() => {
                  setOpen(false);
                  useLookStore.getState().openPaste();
                }}
              >
                {t("gallery.look.paste")}
              </Button>
            </>
          )}
        </div>
      )}
      <FindDuplicatesDialog open={dupesOpen} onOpenChange={setDupesOpen} />
    </span>
  );
}
