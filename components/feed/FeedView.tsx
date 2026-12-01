"use client";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { apiFetch } from "@/lib/apiFetch";

import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from "react";
import Link from "next/link";
import { X, ArrowUpRight } from "lucide-react";
import PinnedPoll from "@/components/polls/PinnedPoll";
import FeedIntro from "@/components/feed/FeedIntro";
import PostCard from "@/components/feed/PostCard";
import TrendingTags from "@/components/feed/TrendingTags";
import { PostSkeleton } from "./PostSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { m } from "framer-motion";
import { fadeUp } from "@/lib/motion";
import { Button } from "@/components/ui/Button";
import { useUiStore } from "@/lib/store/uiStore";
import type { PostDTO, PostsResponse } from "@/lib/posts";
import { paginationSchema } from "@/lib/validation/posts";

// The page keys this by search/tag so each result set starts with fresh pagination.
/** A posts-only feed (profiles and communities) with the campus rail. `header` renders above the stream. */
export default function FeedView({ tag, community, author, query = "", showComposer = true, header }: { tag: string | null; community?: string; author?: string; query?: string; showComposer?: boolean; header?: ReactNode }) {
  const reduce = usePrefersReducedMotion();
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const activeRequest = useRef<AbortController | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const createdPosts = useUiStore((state) => state.createdPosts);
  const openComposer = useUiStore((state) => state.openComposer);

  // Starts a page request, aborting any in-flight one. State is only set in the
  // promise callbacks, so this is safe to call from an effect.
  const fetchPosts = useCallback((cursor?: string) => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    const input = paginationSchema.parse({ cursor, limit: 10 });
    const params = new URLSearchParams({ limit: String(input.limit) });
    if (input.cursor) params.set("cursor", input.cursor);
    if (tag) params.set("tag", tag);
    if (community) params.set("community", community);
    if (author) params.set("author", author);
    if (query) params.set("q", query);

    return apiFetch(`/api/v1/posts?${params}`, { credentials: "include", signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Couldn't load posts. Check your connection and try again.");
        return response.json() as Promise<PostsResponse>;
      })
      .then(data => {
        if (controller.signal.aborted) return;
        setPosts(previous => {
          if (!cursor) return data.posts;
          const existingIds = new Set(previous.map(post => post.id));
          return [...previous, ...data.posts.filter(post => !existingIds.has(post.id))];
        });
        setNextCursor(data.pagination.nextCursor);
        setHasMore(data.pagination.hasMore);
        setError(null);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Something went wrong");
      })
      .finally(() => {
        if (activeRequest.current === controller) {
          activeRequest.current = null;
          setLoading(false);
        }
      });
  }, [tag, community, author, query]);

  // `loading` starts true, so only later, user-triggered fetches need to set it.
  const refetch = useCallback((cursor?: string) => {
    setLoading(true);
    void fetchPosts(cursor);
  }, [fetchPosts]);

  useEffect(() => {
    void fetchPosts();
    return () => activeRequest.current?.abort();
  }, [fetchPosts]);

  // Merge in posts created from the dialog instead of refetching the feed.
  const visiblePosts = useMemo(() => {
    const loaded = new Set(posts.map(post => post.id));
    const extra = createdPosts.filter(
      post => (!community || post.community?.slug === community) && (!author || post.author.user_handle === author) && !loaded.has(post.id) && (!tag || post.hashtags.some(hashtag => hashtag.name === tag)) && (!query || post.content.toLowerCase().includes(query.toLowerCase()))
    );
    if (extra.length === 0) return posts;
    return [...extra, ...posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [posts, createdPosts, tag, community, author, query]);

  const loadMore = useCallback(() => {
    if (hasMore && !loading && !error && nextCursor) refetch(nextCursor);
  }, [hasMore, loading, error, nextCursor, refetch]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      entries => entries[0].isIntersecting && loadMore(),
      { rootMargin: "600px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore]);

  return (
    <div className="home-grid">
      <div className="home-main">
        <div className="feed-body flex flex-col gap-5">
          {header}
          {showComposer && <FeedIntro />}
          {(community || author) && <h2 className="sr-only">Posts</h2>}

          {!community && !author && !query && !tag && <PinnedPoll />}
          {(tag || query) && (
            <div className="search-summary" role="status">
              <p>
                {query ? <>Posts matching <strong>“{query}”</strong>{tag && <> in <span className="hashtag">#{tag}</span></>}</> : <>Showing posts tagged <span className="hashtag">#{tag}</span></>}
              </p>
              <Link href="/feed" className="btn-secondary min-h-8 px-3 text-xs"><X className="h-4 w-4" aria-hidden /> Clear</Link>
            </div>
          )}
          {query && <p><Link className="text-action" href={`/questions?${new URLSearchParams({ q: query })}`}>Search questions for “{query}” <ArrowUpRight size={16} aria-hidden /></Link></p>}

          {error && (
            <div role="alert" className="error-panel">
              <p>{error}</p>
              <Button variant="outline" size="sm" onClick={() => refetch(nextCursor ?? undefined)}>Retry</Button>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-b-2 border-[var(--ink)] pb-2">
            <p className="eyebrow">{query ? "Search results" : author ? "Posts" : "Latest conversations"}</p>
            <span className="font-mono text-[11px] font-bold">Newest first</span>
          </div>

          <div className="stream">
            {loading && visiblePosts.length === 0 && (
              <div className="stream" aria-busy="true" aria-label="Loading posts">
                {[0, 1, 2].map(i => <PostSkeleton key={i} />)}
              </div>
            )}
            {visiblePosts.map((post, index) => <m.div key={post.id} initial={reduce || index >= 10 ? false : "hidden"} animate="show" variants={fadeUp} transition={{ delay: index < 10 ? index * .03 : 0 }}><PostCard post={post} /></m.div>)}
          </div>

          {!loading && visiblePosts.length === 0 && !error && (
            <EmptyState title={query ? "No matching posts." : tag ? `No posts tagged #${tag} yet.` : author ? "Nothing posted yet." : "Nothing here yet."} body={query ? "Try a different phrase or search for a #hashtag." : author && !showComposer ? "Posts from this student will appear here." : "A conversation starts with a thought."} action={query ? <Button asChild variant="outline"><Link href="/feed">Back to feed</Link></Button> : showComposer ? <Button onClick={() => openComposer()}>Create a post</Button> : undefined} />
          )}

          <div ref={sentinel} />
          {hasMore && visiblePosts.length > 0 && (
            <div className="flex justify-center">
              {/* Fallback for when the observer doesn't fire (e.g. very tall viewports). */}
              <Button variant="outline" onClick={loadMore} disabled={loading || !!error} aria-live="polite">
                {loading ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
          {!hasMore && visiblePosts.length > 0 && (
            <div className="feed-end"><span>{query || tag ? "You’ve reached the end of these results." : "You’re all caught up."}</span><button className="text-action" onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" })}>Back to top</button></div>
          )}
        </div>
      </div>

      <aside className="home-rail" aria-label="Trending">
        <div className="rail-module"><TrendingTags activeTag={tag} refreshKey={createdPosts[0]?.id} /></div>
        <section className="rail-module rail-module--tinted" aria-labelledby="discover">
          <h2 id="discover" className="!mb-2">Discover</h2>
          <p className="serif text-[28px] leading-[1.05]">A little more campus. Find your people.</p>
          <Link href="/community" className="btn-secondary mt-4 min-h-9 text-[13px]">Explore communities <ArrowUpRight className="h-4 w-4" aria-hidden /></Link>
        </section>
      </aside>
    </div>
  );
}
