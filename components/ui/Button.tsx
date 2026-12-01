import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-bold disabled:opacity-55 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        // Pressable variants get their border, shadow and press physics from globals.css.
        default: "btn-primary",
        outline: "btn-secondary",
        dark: "btn-dark",
        soft: "btn-secondary bg-[var(--tone-soft)]",
        secondary: "btn-secondary bg-[var(--paper)]",
        ghost: "rounded-xl border-2 border-transparent hover:border-[var(--ink)] hover:bg-[var(--paper)]",
        link: "underline decoration-2 underline-offset-4 hover:bg-[var(--yellow)]",
        destructive: "btn-secondary bg-[var(--pink)]",
      },
      size: {
        default: "min-h-11 px-4",
        sm: "min-h-10 px-3",
        lg: "min-h-12 px-6 text-base",
        icon: "h-11 w-11 shrink-0 px-0",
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
