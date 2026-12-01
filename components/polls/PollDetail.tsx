"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useApi } from "@/lib/hooks/useApi";
import { useAuthStore } from "@/lib/store/authStore";
import type { PollDTO } from "@/lib/validation/polls";
import PollStreamCard from "@/components/home/PollStreamCard";
import ResourceState from "@/components/ResourceState";
import { PageHeader } from "@/components/PageHeader";

export default function PollDetail({ id }: { id: string }) {
  const { data, error, refresh } = useApi<{ poll: PollDTO }>(`/api/v1/polls/${encodeURIComponent(id)}`);
  const userId = useAuthStore(state => state.user?.id);
  return (
    <div className="page-stack">
      <PageHeader title="Poll" description="Share this page to bring people to this poll."
        action={<Link href="/polls" className="btn-secondary"><ArrowLeft size={14} strokeWidth={2.5} aria-hidden />All polls</Link>} />
      {!data || error ? <ResourceState error={error} retry={refresh} />
        : <PollStreamCard key={`${data.poll.id}:${data.poll.voteCount}`} poll={data.poll} variant="page" canManage={data.poll.creator.id === userId} onChange={refresh} />}
    </div>
  );
}
