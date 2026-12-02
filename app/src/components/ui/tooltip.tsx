"use client"

import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/lib/utils"
import { shortcutLabel } from "@/lib/platform"

const TooltipProvider = TooltipPrimitive.Provider

const Tooltip = TooltipPrimitive.Root

const TooltipTrigger = TooltipPrimitive.Trigger

// PORTALLED, and that is the whole point. Rendered inline, the content stays
// inside whatever panel its trigger lives in — and a panel is its own stacking
// context, so `z-[var(--z-dialog)]` (50) only ever competed with that panel's own
// children. A tooltip in the Tools panel therefore rendered UNDER the Gallery
// panel (both --z-panel, gallery later in the DOM), no matter how high its
// z-index went. The portal lifts it to <body>, where the z token means what it
// says. Bumping the number would not have fixed this.
const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        "z-[var(--z-dialog)] overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[--radix-tooltip-content-transform-origin]",
        className
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
))
TooltipContent.displayName = TooltipPrimitive.Content.displayName

/** What a toolbar-style button's hover hint says: its name and, when it has
 *  one, the keyboard shortcut. `label` defaults to the button's own label. */
export interface ButtonHint {
  label?: string
  shortcut?: string
}

/** The ONE spelling of a button's hover hint — bold name, shortcut beneath.
 *  The top bar, the master bar and every ToggleButtonGroup used to write this
 *  block out themselves, and the master bar's copy had drifted to a smaller
 *  name than the other five. */
function HintTooltip({
  label,
  shortcut,
  children,
}: {
  label: React.ReactNode
  shortcut?: string
  children: React.ReactElement
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom">
        <p className="font-semibold">{label}</p>
        {shortcut && <p className="text-muted-foreground text-xs">{shortcutLabel(shortcut)}</p>}
      </TooltipContent>
    </Tooltip>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, HintTooltip }
