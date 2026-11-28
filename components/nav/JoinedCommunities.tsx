"use client";

import { useId } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApi } from "@/lib/hooks/useApi";
import { useUiStore } from "@/lib/store/uiStore";
import type { CommunityDTO } from "@/lib/validation/communities";
import { CommunityMark } from "@/components/communities/CommunityMark";
import { cn } from "@/lib/utils";

export default function JoinedCommunities({ onNavigate }: { onNavigate?: () => void }) {
  const id = useId();
  const pathname = usePathname();
  const revision = useUiStore(state => state.communitiesRevision);
  const { data, error, refresh } = useApi<{ communities: CommunityDTO[] }>(`/api/v1/communities?revision=${revision}`);
  const joined = data?.communities.filter(community => community.isMember) ?? [];

  return <section className="sidebar-joined" aria-labelledby={id}>
    <h2 id={id} className="section-label sidebar-label">Communities</h2>
    {error ? <div className="sidebar-label nav-label"><p className="metadata">Couldn’t load communities.</p><button type="button" className="text-action" onClick={refresh}>Try again</button></div>
      : !data ? <p className="metadata sidebar-label nav-label" role="status">Loading communities…</p>
      : joined.length ? <ul className="space-y-1">{joined.map(community => {
        const href = `/c/${encodeURIComponent(community.slug)}`;
        const active = pathname === href;
        return <li key={community.id}><Link href={href} prefetch={false} onClick={onNavigate} title={`c/${community.name}`} aria-label={`c/${community.name}`} aria-current={active ? "page" : undefined} data-tone="peach" className={cn("nav-link flex min-w-0 items-center gap-3", active && "nav-link--active")}>
          <CommunityMark slug={community.slug} name={community.name} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs" />
          <span className="nav-label min-w-0 truncate">{community.name}</span>
        </Link></li>;
      })}</ul>
      : <p className="metadata sidebar-label nav-label">Your joined communities will appear here.</p>}
  </section>;
}
