"use client";

import Link from "next/link";
import { useApi } from "@/lib/hooks/useApi";
import { useUiStore } from "@/lib/store/uiStore";
import type { CommunityDTO } from "@/lib/validation/communities";
import type { PollDTO } from "@/lib/validation/polls";
import type { StreamItem, StreamResponse } from "@/lib/validation/stream";
import type { TrendingTag } from "@/lib/trending";
import { Skeleton } from "@/components/ui/skeleton";
import PollStreamCard from "./PollStreamCard";
import { useSignedIn } from "@/components/ViewerContext";

function CampusPulse() {
  const signedIn = useSignedIn();
  const revision = useUiStore(state => state.communitiesRevision);
  const polls = useApi<{ polls: PollDTO[] }>("/api/v1/polls?status=active&limit=100");
  const trending = useApi<{ tags: TrendingTag[] }>("/api/v1/trending");
  const communities = useApi<{ communities: CommunityDTO[] }>(signedIn ? `/api/v1/communities?revision=${revision}` : null);
  const stats = [
    { label: "Live polls", value: polls.data?.polls.length },
    { label: "Hot tags", value: trending.data?.tags.length },
    ...(signedIn ? [{ label: "Channels", value: communities.data?.communities.length }] : []),
  ];
  return (
    <section className="rail-module" aria-labelledby="pulse">
      <h2 id="pulse">Campus Pulse</h2>
      <div className="pulse-grid" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>{stats.map(stat => <div key={stat.label}>
        <p className="pulse-value">{stat.value ?? "–"}</p><p className="pulse-label">{stat.label}</p>
      </div>)}</div>
      {!!trending.data?.tags.length && <ul className="mt-3 flex flex-wrap gap-1.5">{trending.data.tags.map((tag, index) => <li key={tag.id}>
        <Link href={`/feed?tag=${encodeURIComponent(tag.name)}`} className={index === 0 ? "hot-badge trend-chip inline-block" : "channel-pill trend-chip inline-flex items-center gap-1"}>#{tag.name} <span className="tag-count opacity-70">{tag.useCount}</span></Link>
      </li>)}</ul>}
    </section>
  );
}

function ActivePoll() {
  const { data, error } = useApi<{ polls: PollDTO[] }>("/api/v1/polls?status=active&limit=1");
  const poll = data?.polls[0];
  return (
    <section className="rail-module" aria-labelledby="active-poll">
      <h2 id="active-poll"><span>Active Campus Poll</span><Link href="/polls" className="normal-case tracking-normal text-[var(--muted-ink)] hover:text-[var(--cobalt)]">all →</Link></h2>
      {error ? <p className="metadata">Couldn’t load polls.</p>
        : !data ? <div className="space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
        : poll ? <PollStreamCard key={poll.id} poll={poll} variant="compact" />
        : <p className="metadata">No open polls. Press <span className="keycap">N</span> and pick Poll to start one.</p>}
    </section>
  );
}

const titleOf = (item: StreamItem) => item.kind === "post" ? item.post.content : item.kind === "question" ? item.question.title : item.poll.question;
const hrefOf = (item: StreamItem) => item.kind === "post" ? `/post/${item.id}` : item.kind === "question" ? `/questions/${item.id}` : "/polls";
const metaOf = (item: StreamItem) => item.kind === "post" ? `${item.post.likeCount} up · ${item.post.commentCount} re` : item.kind === "question" ? `${item.question.answerCount} answers` : `${item.poll.voteCount} votes`;

function HotIndex() {
  const today = useApi<StreamResponse>("/api/v1/stream?sort=popular&range=day&limit=4");
  // Quiet day: fall back to the month so the index is never empty without reason.
  const week = useApi<StreamResponse>(today.data && today.data.items.length < 4 ? "/api/v1/stream?sort=popular&range=month&limit=4" : null);
  const items = (week.data?.items.length ?? 0) > (today.data?.items.length ?? 0) ? week.data!.items : today.data?.items;
  return (
    <section className="rail-module" aria-labelledby="hot-index">
      <h2 id="hot-index"><span>Hot Index</span><span className="text-[var(--muted-ink)] normal-case tracking-normal">{week.data ? "this month" : "today"}</span></h2>
      {!items ? <div className="space-y-3">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-8 w-full" />)}</div>
        : items.length ? <ol className="hot-index">{items.slice(0, 4).map((item, index) => <li key={`${item.kind}:${item.id}`}>
            <Link href={hrefOf(item)}>
              <span className="hot-rank">{String(index + 1).padStart(2, "0")}</span>
              <span className="min-w-0"><span className="hot-title">{titleOf(item)}</span><span className="mt-1 block font-mono text-[11px] text-[var(--muted-ink)]">{item.kind} · {metaOf(item)}</span></span>
            </Link>
          </li>)}</ol>
        : <p className="metadata">Nothing hot yet.</p>}
    </section>
  );
}

export default function RightRail() {
  return (
    <aside className="home-rail" aria-label="Campus context">
      <CampusPulse />
      <ActivePoll />
      <HotIndex />
      <section className="rail-module border-b-0" aria-labelledby="shortcuts">
        <h2 id="shortcuts">Keyboard</h2>
        <ul className="shortcut-list">
          <li><span>New post</span><span className="keycap">N</span></li>
          <li><span>Search</span><span className="keycap">/</span></li>
        </ul>
      </section>
      <p className="mt-auto border-t border-[var(--hairline)] px-5 py-4 font-mono text-[10px] uppercase tracking-wider text-[var(--muted-ink)]">Pseudonymous by design · IIIT Nagpur · <Link href="/about" className="hover:text-[var(--cobalt)]">about</Link></p>
    </aside>
  );
}
