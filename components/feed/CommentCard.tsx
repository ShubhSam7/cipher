"use client";

import { m } from "framer-motion";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import type { CommentData } from "@/lib/comments";
import { CornerDownRight } from "lucide-react";
import { UserAvatar } from "@/components/ui/avatar";
import RelativeTime from "@/components/RelativeTime";

const VISIBLE_REPLIES = 3;

export type { CommentData } from "@/lib/comments";

interface CommentCardProps {
  comment: CommentData;
  repliesByParent?: ReadonlyMap<string, CommentData[]>;
  currentUserId?: string;
  postAuthorId?: string;
  onReply?: (comment: CommentData) => void;
  onDelete: (comment: CommentData) => void;
  activeReplyId?: string;
  replyComposer?: ReactNode;
  busy?: boolean;
  onCollapse?: (comment: CommentData) => void;
  newIds?: ReadonlySet<string>;
}

type RowProps = Omit<CommentCardProps, "repliesByParent" | "onCollapse"> & { replyingTo?: CommentData; isRoot?: boolean };

function CommentRow({ comment, replyingTo, isRoot, currentUserId, postAuthorId, onReply, onDelete, activeReplyId, replyComposer, busy, newIds }: RowProps) {
  const reduce = usePrefersReducedMotion();
  const isOwn = currentUserId === comment.author.id;
  return (
    <m.li id={`comment-${comment.id}`} initial={!reduce && newIds?.has(comment.id) ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: .16 }} className="min-w-0 scroll-mt-24">
      <article className={isRoot ? "comment-row comment-row--root" : "comment-row"} aria-label={`Comment by ${comment.author.user_handle}`}>
        {replyingTo && <p className="replying-to">
          <CornerDownRight size={12} aria-hidden />replying to <a href={`#comment-${replyingTo.id}`}>u/{replyingTo.author.user_handle}</a>
        </p>}
        <p className="comment-meta">
          <UserAvatar handle={comment.author.user_handle} size="sm" />
          <Link href={`/u/${comment.author.user_handle}`} className="comment-handle">u/{comment.author.user_handle}</Link>
          {postAuthorId === comment.author.id && <span className="op-tag" title="Original poster">OP</span>}
          <RelativeTime date={comment.createdAt} />
        </p>
        <p className="comment-body">{comment.content}</p>
        <div className="comment-tools">
          {onReply && <button id={`reply-button-${comment.id}`} type="button" onClick={() => onReply(comment)} disabled={busy}
            aria-expanded={activeReplyId === comment.id} aria-controls={activeReplyId === comment.id ? `reply-form-${comment.id}` : undefined}>Reply</button>}
          {isOwn && <button type="button" onClick={() => onDelete(comment)} disabled={busy} aria-label="Delete comment" className="danger">Delete</button>}
        </div>
      </article>
      {activeReplyId === comment.id && <div id={`reply-form-${comment.id}`} className="comment-inline-composer">{replyComposer}</div>}
    </m.li>
  );
}

/**
 * One top-level comment and its whole thread, shown on two levels only: every reply sits in a
 * single indented list in time order, and names the comment it answers when that isn't the
 * top-level one. The data keeps its full nesting.
 */
export default function CommentCard({ comment, repliesByParent, onCollapse, newIds, ...rowProps }: CommentCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const { replies, byId } = useMemo(() => {
    const all: CommentData[] = [];
    const pending = [...(repliesByParent?.get(comment.id) ?? [])];
    while (pending.length) {
      const next = pending.shift()!;
      all.push(next);
      pending.push(...(repliesByParent?.get(next.id) ?? []));
    }
    all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { replies: all, byId: new Map([comment, ...all].map(item => [item.id, item])) };
  }, [comment, repliesByParent]);

  const revealNew = replies.some(reply => newIds?.has(reply.id));
  const visible = showAll || revealNew ? replies : replies.slice(0, VISIBLE_REPLIES);
  const hidden = replies.length - visible.length;

  return (
    <li className="comment-thread">
      <ul>
        <CommentRow comment={comment} isRoot newIds={newIds} {...rowProps} />
      </ul>
      {replies.length > 0 && <button type="button" className="thread-toggle" aria-expanded={!collapsed} aria-controls={`replies-${comment.id}`}
        onClick={() => { if (!collapsed) onCollapse?.(comment); setCollapsed(value => !value); }}>
        {collapsed ? "▸" : "▾"} {replies.length} {replies.length === 1 ? "reply" : "replies"}
      </button>}
      {replies.length > 0 && <ul id={`replies-${comment.id}`} hidden={collapsed} className="thread-replies" aria-label={`Replies to u/${comment.author.user_handle}`}>
        {visible.map(reply => {
          const parent = reply.parentId ? byId.get(reply.parentId) : undefined;
          return <CommentRow key={reply.id} comment={reply} replyingTo={parent && parent.id !== comment.id ? parent : undefined} newIds={newIds} {...rowProps} />;
        })}
        {hidden > 0 && <li><button type="button" className="thread-toggle" onClick={() => setShowAll(true)}>Show {hidden} more {hidden === 1 ? "reply" : "replies"}</button></li>}
      </ul>}
    </li>
  );
}
