import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Press feedback lives on pointer-down (:active), not on release.
const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 select-none whitespace-nowrap",
    "font-sans font-semibold text-ui rounded-[var(--radius-control)]",
    "transition-[transform,background-color,border-color,color] duration-[var(--duration-quick)] ease-[var(--ease-out-soft)]",
    "active:scale-[0.97] active:duration-[var(--duration-press)]",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:size-5 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: "bg-emerald text-on-emerald hover:bg-emerald-hover",
        secondary: "bg-paper-raised text-ink border border-rule-strong hover:border-ink-3",
        quiet: "bg-transparent text-ink-2 hover:text-ink hover:bg-paper-sunk",
        danger: "bg-transparent text-danger border border-danger/40 hover:bg-danger-soft",
      },
      size: {
        md: "min-h-12 px-5",
        sm: "min-h-11 px-4 text-small",
        icon: "size-11",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, block, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size, block }), className)} {...props} />;
}

export { buttonVariants };
