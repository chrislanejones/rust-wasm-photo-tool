// The long-standing canvas context menu. It opens when the compact menu
// can't: with no document, while a pasted image is being placed, and for a
// tile with no compact menu (Create's hidden Select objects).
//
// Its history and zoom are the App-wide row every canvas menu shares
// (menuControls' AppWideRow): Undo · Redo pinned left, Zoom out · % · Zoom in
// pinned right, the top bar's own buttons (Chris, 12-03: "two button groups,
// one on the left and one on the right … this is for the right click"). They
// replaced four plain rows. Each button is a menu item, so the arrow keys
// reach them in screen order, and pressing one keeps the menu open.
import {
  Archive,
  Clipboard,
  Command as CommandIcon,
  Copy,
  Download,
  MousePointer2,
  Pipette,
  RotateCcw,
  Trash2,
  Scan,
} from "lucide-react";
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from "@/components/ui/context-menu";
import { ShapeZOrderMenuItems } from "@/features/canvas/ShapeZOrderMenuItems";
import type { ShapeZOrderMenu } from "@/hooks/useShapeZOrderMenu";
import type { CanvasMenuCommands } from "./CompactCanvasMenu";
import { shortcutLabel } from "@/lib/platform";
import { activateTransform } from "@/features/tools/activateSubTool";
import { AppWideRow, MenuSection } from "./menuControls";

export function FallbackCanvasMenu({
  commands: c,
  shapeZMenu,
}: {
  commands: CanvasMenuCommands;
  shapeZMenu: ShapeZOrderMenu;
}) {
  return (
    <ContextMenuContent className="w-72">
      {/* Shape stacking. Renders only when the right-click landed on a
          shape on the active layer, so it sits above the general actions
          the way object actions do in other editors -- and is simply
          absent on empty canvas. It brings its own separators, so this
          block reads correctly whether or not it draws anything. */}
      <ShapeZOrderMenuItems menu={shapeZMenu} trailingSeparator />
      {/* First, so the arrow keys start on Undo. The groups sit on the
          menu's own padding, flush left and flush right. */}
      <div className="pb-1">
        <MenuSection label="App-wide">
          <AppWideRow commands={c} menuItems className="px-0" />
        </MenuSection>
      </div>
      <ContextMenuSeparator />
      <ContextMenuItem onClick={c.copyRegion} disabled={!c.hasImage || !c.hasActiveRegion}>
        <Copy className="h-4 w-4 mr-2" /> Copy Selection
        <ContextMenuShortcut>{shortcutLabel("Ctrl+C")}</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem onClick={c.copyToClipboard} disabled={!c.hasImage}>
        <Clipboard className="h-4 w-4 mr-2" /> Copy to Clipboard
        <ContextMenuShortcut>{shortcutLabel("Ctrl+Shift+C")}</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem onClick={c.exportImage} disabled={!c.hasImage}>
        <Download className="h-4 w-4 mr-2" /> Export {c.exportFormatLabel}
      </ContextMenuItem>
      {c.photoCount > 1 && (
        <ContextMenuItem onClick={c.exportAll}>
          <Archive className="h-4 w-4 mr-2" /> Export All (ZIP)
        </ContextMenuItem>
      )}
      <ContextMenuSeparator />
      <ContextMenuItem onClick={c.activateEyedropper} disabled={!c.hasImage}>
        <Pipette className="h-4 w-4 mr-2" /> Activate Eyedropper
      </ContextMenuItem>
      <ContextMenuItem onClick={c.selectObjects} disabled={!c.hasImage}>
        <MousePointer2 className="h-4 w-4 mr-2" /> Select Objects
        <ContextMenuShortcut>V</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem onClick={c.flipHorizontal} disabled={!c.hasImage}>
        <RotateCcw className="h-4 w-4 mr-2" /> Flip Horizontal
      </ContextMenuItem>
      <ContextMenuItem onClick={() => activateTransform()} disabled={!c.hasImage}>
        <Scan className="h-4 w-4 mr-2" /> Transform Layer
      </ContextMenuItem>
      <ContextMenuSeparator />
      {/* The "do anything" entry point used to sit at the very top of this
          menu, which put the least-used item on a destructive screen: the
          finger that lands here by habit is usually reaching for something
          below, and the top row was never where it was. It lives here
          instead — the last thing above Delete, which is where a catch-all
          belongs when the row under it removes the photo. */}
      <ContextMenuItem onClick={c.openCommandPalette}>
        <CommandIcon className="h-4 w-4 mr-2" /> Command Palette
        <ContextMenuShortcut>{shortcutLabel("Alt+,")}</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem
        onClick={c.requestDeleteImage}
        disabled={!c.activePhotoId}
        className="text-destructive focus:text-destructive"
      >
        <Trash2 className="h-4 w-4 mr-2" /> Delete image
      </ContextMenuItem>
    </ContextMenuContent>
  );
}
