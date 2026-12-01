"use client";

import { useEffect } from "react";
import { useUiStore } from "@/lib/store/uiStore";
import { useGuestGate } from "@/components/ViewerContext";

/** N: new post · /: search. Ignored while typing. */
export default function Shortcuts() {
  const gate = useGuestGate();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (document.querySelector("[role='dialog']")) return;
      const key = event.key.toLowerCase();
      const ui = useUiStore.getState();
      if (key === "n") {
        event.preventDefault();
        if (gate("post")) return;
        ui.openComposer();
      } else if (key === "/") {
        event.preventDefault();
        const field = document.getElementById("strip-search") as HTMLInputElement | null;
        if (field && field.offsetParent) field.focus(); else ui.setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gate]);
  return null;
}
