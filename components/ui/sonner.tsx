"use client";

import { CircleCheck, CircleAlert } from "lucide-react";
import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="bottom-center"
      icons={{ success: <CircleCheck size={18} className="text-[var(--success)]"/>, error: <CircleAlert size={18} className="text-destructive"/> }}
      toastOptions={{
        classNames: {
          toast: "!bg-[var(--canvas)] !text-[var(--ink)] !border-2 !border-[var(--ink)] !rounded-xl !shadow-[4px_4px_0_#111] !font-sans",
          description: "!text-muted-foreground",
          actionButton: "!bg-[var(--lime)] !text-[var(--ink)] !border-2 !border-[var(--ink)] !rounded-lg !font-bold",
        },
      }}
    />
  );
}
