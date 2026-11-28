"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useUiStore } from "@/lib/store/uiStore";
import { feedSearchHref } from "@/lib/search";
import { MAX_SEARCH_LENGTH } from "@/lib/validation/search";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/** ⌘K / Ctrl+K search, available on every signed-in page. */
export default function SearchDialog() {
  const router = useRouter();
  const open = useUiStore(state => state.isSearchOpen);
  const setOpen = useUiStore(state => state.setSearchOpen);
  const [value, setValue] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); setOpen(!useUiStore.getState().isSearchOpen); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg p-0">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Search posts, questions and polls, or type a #hashtag.</DialogDescription>
        <form role="search" className="flex items-center gap-3 px-4 py-3" onSubmit={event => { event.preventDefault(); setOpen(false); router.push(feedSearchHref(value)); setValue(""); }}>
          <Search size={18} className="shrink-0 text-muted-foreground" aria-hidden />
          <label htmlFor="global-search" className="sr-only">Search</label>
          <input id="global-search" autoFocus type="search" value={value} maxLength={MAX_SEARCH_LENGTH} onChange={event => setValue(event.target.value)}
            placeholder="Search posts, questions, polls or #tags" className="min-h-11 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground" />
          <span className="kbd mono hidden sm:inline">↵</span>
        </form>
      </DialogContent>
    </Dialog>
  );
}
