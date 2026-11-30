"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { feedSearchHref } from "@/lib/search";
import { MAX_SEARCH_LENGTH } from "@/lib/validation/search";
import type { StreamRange } from "@/lib/validation/stream";

export type FeedSort = "newest" | "popular" | "discussed";
const SORTS: { value: FeedSort; label: string }[] = [{ value: "newest", label: "Latest" }, { value: "popular", label: "Top" }, { value: "discussed", label: "Discussed" }];
const RANGES: { value: StreamRange; label: string }[] = [{ value: "day", label: "Today" }, { value: "week", label: "1 week" }, { value: "month", label: "1 month" }];

export default function ControlStrip({ sort, range, query, composerOpen, onSort, onToggleComposer }: {
  sort: FeedSort; range: StreamRange; query: string; composerOpen: boolean;
  onSort: (next: { sort?: FeedSort; range?: StreamRange }) => void;
  onToggleComposer: () => void;
}) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  return (
    <div className="control-strip">
      <div className="sort-tabs" role="group" aria-label="Sort">
        {SORTS.map(option => <button key={option.value} type="button" className="sort-tab" aria-pressed={sort === option.value} onClick={() => onSort({ sort: option.value })}>{option.label}</button>)}
        {sort !== "newest" && <select aria-label="Time range" className="range-select ml-1" value={range} onChange={event => onSort({ range: event.target.value as StreamRange })}>
          {RANGES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>}
      </div>
      <form role="search" className="strip-search" onSubmit={event => { event.preventDefault(); router.push(feedSearchHref(value)); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <label htmlFor="strip-search" className="sr-only">Search posts, questions and #tags</label>
        <input id="strip-search" type="search" value={value} maxLength={MAX_SEARCH_LENGTH} placeholder="search posts, #tags…" onChange={event => setValue(event.target.value)} />
        <span className="keycap text-[var(--muted-ink)]" aria-hidden>/</span>
      </form>
      <button type="button" className="cobalt-btn" aria-expanded={composerOpen} aria-controls="composer" onClick={onToggleComposer}>
        {composerOpen ? <X size={15} aria-hidden /> : <Plus size={15} aria-hidden />}{composerOpen ? "Close" : "New Post"}<span className="keycap hidden sm:inline-flex" aria-hidden>N</span>
      </button>
    </div>
  );
}
