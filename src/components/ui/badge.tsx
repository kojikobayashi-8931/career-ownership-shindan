import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium leading-5 whitespace-nowrap [&_svg]:size-3.5",
  {
    variants: {
      variant: {
        navy: "bg-navy text-white",
        teal: "bg-teal-50 text-teal-700",
        outline: "border border-line text-ink",
        muted: "bg-surface text-muted",
        ok: "bg-ok-50 text-ok",
        ng: "bg-ng-50 text-ng",
        warn: "bg-warn-50 text-warn",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
