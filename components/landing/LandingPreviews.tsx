"use client";

import { useState } from "react";
import { ArrowBigUp, MessageSquare } from "lucide-react";
import { Identicon } from "@/components/ui/Identicon";
import { cn } from "@/lib/utils";

// Illustrative content: the landing page is public, and real campus posts stay behind sign-in.
const CHANNELS = [
  { slug: "general", thread: { alias: "cobalt_owl_42", time: "2h", body: "Whoever keeps leaving chai cups on the 3rd-floor ledge: they are now a modern art installation. Respect.", ups: 48, replies: 12 } },
  { slug: "academics", thread: { alias: "quiet_falcon_82", time: "4h", body: "Is the DBMS mid-sem syllabus up to normalization or does it include transactions? Two professors, two answers.", ups: 31, replies: 19 } },
  { slug: "hostels", thread: { alias: "night_owl_24", time: "1h", body: "Block B Wi-Fi after the router upgrade: noticeably faster, or the same 11 PM drops?", ups: 57, replies: 23 } },
  { slug: "placements", thread: { alias: "dp_memoized", time: "6h", body: "OA tip that saved me: read every constraint twice before choosing the approach. n ≤ 10⁵ changes everything.", ups: 92, replies: 8 } },
  { slug: "confessions", thread: { alias: "paper_plane_07", time: "3h", body: "I have attended every 8 AM this semester purely for the canteen poha. No regrets.", ups: 76, replies: 15 } },
  { slug: "vent", thread: { alias: "lint_error_404", time: "30m", body: "Three assignments, one lab record and a quiz, all due Friday. Who designed this week?", ups: 64, replies: 27 } },
];

export function ChannelPreview() {
  const [active, setActive] = useState(0);
  const [upvoted, setUpvoted] = useState<Record<string, boolean>>({});
  const { slug, thread } = CHANNELS[active];
  const isUp = !!upvoted[slug];
  return (
    <div className="landing-grid-2">
      <div className="landing-cell p-0">
        <p className="landing-kicker px-6 pt-6">Channel directory</p>
        <ul className="mt-3" role="tablist" aria-label="Channels">
          {CHANNELS.map((channel, index) => <li key={channel.slug}>
            <button type="button" role="tab" aria-selected={index === active} className="directory-row" onClick={() => setActive(index)}>
              <span>#{channel.slug}</span><span aria-hidden className="font-mono text-[11px] text-[var(--muted-ink)]">→</span>
            </button>
          </li>)}
        </ul>
      </div>
      <div className="landing-cell" role="tabpanel" aria-label={`Top thread in #${slug}`}>
        <p className="landing-kicker flex items-center justify-between"><span>Top thread · #{slug}</span><span className="text-[var(--muted-ink)]">preview</span></p>
        <article className="mt-5 border border-[var(--hairline)] bg-[var(--surface)] p-5">
          <p className="card-meta"><Identicon seed={thread.alias} />{thread.alias}<span className="channel-tag">#{slug}</span><span>{thread.time}</span>{thread.ups + (isUp ? 1 : 0) >= 60 && <span className="hot-badge">HOT</span>}</p>
          <p className="card-body">{thread.body}</p>
          <div className="card-actions">
            <button type="button" className="card-action upvote" aria-pressed={isUp} onClick={() => setUpvoted(previous => ({ ...previous, [slug]: !previous[slug] }))}>
              <ArrowBigUp className={cn(isUp && "fill-current")} aria-hidden /><span className="mono">{thread.ups + (isUp ? 1 : 0)}</span>
            </button>
            <span className="card-action"><MessageSquare aria-hidden /><span className="mono">{thread.replies}</span></span>
          </div>
        </article>
        <p className="mt-3 font-mono text-[11px] text-[var(--muted-ink)]">Illustrative thread. Real conversations are visible after you verify.</p>
      </div>
    </div>
  );
}

const POLL = { question: "Night canteen should stay open till…", options: [{ label: "2 AM", votes: 128 }, { label: "3 AM", votes: 214 }, { label: "Current timing is fine", votes: 41 }] };

export function PollStrip() {
  const [choice, setChoice] = useState<number | null>(null);
  const total = POLL.options.reduce((sum, option) => sum + option.votes, 0) + (choice === null ? 0 : 1);
  return (
    <div className="landing-cell" data-tone="peach">
      <p className="landing-kicker flex items-center justify-between"><span className="flex items-center gap-2"><span className="volt-dot" aria-hidden />Campus poll</span><span className="text-[var(--muted-ink)]">preview · 1-click</span></p>
      <h3 className="mt-3 text-2xl font-bold">{POLL.question}</h3>
      <div className="poll-choices max-w-2xl" role="group" aria-label={POLL.question}>
        {POLL.options.map((option, index) => {
          const votes = option.votes + (choice === index ? 1 : 0);
          const percent = Math.round(votes / total * 100);
          return <button key={option.label} type="button" className="poll-choice" disabled={choice !== null} data-mine={choice === index} onClick={() => setChoice(index)}>
            {choice !== null && <span className="poll-choice__fill" style={{ width: `${percent}%` }} aria-hidden />}
            <span>{option.label}</span>
            {choice !== null && <span className="mono poll-percent">{percent}%</span>}
          </button>;
        })}
      </div>
      <p className="poll-foot mono max-w-2xl"><span>{total} votes</span><span>{choice === null ? "Tap to vote" : "Vote recorded (preview)"}</span></p>
    </div>
  );
}
