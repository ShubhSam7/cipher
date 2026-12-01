"use client";
import { Plus } from "lucide-react";
import { useUiStore } from "@/lib/store/uiStore";
import { useAuthStore } from "@/lib/store/authStore";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { UserAvatar } from "@/components/ui/avatar";

/** The inline prompt that opens the composer dialog. */
export default function FeedIntro() {
  const openComposer = useUiStore(state => state.openComposer);
  const user = useAuthStore(state => state.user);
  const hydrated = useHydrated();
  return (
    <button type="button" className="prompt-bar" aria-haspopup="dialog" onClick={() => openComposer()}>
      <span className="flex min-w-0 items-center gap-3">
        {hydrated && user ? <UserAvatar handle={user.user_handle} size="md" /> : <span className="h-7 w-7 shrink-0 rounded-[4px] border-2 border-[var(--ink)]" />}
        <span className="min-w-0 break-words">Something on your mind{hydrated && user ? `, u/${user.user_handle}` : ""}?</span>
      </span>
      <span className="round-add" aria-hidden><Plus size={18} strokeWidth={2.5} /></span>
    </button>
  );
}
