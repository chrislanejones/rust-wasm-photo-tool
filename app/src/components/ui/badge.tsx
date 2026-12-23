// shadcn/ui's Badge, in this app's tokens: a small labeled chip. The Beta pill
// (beta-badge.tsx) keeps its own accent fill; this is the neutral one.
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border text-xs font-semibold [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** Placed: a raised chip. */
        default: "border-border bg-bg-elevated text-text-primary",
        /** On offer: the quieter surface. */
        secondary: "border-transparent bg-bg-tertiary text-text-secondary",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
