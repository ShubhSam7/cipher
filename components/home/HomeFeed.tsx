"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { apiFetch } from "@/lib/apiFetch";
import type { StreamItem, StreamQuery, StreamRange, StreamResponse, StreamSort, StreamType } from "@/lib/validation/stream";
import PostCard from "@/components/feed/PostCard";
import { PostSkeleton } from "@/components/feed/PostSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/Button";
import FilterBar from "./FilterBar";
import Composer from "./Composer";
import PollStreamCard from "./PollStreamCard";
import QuestionStreamCard from "./QuestionStreamCard";
import RightRail from "./RightRail";

type Filters = Pick<StreamQuery, "type" | "sort" | "range"> & { tag: string | null; q: string };

function StreamCard({ item }: { item: StreamItem }) {
  if (item.kind === "post") return <PostCard post={item.post} />;
  if (item.kind === "question") return <QuestionStreamCard question={item.question} />;
  return <PollStreamCard poll={item.poll} />;
}

// Which filters a newly created item belongs to, so it can appear without a refetch.
const showsKind = (type: StreamType, kind: StreamItem["kind"]) => type === "all" || (type === "questions" && kind === "question") || (type === "polls" && kind === "poll");

// The page keys this by its filters, so every filter change starts from a fresh first page.
export default function HomeFeed({ type, sort, range, tag, q }: Filters) {
  const router = useRouter();
  const [items, setItems] = useState<StreamItem[]>([]);
  const [created, setCreated] = useState<StreamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const active = useRef<AbortController | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  const setFilters = (next: Partial<{ type: StreamType; sort: StreamSort; range: StreamRange }>) => {
    const merged = { type, sort, range, ...next };
    const params = new URLSearchParams();
    if (merged.type !== "all") params.set("type", merged.type);
    if (merged.sort !== "newest") params.set("sort", merged.sort);
    if (merged.sort === "popular" && merged.range !== "week") params.set("range", merged.range);
    if (tag) params.set("tag", tag);
    if (q) params.set("q", q);
    router.push(`/feed${params.size ? `?${params}` : ""}`, { scroll: false });
  };

  const fetchPage = useCallback((after?: string) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const params = new URLSearchParams({ type, sort, range, limit: "10" });
    if (after) params.set("cursor", after);
    if (tag) params.set("tag", tag);
    if (q) params.set("q", q);
    return apiFetch(`/api/v1/stream?${params}`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error("Couldn't load the feed. Check your connection and try again."); return response.json() as Promise<StreamResponse>; })
      .then(data => {
        if (controller.signal.aborted) return;
        setItems(previous => {
          if (!after) return data.items;
          const seen = new Set(previous.map(item => `${item.kind}:${item.id}`));
          return [...previous, ...data.items.filter(item => !seen.has(`${item.kind}:${item.id}`))];
        });
        setCursor(data.pagination.nextCursor);
        setHasMore(data.pagination.hasMore);
        setError(null);
      })
      .catch(err => { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Something went wrong"); })
      .finally(() => { if (active.current === controller) { active.current = null; setLoading(false); } });
  }, [type, sort, range, tag, q]);

  useEffect(() => { void fetchPage(); return () => active.current?.abort(); }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (hasMore && !loading && !error && cursor) { setLoading(true); void fetchPage(cursor); }
  }, [hasMore, loading, error, cursor, fetchPage]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(entries => entries[0].isIntersecting && loadMore(), { rootMargin: "600px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore]);

  const visible = useMemo(() => {
    const loaded = new Set(items.map(item => `${item.kind}:${item.id}`));
    const fresh = sort === "newest" && !tag && !q ? created.filter(item => showsKind(type, item.kind) && !loaded.has(`${item.kind}:${item.id}`)) : [];
    return [...fresh, ...items];
  }, [items, created, sort, type, tag, q]);

  const empty = type === "questions" ? { title: "No questions yet.", body: "Ask the first one from the box above." }
    : type === "polls" ? { title: "No polls yet.", body: "Start one from the Poll tab above." }
    : type === "trending" ? { title: "Nothing trending right now.", body: "Hashtags used this month show up here." }
    : sort === "popular" ? { title: "Quiet stretch.", body: "Nothing has picked up likes or replies in this range yet." }
    : { title: q || tag ? "No matches." : "Nothing here yet.", body: q || tag ? "Try a different word or #hashtag." : "A conversation starts with a thought." };

  return (
    <div className="home-grid">
      <div className="home-main">
        <h1 className="sr-only">Home feed</h1>
        <FilterBar type={type} sort={sort} range={range} onChange={setFilters} />
        <Composer initialMode={type === "polls" ? "poll" : type === "questions" ? "question" : "post"} onCreated={item => setCreated(previous => [item, ...previous])} />

        {(tag || q) && <div className="search-summary mb-3" role="status">
          <p>{q ? <>Results for <strong>“{q}”</strong>{tag && <> in <span className="hashtag">#{tag}</span></>}</> : <>Tagged <span className="hashtag">#{tag}</span></>}</p>
          <Link href="/feed" className="flex items-center gap-1 rounded-lg p-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"><X className="h-4 w-4" aria-hidden /> Clear</Link>
        </div>}

        {error && <div role="alert" className="mb-3 flex items-center justify-between gap-4 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-destructive">
          <p>{error}</p><Button variant="outline" size="sm" onClick={() => { setLoading(true); void fetchPage(cursor ?? undefined); }}>Retry</Button>
        </div>}

        <div className="stream">
          {loading && visible.length === 0 && <div aria-busy="true" aria-label="Loading feed">{[0, 1, 2].map(i => <PostSkeleton key={i} />)}</div>}
          {visible.map(item => <StreamCard key={`${item.kind}:${item.id}`} item={item} />)}
        </div>
        {!loading && visible.length === 0 && !error && <EmptyState title={empty.title} body={empty.body} />}

        <div ref={sentinel} />
        {hasMore && visible.length > 0 && <div className="flex justify-center pt-4">
          <Button variant="outline" onClick={loadMore} disabled={loading || !!error} aria-live="polite">{loading ? "Loading…" : "Load more"}</Button>
        </div>}
        {!hasMore && visible.length > 0 && <p className="feed-end">You’re all caught up.</p>}
      </div>
      <RightRail activeTag={tag} />
    </div>
  );
}
