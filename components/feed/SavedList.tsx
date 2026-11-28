"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiJSON } from "@/lib/apiFetch";
import type { PostDTO } from "@/lib/posts";
import PostCard from "@/components/feed/PostCard";
import { PostSkeleton } from "@/components/feed/PostSkeleton";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/Button";

interface SavedResponse { posts: PostDTO[]; pagination: { hasMore: boolean; nextCursor: string | null }; total: number }

export default function SavedList() {
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((after?: string) => {
    const params = new URLSearchParams({ limit: "10", ...(after ? { cursor: after } : {}) });
    return apiJSON<SavedResponse>(`/api/v1/saved?${params}`)
      .then(data => {
        setPosts(previous => after ? [...previous, ...data.posts.filter(post => !previous.some(seen => seen.id === post.id))] : data.posts);
        setCursor(data.pagination.nextCursor);
        setHasMore(data.pagination.hasMore);
        setError(null);
      })
      .catch(err => setError(err instanceof Error ? err.message : "Couldn't load saved posts"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="page-stack">
      <PageHeader title="Saved" tone="sun" description="Posts you bookmarked. Only you can see this list." />
      {error && <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-destructive"><p>{error}</p><Button variant="outline" size="sm" onClick={() => { setLoading(true); void load(); }}>Retry</Button></div>}
      <div className="stream">
        {loading && posts.length === 0 && [0, 1, 2].map(i => <PostSkeleton key={i} />)}
        {posts.map(post => <PostCard key={post.id} post={post} onUnsave={() => setPosts(previous => previous.filter(item => item.id !== post.id))} />)}
      </div>
      {!loading && !error && posts.length === 0 && <EmptyState tone="sun" title="Nothing saved yet." body="Tap the bookmark on any post to keep it here." action={<Button asChild variant="outline"><Link href="/feed">Browse the feed</Link></Button>} />}
      {hasMore && <div className="flex justify-center"><Button variant="outline" disabled={loading} onClick={() => { setLoading(true); void load(cursor ?? undefined); }}>{loading ? "Loading…" : "Load more"}</Button></div>}
    </div>
  );
}
