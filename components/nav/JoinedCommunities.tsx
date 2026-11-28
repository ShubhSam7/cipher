"use client";

import { useId } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApi } from "@/lib/hooks/useApi";
import { useUiStore } from "@/lib/store/uiStore";
import { toneFor } from "@/lib/avatar";
import type { CommunityDTO } from "@/lib/validation/communities";
import { cn } from "@/lib/utils";

export default function JoinedCommunities({ onNavigate }: { onNavigate?: () => void }) {
  const id = useId();
  const pathname = usePathname();
  const revision = useUiStore(state => state.communitiesRevision);
  const { data, error, refresh } = useApi<{ communities: CommunityDTO[] }>(`/api/v1/communities?revision=${revision}`);
  const joined = data?.communities.filter(community => community.isMember) ?? [];

  return <section className="sidebar-joined" aria-labelledby={id}>
    <div className="side-heading"><h2 id={id}>Communities</h2><Link href="/community" prefetch={false} onClick={onNavigate} className="normal-case tracking-normal hover:text-foreground">+ Explore</Link></div>
    {error ? <div className="px-2.5"><p className="metadata">Couldn’t load communities.</p><button type="button" className="text-action" onClick={refresh}>Try again</button></div>
      : !data ? <p className="metadata px-2.5" role="status">Loading…</p>
      : joined.length ? <ul className="space-y-0.5">{joined.map(community => {
        const href = `/c/${encodeURIComponent(community.slug)}`;
        const active = pathname === href;
        return <li key={community.id}><Link href={href} prefetch={false} onClick={onNavigate} title={`c/${community.name}`} aria-current={active ? "page" : undefined} className={cn("nav-link flex min-w-0 items-center gap-3", active && "nav-link--active")}>
          <span className="tone-dot" data-tone={toneFor(community.slug)} aria-hidden />
          <span className="nav-label min-w-0 truncate">c/{community.slug}</span>
        </Link></li>;
      })}</ul>
      : <p className="metadata px-2.5"><Link href="/community" className="underline underline-offset-4" onClick={onNavigate}>Join a community</Link> to see it here.</p>}
  </section>;
}
