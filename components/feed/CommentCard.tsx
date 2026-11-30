"use client";

import { m } from "framer-motion";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { countDescendants, type CommentData } from "@/lib/comments";
import { UserAvatar } from "@/components/ui/avatar";
import RelativeTime from "@/components/RelativeTime";

const VISIBLE_REPLIES = 3;
/** Deepest level drawn inline (0 = the thread's root). Deeper replies open as their own thread. */
export const MAX_DEPTH = 2;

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
  /** Opens this comment as the root of its own thread view. */
  onFocusThread?: (comment: CommentData) => void;
  newIds?: ReadonlySet<string>;
  depth?: number;
}

const EMPTY = new Map<string, CommentData[]>();

/** A comment and its replies, nested with a guide line you can click to collapse. */
export default function CommentCard(props: CommentCardProps) {
  const { comment, repliesByParent = EMPTY, currentUserId, postAuthorId, onReply, onDelete, activeReplyId, replyComposer, busy, onCollapse, onFocusThread, newIds, depth = 0 } = props;
  const reduce = usePrefersReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const replies = repliesByParent.get(comment.id) ?? [];
  const total = replies.length ? countDescendants(repliesByParent, comment.id) : 0;
  const revealNew = replies.some(reply => newIds?.has(reply.id));
  const visible = showAll || revealNew ? replies : replies.slice(0, VISIBLE_REPLIES);
  const hidden = replies.length - visible.length;
  const isOwn = currentUserId === comment.author.id;
  const collapse = () => { onCollapse?.(comment); setCollapsed(true); };

  return (
    <m.li id={`comment-${comment.id}`} initial={!reduce && newIds?.has(comment.id) ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: .16 }}
      className={depth === 0 ? "thread-node thread-node--root" : "thread-node"}>
      <article className="comment-row" aria-label={`Comment by ${comment.author.user_handle}`}>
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

      {replies.length > 0 && depth >= MAX_DEPTH && (
        <button type="button" className="continue-thread" onClick={() => onFocusThread?.(comment)}>
          Continue this thread → <span className="font-mono">({total} {total === 1 ? "reply" : "replies"})</span>
        </button>
      )}

      {replies.length > 0 && depth < MAX_DEPTH && (collapsed
        ? <button type="button" className="thread-collapsed" aria-expanded={false} aria-controls={`replies-${comment.id}`} onClick={() => setCollapsed(false)}>
            ▸ u/{comment.author.user_handle} · {total} {total === 1 ? "reply" : "replies"} hidden
          </button>
        : <div className="thread-children-wrap">
            <button type="button" className="thread-guide" aria-expanded aria-controls={`replies-${comment.id}`} onClick={collapse}
              aria-label={`Collapse ${total} ${total === 1 ? "reply" : "replies"} to u/${comment.author.user_handle}`} title="Collapse thread" />
            <ul id={`replies-${comment.id}`} className="thread-children" aria-label={`Replies to u/${comment.author.user_handle}`}>
              {visible.map(reply => <CommentCard key={reply.id} {...props} comment={reply} depth={depth + 1} />)}
              {hidden > 0 && <li><button type="button" className="thread-more" onClick={() => setShowAll(true)}>Show {hidden} more {hidden === 1 ? "reply" : "replies"}</button></li>}
            </ul>
          </div>)}
    </m.li>
  );
}
