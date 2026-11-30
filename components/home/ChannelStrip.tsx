"use client";

import Link from "next/link";
import { useApi } from "@/lib/hooks/useApi";
import { useUiStore } from "@/lib/store/uiStore";
import type { CommunityDTO } from "@/lib/validation/communities";
import { useSignedIn } from "@/components/ViewerContext";

/** Mobile only: channels as a horizontal pill strip. */
export default function ChannelStrip() {
  return useSignedIn() ? <Strip /> : null;
}

function Strip() {
  const revision = useUiStore(state => state.communitiesRevision);
  const { data } = useApi<{ communities: CommunityDTO[] }>(`/api/v1/communities?revision=${revision}`);
  return (
    <nav className="channel-strip" aria-label="Channels">
      <Link href="/feed" className="channel-pill inline-flex items-center" aria-pressed="true">#all</Link>
      {data?.communities.map(community => <Link key={community.id} href={`/c/${encodeURIComponent(community.slug)}`} className="channel-pill inline-flex items-center">#{community.slug}</Link>)}
    </nav>
  );
}
