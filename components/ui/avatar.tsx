"use client";

import { cn } from "@/lib/utils";
import { Identicon } from "./Identicon";

const sizes = { sm: 20, md: 28, lg: 72 } as const;

// Every pseudonym is shown as its deterministic geometric identicon.
export function UserAvatar({
  handle,
  size = "md",
  className,
}: {
  handle: string;
  src?: string | null;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return <Identicon seed={handle} size={sizes[size]} className={cn(className)} />;
}
