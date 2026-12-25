import { BringToFront, ChevronDown, ChevronUp, SendToBack } from "lucide-react";
import {
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from "@/components/ui/context-menu";
import type { ZMove } from "@/lib/shapeZOrder";
import { shortcutLabel } from "@/lib/platform";
import type { ShapeZOrderMenu } from "@/hooks/useShapeZOrderMenu";
import { t, useT } from "@/lib/i18n";

/** The four stacking moves, top of the menu = top of the stack. Shortcuts are
 *  the selected-shape chords from `useDrawingTools`; they act on the SELECTED
 *  shape where the menu acts on the right-clicked one, which is why both
 *  surfaces exist. Exported for the compact canvas menu (canvasMenu/), which
 *  offers the same four moves as buttons rather than menu items. */
export const SHAPE_Z_MOVES: readonly {
  dir: ZMove;
  label: string;
  shortcut: string;
  Icon: typeof BringToFront;
  /** Shown as `title` when the move is unavailable. */
  why: string;
}[] = [
  {
    dir: "front",
    get label() {
      return t("canvas.stack.front");
    },
    shortcut: "Ctrl+Shift+Alt+↑",
    Icon: BringToFront,
    get why() {
      return t("canvas.stack.atFront");
    },
  },
  {
    dir: "forward",
    get label() {
      return t("canvas.stack.forward");
    },
    shortcut: "Ctrl+Shift+↑",
    Icon: ChevronUp,
    get why() {
      return t("canvas.stack.atFront");
    },
  },
  {
    dir: "backward",
    get label() {
      return t("canvas.stack.backward");
    },
    shortcut: "Ctrl+Shift+↓",
    Icon: ChevronDown,
    get why() {
      return t("canvas.stack.atBack");
    },
  },
  {
    dir: "back",
    get label() {
      return t("canvas.stack.back");
    },
    shortcut: "Ctrl+Shift+Alt+↓",
    Icon: SendToBack,
    get why() {
      return t("canvas.stack.atBack");
    },
  },
];

/**
 * Shape stacking for the canvas context menu.
 *
 * Renders NOTHING when the right-click did not land on a shape on the active
 * layer. That is deliberate: four permanently-dead items on empty canvas read
 * as a broken menu, where their absence reads as "not applicable here".
 *
 * It is the FIRST block in the canvas menu, so it draws no leading separator
 * (a menu must not open on a bare rule). With `trailingSeparator` it draws the
 * one after itself, so the caller never has to know whether it rendered.
 */
export function ShapeZOrderMenuItems({
  menu,
  trailingSeparator = false,
}: {
  menu: ShapeZOrderMenu;
  /** Draw a separator AFTER the block, so what follows reads as its own group. */
  trailingSeparator?: boolean;
}) {
  useT(); // SHAPE_Z_MOVES follows the language
  if (menu.targetId === null) return null;
  return (
    <>
      {SHAPE_Z_MOVES.map(({ dir, label, shortcut, Icon, why }) => {
        const enabled = menu.can(dir);
        return (
          <ContextMenuItem
            key={dir}
            onClick={() => menu.move(dir)}
            disabled={!enabled}
            title={enabled ? label : why}
          >
            <Icon className="h-4 w-4 mr-2" /> {label}
            <ContextMenuShortcut>{shortcutLabel(shortcut)}</ContextMenuShortcut>
          </ContextMenuItem>
        );
      })}
      {trailingSeparator && <ContextMenuSeparator />}
    </>
  );
}
