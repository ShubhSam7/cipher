"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useApi } from "@/lib/hooks/useApi";
import { useAuthStore } from "@/lib/store/authStore";
import type { PollDTO } from "@/lib/validation/polls";
import PollStreamCard from "@/components/home/PollStreamCard";
import CreatePollDialog, { type PollDraft } from "./CreatePollDialog";
import { EmptyState } from "@/components/EmptyState";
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
        <header className="page-strip">
          <div className="min-w-0">
            <h1>Polls</h1>
            <p>Vote anonymously to see where campus stands.</p>
          </div>
          <button type="button" className="cobalt-btn shrink-0" onClick={() => setDraft({ question: "", options: ["", ""] })}><Plus size={15} aria-hidden />Create poll</button>
        </header>

        <div className="subtab-strip" role="tablist" aria-label="Polls">
          {tabs.map(item => <button key={item.value} type="button" role="tab" aria-selected={tab === item.value} className="sort-tab" onClick={() => setTab(item.value)}>
            {item.label} <span className="font-mono text-[11px] text-[var(--muted-ink)]">{data ? groups[item.value].length : ""}</span>
          </button>)}
        </div>

        {!data || error ? <div className="p-6"><ResourceState error={error} retry={refresh} /></div> : groups[tab].length
          ? <div className="stream">{groups[tab].map(poll => <PollStreamCard key={`${poll.id}:${poll.voteCount}:${poll.hasVoted}:${poll.ended}`} poll={poll} variant="page"
              canManage={admin || poll.creator.id === userId} onChange={refresh} />)}</div>
          : <div className="p-6"><EmptyState title={empty.title} body={empty.body} /></div>}
      </div>

      <aside className="home-rail" aria-label="Poll stats">
        <section className="rail-module" aria-labelledby="poll-stats">
          <h2 id="poll-stats">Campus Pulse</h2>
          <div className="pulse-grid grid-cols-2" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <div><p className="pulse-value">{data ? groups.active.length : "–"}</p><p className="pulse-label">Active polls</p></div>
            <div><p className="pulse-value text-[var(--cobalt)]">{data ? data.votesCast : "–"}</p><p className="pulse-label">Votes cast</p></div>
          </div>
        </section>
        <section className="rail-module" aria-labelledby="templates">
          <h2 id="templates">Quick-start templates</h2>
          <p className="mb-3 text-sm text-[var(--muted-ink)]">Pick a campus starter to pre-fill a new poll.</p>
          <ul className="space-y-2">{TEMPLATES.map(template => <li key={template.label}>
            <button type="button" className="template-btn" onClick={() => setDraft(template)}>
              <span className="min-w-0"><span className="block text-sm font-medium">{template.label}</span><span className="block font-mono text-[11px] text-[var(--muted-ink)]">{template.communitySlug ? `#${template.communitySlug}` : "#general"} · {template.options.length} options</span></span>
              <Plus size={14} className="shrink-0 text-[var(--cobalt)]" aria-hidden />
            </button>
          </li>)}</ul>
        </section>
        <p className="mt-auto border-t border-[var(--hairline)] px-5 py-4 font-mono text-[10px] uppercase tracking-wider text-[var(--muted-ink)]">Pseudonymous · 1 vote per student</p>
      </aside>

      <CreatePollDialog draft={draft} onClose={poll => { setDraft(null); if (poll) { setTab("active"); refresh(); } }} />
    </div>
  );
}
