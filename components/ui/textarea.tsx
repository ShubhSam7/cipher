import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-20 w-full resize-none rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] p-4 text-base text-foreground placeholder:text-muted-foreground transition-colors focus-visible:bg-[var(--canvas)] focus-visible:outline-none focus-visible:shadow-[2px_2px_0_#111] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

export { Textarea };
