"use client";

import { Search } from "lucide-react";
import { useUiStore } from "@/lib/store/uiStore";
import type { StreamRange, StreamSort, StreamType } from "@/lib/validation/stream";

const TYPES: { value: StreamType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "questions", label: "Questions" },
  { value: "polls", label: "Polls" },
  { value: "trending", label: "Trending" },
];
const RANGES: { value: StreamRange; label: string }[] = [
  { value: "day", label: "Today" },
  { value: "week", label: "1 week" },
  { value: "month", label: "1 month" },
];

export default function FilterBar({ type, sort, range, onChange }: {
  type: StreamType; sort: StreamSort; range: StreamRange;
  onChange: (next: Partial<{ type: StreamType; sort: StreamSort; range: StreamRange }>) => void;
}) {
  const openSearch = useUiStore(state => state.setSearchOpen);
  return (
    <div className="filter-bar">
      <div className="pill-row" role="group" aria-label="Show">
        {TYPES.map(option => <button key={option.value} type="button" className="pill" aria-pressed={type === option.value} onClick={() => onChange({ type: option.value })}>{option.label}</button>)}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="pill-group" role="group" aria-label="Sort">
          <button type="button" className="pill" aria-pressed={sort === "newest"} onClick={() => onChange({ sort: "newest" })}>Newest</button>
          <button type="button" className="pill" aria-pressed={sort === "popular"} onClick={() => onChange({ sort: "popular" })}>Popular</button>
        </div>
        {sort === "popular" && <select aria-label="Popular in" className="range-select" value={range} onChange={event => onChange({ range: event.target.value as StreamRange })}>
          {RANGES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>}
        <button type="button" className="pill" aria-label="Search" onClick={() => openSearch(true)}><Search size={15} aria-hidden /><span className="kbd mono hidden sm:inline">⌘K</span></button>
      </div>
    </div>
  );
}
