"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Plus, Search } from "lucide-react";
import { apiJSON, jsonBody } from "@/lib/apiFetch";
import { useApi } from "@/lib/hooks/useApi";
import { useUiStore } from "@/lib/store/uiStore";
import { toneFor } from "@/lib/avatar";
import { feedSearchHref } from "@/lib/search";
import { MAX_SEARCH_LENGTH } from "@/lib/validation/search";
import type { CommunityDTO } from "@/lib/validation/communities";
import type { PollDTO } from "@/lib/validation/polls";
import type { TrendingTag } from "@/lib/trending";
import { Skeleton } from "@/components/ui/skeleton";
import PollStreamCard from "./PollStreamCard";

function RailSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  return (
    <form role="search" className="rail-search" onSubmit={event => { event.preventDefault(); router.push(feedSearchHref(value)); }}>
      <label htmlFor="rail-search" className="sr-only">Search posts, questions and #tags</label>
      <Search size={15} aria-hidden />
      <input id="rail-search" type="search" value={value} maxLength={MAX_SEARCH_LENGTH} placeholder="Search posts, #tags, questions…" onChange={event => setValue(event.target.value)} />
    </form>
  );
}

function QuickPoll() {
  const { data, error } = useApi<{ polls: PollDTO[] }>("/api/v1/polls?status=active&limit=1");
  const poll = data?.polls[0];
  return (
    <section className="rail-card" aria-labelledby="quick-poll" data-tone="peach">
      <h2 id="quick-poll" className="rail-label"><span>Quick poll of the day</span><span className="tone-dot" aria-hidden /></h2>
      {error ? <p className="metadata">Couldn’t load polls.</p>
        : !data ? <div className="space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
        : poll ? <PollStreamCard key={poll.id} poll={poll} variant="compact" />
        : <p className="metadata">No open polls. Start one from the Poll tab.</p>}
    </section>
  );
}

function OnTheRadar({ activeTag }: { activeTag: string | null }) {
  const { data, error } = useApi<{ tags: TrendingTag[] }>("/api/v1/trending");
  return (
    <section className="rail-card" aria-labelledby="on-the-radar">
      <h2 id="on-the-radar" className="rail-label"><span>On the radar</span><span className="live-tag">Live</span></h2>
      {error ? <p className="metadata">Couldn’t load trending tags.</p>
        : !data ? <div className="flex flex-wrap gap-2">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-8 w-20" />)}</div>
        : data.tags.length ? <ul className="tag-cloud">{data.tags.map((tag, index) => <li key={tag.id}>
            <Link href={`/feed?tag=${encodeURIComponent(tag.name)}`} className="tag-chip" aria-current={activeTag === tag.name ? "page" : undefined}>
              {index === 0 && <span className="tone-dot" data-tone="peach" aria-hidden />}#{tag.name}<span className="mono">{tag.useCount}</span>
            </Link>
          </li>)}</ul>
        : <p className="metadata">Use a #hashtag and start the next one.</p>}
    </section>
  );
}

function ActiveCommunities() {
  const revision = useUiStore(state => state.communitiesRevision);
  const refreshCommunities = useUiStore(state => state.refreshCommunities);
  const { data, error } = useApi<{ communities: CommunityDTO[] }>(`/api/v1/communities?revision=${revision}`);
  const [busy, setBusy] = useState<string | null>(null);
  const top = [...(data?.communities ?? [])].sort((a, b) => b.memberCount - a.memberCount).slice(0, 4);

  async function toggle(community: CommunityDTO) {
    setBusy(community.id);
    try {
      await apiJSON(`/api/v1/communities/${encodeURIComponent(community.slug)}/membership`, jsonBody(community.isMember ? "DELETE" : "POST"));
      refreshCommunities();
      toast.success(community.isMember ? `Left c/${community.slug}` : `Joined c/${community.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rail-card" aria-labelledby="active-communities">
      <h2 id="active-communities" className="rail-label"><span>Active communities</span><Link href="/community" className="normal-case tracking-normal hover:text-foreground">All</Link></h2>
      {error ? <p className="metadata">Couldn’t load communities.</p>
        : !data ? <div className="community-tiles">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}</div>
        : top.length ? <ul className="community-tiles">{top.map(community => <li key={community.id} className="community-tile">
            <Link href={`/c/${encodeURIComponent(community.slug)}`} className="min-w-0">
              <span className="name"><span className="tone-dot" data-tone={toneFor(community.slug)} aria-hidden /><span className="truncate">{community.slug}</span></span>
              <span className="metadata mono block text-[11px]">{community.memberCount} mem</span>
            </Link>
            <button type="button" className="join-toggle" aria-pressed={community.isMember} disabled={busy === community.id}
              aria-label={community.isMember ? `Leave c/${community.slug}` : `Join c/${community.slug}`} onClick={() => toggle(community)}>
              {community.isMember ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}
            </button>
          </li>)}</ul>
        : <p className="metadata">No communities yet.</p>}
    </section>
  );
}

export default function RightRail({ activeTag }: { activeTag: string | null }) {
  return (
    <aside className="home-rail" aria-label="Campus pulse">
      <RailSearch />
      <QuickPoll />
      <OnTheRadar activeTag={activeTag} />
      <ActiveCommunities />
      <p className="rail-foot">Pseudonymous by design · IIIT Nagpur · <Link href="/about" className="hover:text-foreground">About</Link> · © {new Date().getFullYear()} Cipher</p>
    </aside>
  );
}
