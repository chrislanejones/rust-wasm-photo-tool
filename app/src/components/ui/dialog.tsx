"use client"

import * as React from "react"
import { PanelDensityBoundary } from "@/components/ui/panel-density"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DIALOG_OVERLAY } from "@/lib/styles"

const Dialog = DialogPrimitive.Root

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(DIALOG_OVERLAY, "z-[var(--z-dialog)]", className)}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

/** Width/style presets for `DialogContent`:
 *  - `sm` — the compact notice card (icon/title/copy/one button; the old
 *    SmallDialog look): narrow, extra-rounded, centered text, card surface.
 *  - `default` — the standard editor dialog (max-w-lg).
 *  - `xl` — the large editor sheet (Settings, Diagnostics; the old Modal
 *    width): ≤760px wide, consumers add their own height/flex classes.
 *  - `sheet` — a bottom sheet, edge to edge, for the PHONE surface. Same
 *    dialog: same overlay, same focus trap, same Escape. Only the anchor moves,
 *    from the center of the viewport to the bottom edge, so the controls land
 *    in the thumb's reach instead of under it. It lives here rather than as a
 *    class incantation at the call site because the base string above already
 *    pins `left/top/translate/max-w/rounded`, and overriding five positioning
 *    utilities from outside is exactly the drift `ui/dialog` is converging to
 *    prevent. Column FLEX rather than the base's grid, so a consumer that caps
 *    the sheet's height can hand the leftover room to one scrolling child
 *    (`min-h-0 flex-1`); grid's auto rows size to content and simply overflow a
 *    max-height instead of shrinking. Consumers set that cap — the content
 *    decides how tall a sheet should be.
 *  - `fullscreen` — the whole window, no card: the full-screen gallery. Same
 *    dialog again (overlay, trap, Escape, focus restore), so a viewer that
 *    covers the app is not a hand-built one. Column flex, like `sheet`. */
const dialogContentSizes = {
  sm: "block max-w-xs rounded-2xl bg-card p-6 text-center shadow-panel",
  default: "",
  xl: "max-w-[760px]",
  sheet:
    "bottom-0 left-0 top-auto flex max-w-none translate-x-0 translate-y-0 flex-col rounded-b-none rounded-t-2xl",
  fullscreen:
    "inset-0 left-0 top-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col rounded-none border-0 bg-bg-primary shadow-none",
} as const

interface DialogContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  size?: keyof typeof dialogContentSizes
  /** Extra classes for the backdrop (e.g. a z-index or blur override). */
  overlayClassName?: string
}

/** Point every ref in `refs` at the same node. Radix ships this as
 *  `@radix-ui/react-compose-refs`, but that is only a transitive dependency
 *  here, so the three lines live locally rather than being imported from a
 *  package nothing declares. */
