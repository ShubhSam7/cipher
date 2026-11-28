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
import { Button } from "@/components/ui/Button";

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
      <div className="home-main" data-tone="peach">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2.5 text-[28px] font-bold leading-tight tracking-tight">Polls <span className="tone-dot h-2 w-2" aria-hidden /></h1>
            <p className="mt-1 text-sm text-muted-foreground">Vote anonymously to see where campus stands.</p>
          </div>
          <Button size="sm" className="min-h-10 shrink-0" onClick={() => setDraft({ question: "", options: ["", ""] })}><Plus size={16} aria-hidden />Create poll</Button>
        </header>

        <div className="filter-bar" role="tablist" aria-label="Polls">
          <div className="pill-row">
            {tabs.map(item => <button key={item.value} type="button" role="tab" aria-selected={tab === item.value} className="pill" onClick={() => setTab(item.value)}>
              {item.value === "active" && <span className="tone-dot" aria-hidden />}{item.label}<span className="mono text-xs text-muted-foreground">{data ? groups[item.value].length : ""}</span>
            </button>)}
          </div>
        </div>

        {!data || error ? <ResourceState error={error} retry={refresh} /> : groups[tab].length
          ? <div className="stream">{groups[tab].map(poll => <PollStreamCard key={`${poll.id}:${poll.voteCount}:${poll.hasVoted}:${poll.ended}`} poll={poll} variant="page"
              canManage={admin || poll.creator.id === userId} onChange={refresh} />)}</div>
          : <EmptyState tone="peach" doodle="Burst" title={empty.title} body={empty.body} />}
      </div>

      <aside className="home-rail" aria-label="Campus pulse" data-tone="peach">
        <p className="rail-label mb-0 px-1"><span>Campus pulse</span><span className="live-tag">Live</span></p>
        <div className="stat-tiles">
          <div className="stat-tile"><p className="metadata">Active polls</p><p className="stat-value mono">{data ? groups.active.length : "–"}</p></div>
          <div className="stat-tile"><p className="metadata">Votes cast</p><p className="stat-value mono text-[var(--tone-peach-ink)]">{data ? data.votesCast : "–"}</p></div>
        </div>
        <section className="rail-card" aria-labelledby="templates">
          <h2 id="templates" className="rail-label">Quick-start templates</h2>
          <p className="metadata mb-3">Pick a campus starter to pre-fill a new poll in one click.</p>
          <ul className="space-y-2">{TEMPLATES.map(template => <li key={template.label}>
            <button type="button" className="template-btn" onClick={() => setDraft(template)}>
              <span className="min-w-0"><span className="block text-sm font-medium">{template.label}</span><span className="metadata block text-xs">{template.communitySlug ? `c/${template.communitySlug}` : "Campus-wide"} · {template.options.length} options</span></span>
              <Plus size={14} className="shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </li>)}</ul>
        </section>
        <p className="rail-card rail-foot">100% pseudonymous · 1 vote per IIITN student</p>
      </aside>

      <CreatePollDialog draft={draft} onClose={poll => { setDraft(null); if (poll) { setTab("active"); refresh(); } }} />
    </div>
  );
}
