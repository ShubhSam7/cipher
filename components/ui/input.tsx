import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "flex h-11 w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-4 text-base text-foreground placeholder:text-muted-foreground transition-colors focus-visible:bg-[var(--canvas)] focus-visible:outline-none focus-visible:shadow-[2px_2px_0_#111] disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:bg-[var(--error-surface)]",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
