import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        default: "button-primary bg-primary text-primary-foreground hover:bg-[var(--accent-hover)] active:bg-[var(--accent-pressed)]",
        outline:
          "border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--cobalt)] hover:text-[var(--cobalt)]",
        soft: "bg-[var(--tone-soft)] text-[var(--tone-ink)] hover:brightness-95",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "text-[var(--ink)] hover:bg-[var(--surface)] hover:text-[var(--cobalt)]",
        link: "underline-offset-4 hover:underline text-brand",
        destructive: "border border-destructive bg-[var(--error-surface)] text-destructive hover:bg-[var(--error-surface)]/80",
      },
      size: {
        default: "min-h-11 py-2 px-4",
        sm: "min-h-11 px-3",
        lg: "min-h-12 px-6 text-base",
        icon: "h-11 w-11 shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
