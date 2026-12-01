"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useApi } from "@/lib/hooks/useApi";
import { useAuthStore } from "@/lib/store/authStore";
import type { PollDTO } from "@/lib/validation/polls";
import PollStreamCard from "@/components/home/PollStreamCard";
import CreatePollDialog, { type PollDraft } from "./CreatePollDialog";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import ResourceState from "@/components/ResourceState";

type Tab = "active" | "ended" | "mine";
const TEMPLATES: (PollDraft & { label: string })[] = [
  { label: "Mess dinner rating today?", question: "Mess dinner rating today?", communitySlug: "hostel", options: ["Loved it", "It was okay", "Skipped it", "Never again"] },
  { label: "Best spot to study before end-sems?", question: "Best spot to study before end-sems?", communitySlug: "academics", options: ["Central library", "Reading room", "Hostel room", "Canteen corner"] },
  { label: "Weekend movie night pick?", question: "Weekend movie night pick?", options: ["Action", "Comedy", "Horror", "Anime"] },
];

export default function PollList({ admin = false }: { admin?: boolean }) {
  const { data, error, refresh } = useApi<{ polls: PollDTO[]; votesCast: number }>("/api/v1/polls");
  const userId = useAuthStore(state => state.user?.id);
  const [tab, setTab] = useState<Tab>("active");
  const [draft, setDraft] = useState<PollDraft | null>(null);
  useEffect(() => { const timer = setInterval(refresh, 30000); return () => clearInterval(timer); }, [refresh]);

  const polls = data?.polls ?? [];
  const groups: Record<Tab, PollDTO[]> = {
    active: polls.filter(poll => !poll.ended),
    ended: polls.filter(poll => poll.ended),
    mine: polls.filter(poll => poll.hasVoted),
  };
  const tabs: { value: Tab; label: string }[] = [{ value: "active", label: "Active" }, { value: "ended", label: "Ended" }, { value: "mine", label: "My Votes" }];
  const empty = { active: { title: "No active polls.", body: "Start one, or pick a quick-start template." }, ended: { title: "No ended polls yet.", body: "Closed polls and their final results land here." }, mine: { title: "You haven’t voted yet.", body: "Polls you vote on show up here." } }[tab];

  return (
    <div className="home-grid">
      <div className="home-main">
        <PageHeader strip title="Polls" description="Vote anonymously to see where campus stands."
          action={<button type="button" className="btn-primary" onClick={() => setDraft({ question: "", options: ["", ""] })}><Plus size={16} strokeWidth={2.5} aria-hidden />Create poll</button>} />

        <div className="subtab-strip tabs--lime" role="tablist" aria-label="Polls">
          {tabs.map(item => <button key={item.value} type="button" role="tab" aria-selected={tab === item.value} className="sort-tab" onClick={() => setTab(item.value)}>
            {item.label} <span className="font-mono text-[11px]">{data ? groups[item.value].length : ""}</span>
          </button>)}
        </div>

        <div className="feed-body">
          {!data || error ? <ResourceState error={error} retry={refresh} /> : groups[tab].length
            ? <div className="stream">{groups[tab].map(poll => <PollStreamCard key={`${poll.id}:${poll.voteCount}:${poll.hasVoted}:${poll.ended}`} poll={poll} variant="page"
                canManage={admin || poll.creator.id === userId} onChange={refresh} />)}</div>
            : <EmptyState title={empty.title} body={empty.body} />}
        </div>
      </div>

      <aside className="home-rail" aria-label="Poll stats">
        <section className="rail-module" aria-labelledby="poll-stats">
          <h2 id="poll-stats">Campus Pulse</h2>
          <div className="pulse-grid grid-cols-2" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <div><p className="pulse-value">{data ? groups.active.length : "–"}</p><p className="pulse-label">Active polls</p></div>
            <div className="bg-[var(--lime)]"><p className="pulse-value">{data ? data.votesCast : "–"}</p><p className="pulse-label text-[var(--ink)]">Votes cast</p></div>
          </div>
        </section>
        <section className="rail-module" aria-labelledby="templates">
          <h2 id="templates">Quick-start templates</h2>
          <p className="mb-3 text-sm text-[var(--ink-muted)]">Pick a campus starter to pre-fill a new poll.</p>
          <ul className="space-y-2.5">{TEMPLATES.map(template => <li key={template.label}>
            <button type="button" className="template-btn" onClick={() => setDraft(template)}>
              <span className="min-w-0"><span className="block text-sm font-bold leading-snug">{template.label}</span><span className="mt-0.5 block font-mono text-[11px] text-[var(--ink-muted)]">{template.communitySlug ? `#${template.communitySlug}` : "#general"} · {template.options.length} options</span></span>
              <span className="template-add" aria-hidden><Plus size={14} strokeWidth={2.5} /></span>
            </button>
          </li>)}</ul>
        </section>
        <p className="rail-foot">Pseudonymous · 1 vote per student</p>
      </aside>

      <CreatePollDialog draft={draft} onClose={poll => { setDraft(null); if (poll) { setTab("active"); refresh(); } }} />
    </div>
  );
}