function composeRefs<T>(...refs: Array<React.Ref<T> | undefined>) {
  return (node: T) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node)
      else if (ref) (ref as React.MutableRefObject<T | null>).current = node
    }
  }
}

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(({
  className,
  overlayClassName,
  size = "default",
  children,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}, ref) => {
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  // Where focus was when the dialog opened, so it can be put back on close.
  const restoreRef = React.useRef<HTMLElement | null>(null)
  return (
  <DialogPortal>
    <DialogOverlay className={overlayClassName} />
    <DialogPrimitive.Content
      ref={composeRefs<HTMLDivElement>(ref, contentRef)}
      // ── Focus management ────────────────────────────────────────────────
      // Measured in a browser (NIGHT JOB III, then again V) rather than
      // assumed: this primitive used to prevent open-autofocus and claim in a
      // comment that "focus moves into the dialog container instead". It did
      // not. Focus stayed on whatever opened the dialog, which is OUTSIDE
      // Radix's FocusScope, so the trap never engaged and Tab walked the page
      // behind the backdrop. That wrong comment is why the bug survived, so
      // it is gone.
      //
      // What the primitive does give you for free: Escape, scroll lock, and
      // aria-labelledby (when a DialogTitle is present). The three below are
      // the ones it does not.
      //
      // 1. aria-modal. Radix signals modality by aria-hiding the content's
      //    siblings, but #root measurably does NOT get aria-hidden here, so
      //    assistive tech could still reach the app behind. State it.
      aria-modal={true}
      // 2. The trap. preventDefault suppresses the on-open accent ring on the
      //    first button (the original intent), then focus moves to the content
      //    container, which already carries tabindex="-1". THAT is what arms
      //    the trap, Escape's focus context, and restore-on-close.
      onOpenAutoFocus={(e) => {
        e.preventDefault()
        // Capture BEFORE moving focus — still whatever opened us.
        restoreRef.current = document.activeElement as HTMLElement | null
        contentRef.current?.focus()
        onOpenAutoFocus?.(e)
      }}
      // 3. Restore. Radix restores focus to DialogTrigger; this app almost
      //    never uses one — dialogs open from store flags, shortcuts and the
      //    command palette — so the restore resolved to null and focus fell to
      //    <body> and stayed there. Put it back explicitly so it does not
      //    depend on where focus happened to sit inside the dialog.
      onCloseAutoFocus={(e) => {
        e.preventDefault()
        restoreRef.current?.focus()
        restoreRef.current = null
        onCloseAutoFocus?.(e)
      }}
      className={cn(
        "fixed left-[50%] top-[50%] z-[var(--z-dialog)] grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-0 overflow-hidden rounded-xl border border-border bg-bg-secondary p-0 text-text-primary shadow-2xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]",
        dialogContentSizes[size],
        className
      )}
      {...props}
    >
      {/* A dialog opened from a Tools panel keeps its own layout: React
          context crosses the portal, the panel's adaptive density must not
          (components/ui/panel-density.tsx). */}
      <PanelDensityBoundary>{children}</PanelDensityBoundary>
    </DialogPrimitive.Content>
  </DialogPortal>
  )
})
DialogContent.displayName = DialogPrimitive.Content.displayName

// Header bar: title (+ optional subtitle) on the left, a boxed close on the
// right, with a divider under it. The close lives here so every dialog gets a
// consistent header without each one rendering its own X.
const DialogHeader = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  const t = useT()
  return (
  <div
    className={cn(
      "flex items-center justify-between gap-3 border-b border-border px-5 py-3",
      className
    )}
    {...props}
  >
    <div className="flex min-w-0 flex-col gap-1 text-left">{children}</div>
    <DialogPrimitive.Close asChild>
      <Button size="tiny" className="shrink-0" aria-label={t("dialog.close")} data-slot="dialog-close">
        <X className="h-4 w-4" />
      </Button>
    </DialogPrimitive.Close>
  </div>
  )
}
DialogHeader.displayName = "DialogHeader"

// Middle content (description, form controls). Sits between the header and the
// footer with its own padding.
const DialogBody = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("px-5 py-4", className)} {...props} />
)
DialogBody.displayName = "DialogBody"

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    data-slot="dialog-footer"
    className={cn(
      "flex flex-col-reverse gap-2 border-t border-border px-5 py-3.5 sm:flex-row sm:justify-end",
      className
    )}
    {...props}
  />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    // text-secondary, not text-muted. Measured from computed styles on a real
    // build (Night 5, 09-26-2026): muted is 3.65:1 on the light theme's
    // dialog surface, under WCAG AA's 4.5:1 for 14px text, and it sat under
    // EVERY dialog in the app. secondary is 6.99:1 light and 8.56:1 dark.
    // Two call sites had patched it locally (the mobile settings sheet and the
    // parked screen); both overrides are gone, so this is the one place the
    // colour is decided. A test fails if a call site sets it again.
    className={cn("text-sm leading-relaxed text-text-secondary", className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
