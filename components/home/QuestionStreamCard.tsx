"use client";

import Link from "next/link";
import { toast } from "sonner";
import { MessageCircle, Share2 } from "lucide-react";
import type { StreamQuestion } from "@/lib/validation/stream";
import { UserAvatar } from "@/components/ui/avatar";
import RelativeTime from "@/components/RelativeTime";

function WithHashtags({ text }: { text: string }) {
  return text.split(/(#\w+)/g).map((part, index) => /^#\w+$/.test(part)
    ? <Link key={index} href={`/feed?tag=${encodeURIComponent(part.slice(1).toLowerCase())}`} className="hashtag relative z-10 hover:underline">{part}</Link>
    : part);
}

export default function QuestionStreamCard({ question }: { question: StreamQuestion }) {
  const href = `/questions/${question.id}`;
  // Questions written in the feed composer use their first line as the title.
  const title = question.title.trim();
  const body = question.body.trim();
  const extra = body === title ? "" : body.startsWith(title) ? body.slice(title.length).trim() : body;
  const share = async () => {
    const url = new URL(href, window.location.origin).toString();
    try {
      if (navigator.share) await navigator.share({ title: question.title, url });
      else { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Couldn't share this question");
    }
  };

  return (
    <article className="card card--linked card--question" data-tone="lavender">
      <Link href={href} className="absolute inset-0 rounded-2xl" aria-label={`Open question: ${question.title}`} />
      <header className="card-head">
        <p className="card-meta">
          <UserAvatar handle={question.author.user_handle} size="sm" />
          <Link href={`/u/${question.author.user_handle}`} className="handle relative z-10">{question.author.user_handle}</Link>
          <Link href="/questions" className="channel-tag relative z-10">#questions</Link>
          <RelativeTime date={question.createdAt} />
        </p>
        <span className="type-badge">Question</span>
      </header>
      <h3 className="card-title"><WithHashtags text={question.title} /></h3>
      {extra && <p className="card-body mt-1 line-clamp-3 text-muted-foreground"><WithHashtags text={extra} /></p>}
      <div className="card-actions relative z-10">
        <Link href={href} className="card-action" aria-label={`${question.answerCount} ${question.answerCount === 1 ? "answer" : "answers"}`}>
          <MessageCircle aria-hidden /><span className="mono">{question.answerCount}</span>
        </Link>
        <button type="button" className="card-action" onClick={share} aria-label="Share question"><Share2 aria-hidden /></button>
        <span className="answers-pill">{question.acceptedAnswerId ? "Answered" : question.answerCount ? `${question.answerCount} ${question.answerCount === 1 ? "answer" : "answers"}` : "Unanswered"}</span>
      </div>
      {question.topAnswer && <p className="top-reply relative z-10"><span>Top reply</span><span><span className="text-muted-foreground">u/{question.topAnswer.author.user_handle}: </span>{question.topAnswer.body}</span></p>}
    </article>
  );
}
