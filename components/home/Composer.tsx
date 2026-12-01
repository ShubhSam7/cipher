"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { apiJSON, jsonBody } from "@/lib/apiFetch";
import { useApi } from "@/lib/hooks/useApi";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { useAuthStore } from "@/lib/store/authStore";
import { useUiStore, type ComposerMode } from "@/lib/store/uiStore";
import type { PostDTO } from "@/lib/posts";
import type { CommunityDTO } from "@/lib/validation/communities";
import type { PollDTO } from "@/lib/validation/polls";
import type { QuestionDTO } from "@/lib/validation/questions";
import type { StreamItem } from "@/lib/validation/stream";
import { createPostSchema, MAX_CONTENT_LENGTH } from "@/lib/validation/posts";
import { pollSchema } from "@/lib/validation/polls";
import { questionSchema } from "@/lib/validation/questions";
import { UserAvatar } from "@/components/ui/avatar";

type Mode = ComposerMode;
const MODES: { value: Mode; label: string; tone: string }[] = [
  { value: "post", label: "Post", tone: "lime" },
  { value: "question", label: "Question", tone: "rose" },
  { value: "poll", label: "Poll", tone: "lavender" },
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

/** Tags typed in the #tags field, appended to the text so the server parses them like inline hashtags. */
export function withTags(text: string, tags: string) {
  const present = new Set((text.match(/#\w+/g) ?? []).map(tag => tag.toLowerCase()));
  const extra = [...new Set(tags.split(/[\s,]+/).map(tag => tag.replace(/^#+/, "")).filter(tag => /^\w+$/.test(tag)).map(tag => `#${tag}`))]
    .filter(tag => !present.has(tag.toLowerCase()));
  return extra.length ? `${text.trim()}\n\n${extra.join(" ")}` : text.trim();
}

export default function Composer({ onCreated, onClose, initialMode = "post" }: { onCreated: (item: StreamItem) => void; onClose?: () => void; initialMode?: Mode }) {
  const hydrated = useHydrated();
  const user = useAuthStore(state => state.user);
  const communitiesRevision = useUiStore(state => state.communitiesRevision);
  const { data: communities } = useApi<{ communities: CommunityDTO[] }>(`/api/v1/communities?revision=${communitiesRevision}`);
  const joined = communities?.communities.filter(community => community.isMember) ?? [];
  const [mode, setMode] = useState<Mode>(initialMode);
  const [text, setText] = useState("");
  const [tags, setTags] = useState("");
  const [options, setOptions] = useState(["", "", ""]);
  const [communityId, setCommunityId] = useState("");
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]["value"]>("1d");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const filledOptions = options.map(option => option.trim()).filter(Boolean);
  const ready = text.trim().length > 0 && (mode !== "poll" || filledOptions.length >= 2);

  const reset = () => { setText(""); setTags(""); setOptions(["", "", ""]); setError(null); };

  async function submit() {
    if (!ready || busy) return;
    const body = mode === "poll" ? text.trim() : withTags(text, tags);
    if (body.length > LIMITS[mode]) { setError(`That’s ${body.length - LIMITS[mode]} characters over the limit once tags are added.`); return; }
    setBusy(true);
    setError(null);
    try {
      if (mode === "post") {
        const { post } = await apiJSON<{ post: PostDTO }>("/api/v1/posts", jsonBody("POST", createPostSchema.parse({ content: body, communityId: communityId || undefined })));
        onCreated({ kind: "post", id: post.id, createdAt: post.createdAt, post });
      } else if (mode === "question") {
        const { input, error } = questionFromText(body);
        if (!input) { setError(error); return; }
        const { question } = await apiJSON<{ question: QuestionDTO }>("/api/v1/questions", jsonBody("POST", input));
        onCreated({ kind: "question", id: question.id, createdAt: question.createdAt, question: { ...question, topAnswer: null } });
      } else {
        const parsed = pollSchema.safeParse({ question: body, options: filledOptions, duration, communityId: communityId || undefined });
        if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your poll"); return; }
        const { poll } = await apiJSON<{ poll: PollDTO }>("/api/v1/polls", jsonBody("POST", parsed.data));
        onCreated({ kind: "poll", id: poll.id, createdAt: poll.createdAt, poll });
      }
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const placeholder = mode === "post" ? `Something on your mind${hydrated && user ? `, u/${user.user_handle}` : ""}?` : mode === "question" ? "Ask IIIT Nagpur anything. The first line becomes the title." : "Ask a campus poll question…";

  return (
    <form id="composer" className="composer" onSubmit={event => { event.preventDefault(); void submit(); }}
      onKeyDown={event => { if (event.key === "Escape" && onClose) { event.preventDefault(); onClose(); } }}>
      <div role="tablist" aria-label="What are you creating?" className="composer-modes">
        {MODES.map(option => <button key={option.value} type="button" role="tab" aria-selected={mode === option.value} className="composer-tab" data-tone={option.tone}
          onClick={() => { setMode(option.value); setError(null); }}>
          {option.label}
        </button>)}
      </div>

      <div className="composer-row justify-between">
        <span className="flex min-w-0 items-center gap-2">
          {hydrated && user ? <UserAvatar handle={user.user_handle} size="md" /> : <span className="h-7 w-7 shrink-0 rounded-[4px] border-2 border-[var(--ink)]" />}
          <span className="truncate font-mono text-xs font-bold">{hydrated && user ? `u/${user.user_handle}` : "Pseudonymous"}</span>
        </span>
        {mode !== "question" && <label className="flex items-center gap-2">
          <span className="composer-label">Channel</span>
          <select className="composer-select" value={communityId} disabled={busy} onChange={event => setCommunityId(event.target.value)}>
            <option value="">#general</option>
            {joined.map(community => <option key={community.id} value={community.id}>#{community.slug}{community.isPublic ? "" : " (members)"}</option>)}
          </select>
        </label>}
      </div>

      <label htmlFor="composer-text" className="sr-only">{mode === "poll" ? "Poll question" : mode === "question" ? "Question" : "Post"}</label>
      <textarea id="composer-text" autoFocus value={text} maxLength={LIMITS[mode]} placeholder={placeholder} disabled={busy}
        className={mode === "poll" ? "composer-text composer-text--short" : "composer-text"}
        onChange={event => setText(event.target.value)}
        onKeyDown={event => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void submit(); } }} />

      {mode === "poll" && <fieldset className="option-rows">
        <legend className="composer-label mb-2">Options</legend>
        {options.map((option, index) => <label key={index} className="option-row">
          <span className={`option-num ${index > 1 ? "opacity-60" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
          <input value={option} maxLength={120} disabled={busy} placeholder={`Option ${index + 1}${index > 1 ? " (optional)" : ""}`}
            onChange={event => setOptions(previous => previous.map((value, position) => position === index ? event.target.value : value))} />
        </label>)}
      </fieldset>}

      {mode !== "poll" && <label className="flex flex-col gap-1.5">
        <span className="composer-label">#Tags <span className="font-normal normal-case tracking-normal text-[var(--ink-muted)]">optional</span></span>
        <input className="composer-field" value={tags} disabled={busy} placeholder="#placements #hostel" onChange={event => setTags(event.target.value)} />
      </label>}

      {error && <p role="alert" className="error-panel text-sm">{error}</p>}

      <div className="composer-foot">
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          {mode === "poll" && <span>Ends in{" "}
            <select aria-label="Poll length" value={duration} onChange={event => setDuration(event.target.value as typeof duration)} disabled={busy}>
              {DURATIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select></span>}
          <span aria-live="polite">{text.length}/{LIMITS[mode]}</span>
          <span className="hidden sm:inline">⌘/Ctrl + Enter</span>
        </span>
        <button type="submit" className="btn-primary shrink-0 font-mono uppercase tracking-wide" disabled={!ready || busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
          Publish to Cipher {!busy && <ArrowRight size={16} aria-hidden />}
        </button>
      </div>
    </form>
  );
}
