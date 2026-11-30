"use client";
import { apiFetch } from "@/lib/apiFetch";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowBigUp, Bookmark, MessageSquare } from "lucide-react";
import CommentSection from "@/components/feed/CommentSection";
import { useUiStore } from "@/lib/store/uiStore";
import { postLikeSchema } from "@/lib/validation/posts";
import type { PostDTO } from "@/lib/posts";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/avatar";
import RelativeTime from "@/components/RelativeTime";

const CLAMP_CHARS = 320;

interface PostCardProps {
  post: PostDTO;
  // Called after the viewer unsaves the post, e.g. to drop it from the Saved list.
  onUnsave?: () => void;
  // On the post page the card is the page itself, so it shouldn't link to itself.
  isDetail?: boolean;
}

function PostContent({ content }: { content: string }) {
  return content.split(/(#\w+)/g).map((part, index) =>
    /^#\w+$/.test(part) ? (
      <Link
        key={index}
        href={`/feed?tag=${encodeURIComponent(part.slice(1).toLowerCase())}`}
        className="relative z-10 hashtag hover:underline"
      >
        {part}
      </Link>
    ) : (
      part
    )
  );
}

export default function PostCard({ post, isDetail = false, onUnsave }: PostCardProps) {
  const [likes, setLikes] = useState(post.likeCount);
  const [isLiked, setIsLiked] = useState(post.isLikedByUser);
  const [isLoading, setIsLoading] = useState(false);
  const [pop, setPop] = useState(false);
  const [expanded, setExpanded] = useState(isDetail);
  const [repliesOpen, setRepliesOpen] = useState(false);
  // Hot: picked up real engagement (a reply counts double).
  const hot = likes + 2 * post.commentCount >= 10;
  const href = `/post/${post.id}`;
  const author = `u/${post.author.user_handle}`;
  const isLong = post.content.length > CLAMP_CHARS;

  const handleLike = async () => {
    if (isLoading) return;
    const previous = { likes, isLiked };
    setIsLoading(true);
    setPop(!isLiked);
    setIsLiked(!isLiked);
    setLikes(isLiked ? likes - 1 : likes + 1);

    try {
      const response = await apiFetch("/api/v1/postlikes", {
        method: isLiked ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(postLikeSchema.parse({ postId: post.id })),
      });
      if (!response.ok) throw new Error();
    } catch {
      setIsLiked(previous.isLiked);
      setLikes(previous.likes);
      toast.error("Couldn't update like. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const [isSaved, setIsSaved] = useState(post.isSavedByUser);
  const [saving, setSaving] = useState(false);
  const refreshSaved = useUiStore(state => state.refreshSaved);
  const handleSave = async () => {
    if (saving) return;
    const next = !isSaved;
    setSaving(true);
    setIsSaved(next);
    try {
      const response = await apiFetch("/api/v1/saved", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(postLikeSchema.parse({ postId: post.id })),
      });
      if (!response.ok) throw new Error();
      refreshSaved();
      if (!next) onUnsave?.();
      toast.success(next ? "Saved" : "Removed from saved");
    } catch {
      setIsSaved(!next);
      toast.error("Couldn't update saved posts. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className={cn("card", !isDetail && "card--linked", isDetail && "post-entry--detail")}>
      {!isDetail && (
        <Link href={href} className="absolute inset-0 rounded-2xl" aria-label={`Open post by ${author}`} />
      )}

      <header className="card-head">
        <p className="card-meta">
          <UserAvatar handle={post.author.user_handle} size="sm" />
          <Link href={`/u/${post.author.user_handle}`} className="handle relative z-10">{post.author.user_handle}</Link>
          {post.community
            ? <Link href={`/c/${post.community.slug}`} className="channel-tag relative z-10">#{post.community.slug}</Link>
            : <span className="channel-tag">#general</span>}
          <RelativeTime date={post.createdAt} />
          {hot && <span className="hot-badge">HOT</span>}
        </p>
      </header>

      <p className={cn("card-body", isLong && !expanded && "line-clamp-6")}>
        <PostContent content={post.content} />
      </p>
      {isLong && !isDetail && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="relative z-10 mb-1 text-sm font-medium text-brand hover:underline"
          aria-expanded={expanded}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}

      <div className="card-actions relative z-10">
        <button
          type="button"
          onClick={handleLike}
          disabled={isLoading}
          aria-pressed={isLiked}
          data-pop={pop}
          onAnimationEnd={() => setPop(false)}
          aria-label={`${isLiked ? "Remove upvote" : "Upvote"}, ${likes} ${likes === 1 ? "upvote" : "upvotes"}`}
          className="card-action upvote disabled:opacity-60"
        >
          <ArrowBigUp className={cn(isLiked && "fill-current")} aria-hidden />
          <span className="mono">{likes}</span>
        </button>
        {isDetail
          ? <Link href="#comments" className="card-action" aria-label={`${post.commentCount} ${post.commentCount === 1 ? "reply" : "replies"}`}><MessageSquare aria-hidden /><span className="mono">{post.commentCount}</span></Link>
          : <button type="button" className="card-action" aria-expanded={repliesOpen} onClick={() => setRepliesOpen(open => !open)}
              aria-label={`${repliesOpen ? "Hide" : "Show"} ${post.commentCount} ${post.commentCount === 1 ? "reply" : "replies"}`}>
              <MessageSquare aria-hidden /><span className="mono">{post.commentCount}</span>
            </button>}
        <button type="button" onClick={handleSave} disabled={saving} aria-pressed={isSaved} aria-label={isSaved ? "Remove from saved" : "Save post"} className="card-action bookmark">
          <Bookmark className={cn(isSaved && "fill-current")} aria-hidden />
        </button>
      </div>
      {repliesOpen && <div className="inline-replies"><CommentSection postId={post.id} postAuthorId={post.author.id} inline /></div>}
    </article>
  );
}
