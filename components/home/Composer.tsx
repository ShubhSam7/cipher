"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { apiJSON, jsonBody } from "@/lib/apiFetch";
import { useApi } from "@/lib/hooks/useApi";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { useAuthStore } from "@/lib/store/authStore";
import { useUiStore } from "@/lib/store/uiStore";
import type { PostDTO } from "@/lib/posts";
import type { CommunityDTO } from "@/lib/validation/communities";
import type { PollDTO } from "@/lib/validation/polls";
import type { QuestionDTO } from "@/lib/validation/questions";
import type { StreamItem } from "@/lib/validation/stream";
import { createPostSchema, MAX_CONTENT_LENGTH } from "@/lib/validation/posts";
import { pollSchema } from "@/lib/validation/polls";
import { questionSchema } from "@/lib/validation/questions";
import { UserAvatar } from "@/components/ui/avatar";

type Mode = "post" | "question" | "poll";
const MODES: { value: Mode; label: string; tone: string }[] = [
  { value: "post", label: "Post", tone: "lime" },
  { value: "question", label: "Question", tone: "lavender" },
  { value: "poll", label: "Poll", tone: "peach" },
];
const LIMITS: Record<Mode, number> = { post: MAX_CONTENT_LENGTH, question: MAX_CONTENT_LENGTH, poll: 200 };
const DURATIONS = [{ value: "1h", label: "1 hour" }, { value: "1d", label: "1 day" }, { value: "3d", label: "3 days" }, { value: "7d", label: "1 week" }] as const;

// A question typed in one box: the first line is its title, the whole text its body.
export function questionFromText(text: string) {
  const body = text.trim();
  const firstLine = body.split("\n")[0].trim();
  const title = firstLine.length > 200 ? `${firstLine.slice(0, 199)}…` : firstLine;
  const parsed = questionSchema.safeParse({ title, body });
  if (parsed.success) return { input: parsed.data, error: null };
  return { input: null, error: title.length < 5 ? "Write a question of at least 5 characters." : "Add a little more detail: at least 10 characters." };
}

export default function Composer({ onCreated, onClose, initialMode = "post" }: { onCreated: (item: StreamItem) => void; onClose?: () => void; initialMode?: Mode }) {
  const hydrated = useHydrated();
  const user = useAuthStore(state => state.user);
  const communitiesRevision = useUiStore(state => state.communitiesRevision);
  const { data: communities } = useApi<{ communities: CommunityDTO[] }>(`/api/v1/communities?revision=${communitiesRevision}`);
  const joined = communities?.communities.filter(community => community.isMember) ?? [];
  const [mode, setMode] = useState<Mode>(initialMode);
  const [text, setText] = useState("");
  const [options, setOptions] = useState(["", "", ""]);
  const [communityId, setCommunityId] = useState("");
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]["value"]>("1d");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const filledOptions = options.map(option => option.trim()).filter(Boolean);
  const ready = text.trim().length > 0 && (mode !== "poll" || filledOptions.length >= 2);

  const reset = () => { setText(""); setOptions(["", "", ""]); setError(null); };

  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "post") {
        const { post } = await apiJSON<{ post: PostDTO }>("/api/v1/posts", jsonBody("POST", createPostSchema.parse({ content: text.trim(), communityId: communityId || undefined })));
        onCreated({ kind: "post", id: post.id, createdAt: post.createdAt, post });
        toast.success("Posted");
      } else if (mode === "question") {
        const { input, error } = questionFromText(text);
        if (!input) { setError(error); return; }
        const { question } = await apiJSON<{ question: QuestionDTO }>("/api/v1/questions", jsonBody("POST", input));
        onCreated({ kind: "question", id: question.id, createdAt: question.createdAt, question: { ...question, topAnswer: null } });
        toast.success("Question asked");
      } else {
        const parsed = pollSchema.safeParse({ question: text, options: filledOptions, duration, communityId: communityId || undefined });
        if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your poll"); return; }
        const { poll } = await apiJSON<{ poll: PollDTO }>("/api/v1/polls", jsonBody("POST", parsed.data));
        onCreated({ kind: "poll", id: poll.id, createdAt: poll.createdAt, poll });
        toast.success("Poll is live");
      }
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const placeholder = mode === "post" ? `Something on your mind${hydrated && user ? `, u/${user.user_handle}` : ""}?` : mode === "question" ? "Ask IIIT Nagpur anything anonymously…" : "Ask a campus poll question…";

  return (
    <form id="composer" className="composer" onSubmit={event => { event.preventDefault(); void submit(); }}
      onKeyDown={event => { if (event.key === "Escape" && onClose) { event.preventDefault(); onClose(); } }}>
      <div className="composer-top">
        <div role="tablist" aria-label="Create" className="flex items-center gap-1">
          {MODES.map(option => <button key={option.value} type="button" role="tab" aria-selected={mode === option.value} className="composer-tab" data-tone={option.tone}
            onClick={() => { setMode(option.value); setError(null); }}>
            <span className="tone-dot" aria-hidden />{option.label}
          </button>)}
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted-ink)]">Posting as a pseudonym</span>
      </div>

      {mode !== "question" && <div className="channel-pills pt-3" role="group" aria-label={mode === "poll" ? "Poll in" : "Post to"}>
        <button type="button" className="channel-pill" aria-pressed={!communityId} disabled={busy} onClick={() => setCommunityId("")}>#general</button>
        {joined.map(community => <button key={community.id} type="button" className="channel-pill" aria-pressed={communityId === community.id} disabled={busy}
          onClick={() => setCommunityId(community.id)} title={community.isPublic ? undefined : "Members only"}>#{community.slug}</button>)}
      </div>}

      <div className="composer-input">
        {hydrated && user ? <UserAvatar handle={user.user_handle} size="sm" /> : <span className="h-8 w-8 shrink-0 rounded-full bg-muted" />}
        <label htmlFor="composer-text" className="sr-only">{mode === "poll" ? "Poll question" : mode === "question" ? "Question" : "Post"}</label>
        <textarea id="composer-text" autoFocus value={text} maxLength={LIMITS[mode]} rows={mode === "poll" ? 1 : 2} placeholder={placeholder} disabled={busy}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void submit(); } }} />
      </div>

      {mode === "poll" && <div className="option-rows">
        {options.map((option, index) => <label key={index} className="option-row">
          <span className={`option-num mono ${index > 1 ? "opacity-60" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
          <input value={option} maxLength={120} disabled={busy} placeholder={`Option ${index + 1}${index > 1 ? " (optional)" : ""}`}
            onChange={event => setOptions(previous => previous.map((value, position) => position === index ? event.target.value : value))} />
        </label>)}
      </div>}

      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

      <div className="composer-foot">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          {mode === "post" && <span>#hashtags make it findable</span>}
          {mode === "question" && <span>First line becomes the title</span>}
          {mode === "poll" && <span>2–3 choices · live results · ends in{" "}
            <select aria-label="Poll length" value={duration} onChange={event => setDuration(event.target.value as typeof duration)} disabled={busy}>
              {DURATIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select></span>}
          <span className="mono" aria-live="polite">{text.length}/{LIMITS[mode]}</span>
        </span>
        <button type="submit" className="cobalt-btn shrink-0" disabled={!ready || busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {mode === "poll" ? "Publish poll" : "Publish anonymously"}
        </button>
      </div>
    </form>
  );
}
