"use client";
import { toast } from "sonner";

/**
 * Phones get the native share sheet; desktops copy the link, because the desktop share sheet
 * (macOS Chrome) gives no feedback and looks like nothing happened.
 */
export async function shareLink(path: string, title: string) {
  const url = new URL(path, window.location.origin).toString();
  const touch = window.matchMedia?.("(pointer: coarse)").matches;
  try {
    if (touch && navigator.share) { await navigator.share({ title, url }); return; }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    toast.error("Couldn't copy the link");
  }
}
