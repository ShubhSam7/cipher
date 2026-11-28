"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { apiJSON, jsonBody } from "@/lib/apiFetch";
import { useApi } from "@/lib/hooks/useApi";
import { useUiStore } from "@/lib/store/uiStore";
import type { CommunityDTO } from "@/lib/validation/communities";
import { pollSchema, type PollDTO } from "@/lib/validation/polls";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export interface PollDraft { question: string; options: string[]; communitySlug?: string }
const MAX_OPTIONS = 4;
const DURATIONS = [{ value: "1h", label: "1 hour" }, { value: "1d", label: "24 hours" }, { value: "3d", label: "3 days" }, { value: "7d", label: "7 days" }] as const;

function Form({ draft, onDone }: { draft: PollDraft; onDone: (poll?: PollDTO) => void }) {
  const revision = useUiStore(state => state.communitiesRevision);
  const { data } = useApi<{ communities: CommunityDTO[] }>(`/api/v1/communities?revision=${revision}`);
  const joined = data?.communities.filter(community => community.isMember) ?? [];
  const [question, setQuestion] = useState(draft.question);
  const [options, setOptions] = useState(draft.options.length >= 2 ? draft.options.slice(0, MAX_OPTIONS) : ["", ""]);
  const [communitySlug, setCommunitySlug] = useState(draft.communitySlug ?? "");
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]["value"]>("1d");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A template may name a community the viewer hasn't joined; fall back to campus-wide.
  const community = joined.find(item => item.slug === communitySlug);

  async function submit() {
    const parsed = pollSchema.safeParse({ question, options: options.map(option => option.trim()).filter(Boolean), duration, communityId: community?.id });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your poll"); return; }
    setBusy(true);
    setError(null);
    try {
      const { poll } = await apiJSON<{ poll: PollDTO }>("/api/v1/polls", jsonBody("POST", parsed.data));
      toast.success("Poll published");
      onDone(poll);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't publish the poll");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="poll-form" onSubmit={event => { event.preventDefault(); void submit(); }}>
      <div className="poll-form__head">
        <DialogTitle className="flex items-center gap-2 text-base font-semibold" data-tone="peach"><span className="tone-dot" aria-hidden />Create a campus poll</DialogTitle>
        <DialogDescription className="sr-only">Ask a question with up to four options. Voters see live results after they vote.</DialogDescription>
      </div>
      <div className="poll-form__body">
        <label className="poll-form__label" htmlFor="poll-question">Question</label>
        <input id="poll-question" className="poll-form__input" autoFocus value={question} maxLength={200} disabled={busy}
          placeholder="e.g., Should the reading room stay open 24/7 during end-sems?" onChange={event => setQuestion(event.target.value)} />

        <div className="flex justify-between"><span className="poll-form__label">Options</span><span className="poll-form__label mono">{options.length} of {MAX_OPTIONS}</span></div>
        <div className="space-y-2">
          {options.map((option, index) => <div key={index} className="flex items-center gap-2">
            <input aria-label={`Option ${index + 1}`} className="poll-form__input" value={option} maxLength={120} disabled={busy} placeholder={`Option ${index + 1}`}
              onChange={event => setOptions(previous => previous.map((value, position) => position === index ? event.target.value : value))} />
            {options.length > 2 && <button type="button" className="card-action" aria-label={`Remove option ${index + 1}`} onClick={() => setOptions(previous => previous.filter((_, position) => position !== index))}><X aria-hidden /></button>}
          </div>)}
        </div>
        {options.length < MAX_OPTIONS && <button type="button" className="poll-form__add" data-tone="peach" onClick={() => setOptions(previous => [...previous, ""])}><Plus size={14} aria-hidden />Add option</button>}

        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="poll-form__label">Community</span>
            <select className="poll-form__input" value={community?.slug ?? ""} disabled={busy} onChange={event => setCommunitySlug(event.target.value)}>
              <option value="">Campus-wide</option>
              {joined.map(item => <option key={item.id} value={item.slug}>c/{item.slug}{item.isPublic ? "" : " (members)"}</option>)}
            </select>
          </label>
          <label className="block"><span className="poll-form__label">Duration</span>
            <select className="poll-form__input" value={duration} disabled={busy} onChange={event => setDuration(event.target.value as typeof duration)}>
              {DURATIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </div>
        {draft.communitySlug && !community && data && <p className="metadata">Join c/{draft.communitySlug} to post this poll there. It will be campus-wide for now.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      <div className="poll-form__foot">
        <Button type="button" variant="ghost" size="sm" className="min-h-9" disabled={busy} onClick={() => onDone()}>Cancel</Button>
        <Button type="submit" size="sm" className="min-h-9" disabled={busy || !question.trim()}>{busy ? "Publishing…" : "Publish poll"}</Button>
      </div>
    </form>
  );
}

export default function CreatePollDialog({ draft, onClose }: { draft: PollDraft | null; onClose: (poll?: PollDTO) => void }) {
  return (
    <Dialog open={!!draft} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md p-0">
        {/* Keyed by draft so each template starts from its own values. */}
        {draft && <Form key={JSON.stringify(draft)} draft={draft} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
