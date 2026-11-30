"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useApi } from "@/lib/hooks/useApi";
import { useAuthStore } from "@/lib/store/authStore";
import type { PollDTO } from "@/lib/validation/polls";
import PollStreamCard from "@/components/home/PollStreamCard";
import ResourceState from "@/components/ResourceState";

export default function PollDetail({ id }: { id: string }) {
  const { data, error, refresh } = useApi<{ poll: PollDTO }>(`/api/v1/polls/${encodeURIComponent(id)}`);
  const userId = useAuthStore(state => state.user?.id);
  return (
    <div className="max-w-3xl">
      <header className="page-strip">
        <div className="min-w-0"><h1>Poll</h1><p>Share this page to bring people to this poll.</p></div>
        <Link href="/polls" className="ghost-btn shrink-0"><ArrowLeft size={14} aria-hidden />All polls</Link>
      </header>
      {!data || error ? <div className="p-6"><ResourceState error={error} retry={refresh} /></div>
        : <div className="stream"><PollStreamCard key={`${data.poll.id}:${data.poll.voteCount}`} poll={data.poll} variant="page" canManage={data.poll.creator.id === userId} onChange={refresh} /></div>}
    </div>
  );
}
