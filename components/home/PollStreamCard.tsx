"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Share2 } from "lucide-react";
import { apiJSON, jsonBody } from "@/lib/apiFetch";
import { toneFor } from "@/lib/avatar";
import type { PollDTO } from "@/lib/validation/polls";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export function timeLeft(endsAt: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((+new Date(endsAt) - now) / 60_000));
  if (minutes < 60) return `${Math.max(1, minutes)}m`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours}h` : `${Math.round(hours / 24)}d`;
}

interface PollCardProps {
  poll: PollDTO;
  /** "feed": in the home stream; "page": on the Polls page; "compact": the rail's quick poll. */
  variant?: "feed" | "page" | "compact";
  /** Creator or admin: shows End and Delete. */
  canManage?: boolean;
  onChange?: () => void;
}

/** A poll you can vote on in one tap. Percentages appear once you have voted or the poll has ended. */
export default function PollStreamCard({ poll: initial, variant = "feed", canManage = false, onChange }: PollCardProps) {
  const [poll, setPoll] = useState(initial);
  const [choices, setChoices] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const results = poll.results;
  const canVote = !results && !poll.ended && !poll.hasVoted;
  const top = results ? Math.max(...results.options.map(option => option.percentage)) : 0;
  const compact = variant === "compact";

  async function vote(optionIds: string[]) {
    setBusy(true);
    try {
      const data = await apiJSON<{ poll: PollDTO }>(`/api/v1/polls/${poll.id}/vote`, jsonBody("POST", { optionIds }));
      setPoll(data.poll);
      setChoices([]);
      toast.success("Anonymous vote recorded");
      onChange?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't record your vote");
    } finally {
      setBusy(false);
    }
  }

  async function manage(method: "PATCH" | "DELETE") {
    setBusy(true);
    try {
      await apiJSON(`/api/v1/polls/${poll.id}`, jsonBody(method, method === "PATCH" ? { action: "end" } : undefined));
      toast.success(method === "DELETE" ? "Poll deleted" : "Poll ended");
      onChange?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Request failed");
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  const choose = (id: string) => {
    if (!canVote || busy) return;
    if (!poll.allowMultiple) return void vote([id]);
    setChoices(previous => previous.includes(id) ? previous.filter(choice => choice !== id) : [...previous, id]);
  };

  const share = async () => {
    const url = new URL("/polls", window.location.origin).toString();
    try {
      if (navigator.share) await navigator.share({ title: poll.question, url });
      else { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Couldn't share this poll");
    }
  };

  const votes = `${poll.voteCount} ${poll.voteCount === 1 ? "vote" : "votes"}`;

  const options = <div className="poll-choices" role="group" aria-label={poll.question}>
    {poll.options.map(option => {
      const result = results?.options.find(item => item.id === option.id);
      const mine = poll.myChoices.includes(option.id);
      const leading = !!result && result.percentage === top && top > 0;
      return <button key={option.id} type="button" className="poll-choice" disabled={!canVote || busy}
        aria-pressed={canVote ? choices.includes(option.id) : mine} data-mine={mine} data-leading={leading}
        aria-label={result ? `${option.label}: ${result.percentage}%${mine ? ", your vote" : ""}` : `Vote for ${option.label}`}
        onClick={() => choose(option.id)}>
        {result && <span className="poll-choice__fill" style={{ width: `${result.percentage}%` }} aria-hidden />}
        <span className="flex items-center gap-2.5">{mine && <span className="poll-check" aria-hidden><Check size={12} strokeWidth={3} /></span>}{option.label}</span>
        {result && <span className="mono poll-percent">{result.percentage}%</span>}
      </button>;
    })}
  </div>;
  const multiVote = canVote && poll.allowMultiple && choices.length > 0 && <Button size="sm" className="mt-3" disabled={busy} onClick={() => vote(choices)}>{busy ? "Voting…" : `Vote (${choices.length})`}</Button>;

  if (compact) return <div data-tone="peach">
    <p className="text-[15px] font-semibold leading-snug">{poll.question}</p>
    {options}{multiVote}
    <p className="poll-foot mono"><span>{votes}</span><span>{poll.hasVoted ? "Vote recorded" : poll.allowMultiple ? "Pick one or more" : "1-click vote"}</span></p>
  </div>;

  return (
    <article className="card" data-tone="peach">
      <header className="card-head">
        {variant === "feed" && <UserAvatar handle={poll.creator.user_handle} src={poll.creator.avatar} size="sm" />}
        <p className="card-meta">
          <Link href={`/u/${poll.creator.user_handle}`} className="handle">u/{poll.creator.user_handle}</Link>
          <span aria-hidden>·</span>
          {poll.community
            ? <Link href={`/c/${poll.community.slug}`} className="community-chip"><span className="tone-dot" data-tone={toneFor(poll.community.slug)} aria-hidden />c/{poll.community.slug}</Link>
            : <span className="community-chip">Campus-wide</span>}
        </p>
        {variant === "feed" && <span className="type-badge">Poll</span>}
        {variant === "page" && (poll.ended
          ? <span className="type-badge ends-badge" data-tone="neutral">Ended</span>
          : <span className="type-badge ends-badge"><span className="tone-dot" aria-hidden />Ends in {timeLeft(poll.endsAt)}</span>)}
      </header>
      <h3 className="card-title">{poll.question}</h3>
      {options}{multiVote}
      <footer className="poll-card-foot">
        <span><span className="text-foreground">{votes}</span> · {canVote ? (poll.allowMultiple ? "Pick one or more" : "Anonymous voting") : poll.ended ? "Final results" : "Anonymous voting"}</span>
        <span className="flex items-center gap-1">
          {canManage && !poll.ended && <button type="button" className="card-action" disabled={busy} onClick={() => manage("PATCH")}>End</button>}
          {canManage && <button type="button" className="card-action" disabled={busy} onClick={() => setConfirmDelete(true)}>Delete</button>}
          <button type="button" className="card-action" onClick={share}><Share2 aria-hidden />Share</button>
        </span>
      </footer>
      {canManage && <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} title="Delete poll?" description="This permanently deletes the poll and its votes." busy={busy} onConfirm={() => manage("DELETE")} />}
    </article>
  );
}
