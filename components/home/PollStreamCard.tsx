"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiJSON, jsonBody } from "@/lib/apiFetch";
import type { PollDTO } from "@/lib/validation/polls";
import { UserAvatar } from "@/components/ui/avatar";
import RelativeTime from "@/components/RelativeTime";
import { Button } from "@/components/ui/Button";

export function timeLeft(endsAt: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((+new Date(endsAt) - now) / 60_000));
  if (minutes < 60) return `${Math.max(1, minutes)}m`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours}h` : `${Math.round(hours / 24)}d`;
}

/** A poll you can vote on in one tap. Results appear once you have voted or the poll has ended. */
export default function PollStreamCard({ poll: initial, compact = false }: { poll: PollDTO; compact?: boolean }) {
  const [poll, setPoll] = useState(initial);
  const [choices, setChoices] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const results = poll.results;
  const canVote = !results && !poll.ended && !poll.hasVoted;
  const top = results ? Math.max(...results.options.map(option => option.percentage)) : 0;

  async function vote(optionIds: string[]) {
    setBusy(true);
    try {
      const data = await apiJSON<{ poll: PollDTO }>(`/api/v1/polls/${poll.id}/vote`, jsonBody("POST", { optionIds }));
      setPoll(data.poll);
      setChoices([]);
      toast.success("Vote recorded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't record your vote");
    } finally {
      setBusy(false);
    }
  }

  const choose = (id: string) => {
    if (!canVote || busy) return;
    if (!poll.allowMultiple) return void vote([id]);
    setChoices(previous => previous.includes(id) ? previous.filter(choice => choice !== id) : [...previous, id]);
  };

  const status = poll.ended ? "Ended" : poll.hasVoted ? "Vote recorded" : poll.allowMultiple ? "Pick one or more" : compact ? "1-click vote" : "Tap an option to vote";
  const count = results ? `${results.totalVoters} ${results.totalVoters === 1 ? "vote" : "votes"}` : `Ends in ${timeLeft(poll.endsAt)}`;

  const body = <>
    <p className={compact ? "text-[15px] font-semibold leading-snug" : "card-body"}>{poll.question}</p>
    <div className="poll-choices" role="group" aria-label={poll.question}>
      {poll.options.map(option => {
        const result = results?.options.find(item => item.id === option.id);
        const mine = poll.myChoices.includes(option.id);
        return <button key={option.id} type="button" className="poll-choice" disabled={!canVote || busy}
          aria-pressed={canVote ? choices.includes(option.id) : mine} data-mine={mine}
          aria-label={result ? `${option.label}: ${result.percentage}%${mine ? ", your choice" : ""}` : `Vote for ${option.label}`}
          onClick={() => choose(option.id)}>
          {result && <span className="poll-choice__fill" style={{ width: `${result.percentage}%`, opacity: result.percentage === top ? 1 : .7 }} aria-hidden />}
          <span>{mine && "• "}{option.label}</span>
          {result && <span className="mono text-xs text-muted-foreground">{result.percentage}%</span>}
        </button>;
      })}
    </div>
    {canVote && poll.allowMultiple && choices.length > 0 && <Button size="sm" className="mt-3" disabled={busy} onClick={() => vote(choices)}>{busy ? "Voting…" : `Vote (${choices.length})`}</Button>}
    <p className="poll-foot mono"><span>{count}</span><span>{status}</span></p>
  </>;

  if (compact) return <div data-tone="peach">{body}</div>;
  return (
    <article className="card" data-tone="peach">
      <header className="card-head">
        <UserAvatar handle={poll.creator.user_handle} src={poll.creator.avatar} size="sm" />
        <p className="card-meta">
          <Link href={`/u/${poll.creator.user_handle}`} className="handle">u/{poll.creator.user_handle}</Link>
          <RelativeTime date={poll.createdAt} className="text-muted-foreground" />
        </p>
        <span className="type-badge">Poll</span>
      </header>
      {body}
    </article>
  );
}
