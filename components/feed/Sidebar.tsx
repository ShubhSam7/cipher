"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BarChart3, Bookmark, Flame, HelpCircle, Home, Info, LogOut, MoreHorizontal, Plus, Settings, User } from "lucide-react";
import { signInHref, useSignedIn } from "@/components/ViewerContext";
import { Identicon } from "@/components/ui/Identicon";
import { useAuthStore } from "@/lib/store/authStore";
import { useUiStore } from "@/lib/store/uiStore";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { useApi } from "@/lib/hooks/useApi";
import type { CommunityDTO } from "@/lib/validation/communities";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function SavedCount() {
  const revision = useUiStore(state => state.savedRevision);
  const { data } = useApi<{ total: number }>(`/api/v1/saved?countOnly=1&revision=${revision}`);
  return data && data.total > 0 ? <span className="count-tag" aria-label={`${data.total} saved`}>{data.total}</span> : null;
}

function Views({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const signedIn = useSignedIn();
  const popular = useSearchParams().get("sort") === "popular";
  const views = [
    { name: "Feed", href: "/feed", icon: Home, active: pathname === "/feed" && !popular },
    { name: "Popular", href: "/feed?sort=popular", icon: Flame, active: pathname === "/feed" && popular },
    { name: "Questions", href: "/questions", icon: HelpCircle, active: pathname.startsWith("/questions") },
    { name: "Polls", href: "/polls", icon: BarChart3, active: pathname.startsWith("/polls") },
    { name: "Saved", href: "/saved", icon: Bookmark, active: pathname.startsWith("/saved") },
  ];
  return <ul>{views.map(({ name, href, icon: Icon, active }) => <li key={name}>
    <Link href={href} prefetch={false} onClick={onNavigate} className="view-link" aria-current={active ? "page" : undefined}>
      <span className="flex items-center gap-3"><Icon strokeWidth={1.75} aria-hidden />{name}</span>
      {name === "Saved" && signedIn && <SavedCount />}
    </Link>
  </li>)}</ul>;
}

export function Channels({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const revision = useUiStore(state => state.communitiesRevision);
  const { data } = useApi<{ communities: CommunityDTO[] }>(`/api/v1/communities?revision=${revision}`);
  // Joined communities first: they are the channels you post in.
  const communities = [...(data?.communities ?? [])].sort((a, b) => Number(b.isMember) - Number(a.isMember) || a.slug.localeCompare(b.slug));
  return <ul>
    <li><Link href="/feed" prefetch={false} onClick={onNavigate} className="channel-link" aria-current={pathname === "/feed" ? "page" : undefined}>#all</Link></li>
    {communities.map(community => {
      const href = `/c/${encodeURIComponent(community.slug)}`;
      return <li key={community.id}><Link href={href} prefetch={false} onClick={onNavigate} className="channel-link justify-between" aria-current={pathname === href ? "page" : undefined}>
        <span className="truncate">#{community.slug}</span>{community.isMember && <span className="volt-dot" aria-label="joined" />}
      </Link></li>;
    })}
  </ul>;
}

/** The signed-in pseudonym, linking to its profile, with account actions. */
export function ProfileRow({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const signedIn = useSignedIn();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { user, logout } = useAuthStore();
  if (!signedIn) return (
    <div className="profile-row flex flex-col items-stretch gap-2">
      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Reading as a guest</p>
      <Link href={signInHref(pathname)} onClick={onNavigate} className="btn-primary w-full">Sign in</Link>
      <Link href="/signup" onClick={onNavigate} className="btn-secondary w-full justify-center">Join with campus email</Link>
    </div>
  );
  if (!hydrated || !user) return <div className="profile-row"><div className="profile-card h-[50px]" aria-hidden /></div>;
  return (
    <div className="profile-row"><div className="profile-card">
      <Link href={`/u/${user.user_handle}`} onClick={onNavigate} className="profile-link" aria-label={`Your profile, u/${user.user_handle}`}>
        <Identicon seed={user.user_handle} size={28} />
        <span className="min-w-0 truncate font-mono text-[13px]">u/{user.user_handle}</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger className="profile-menu" aria-label="Account menu"><MoreHorizontal size={15} aria-hidden /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top">
          <DropdownMenuItem onSelect={() => router.push(`/u/${user.user_handle}`)}><User className="h-4 w-4" aria-hidden /> Profile</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => router.push("/settings")}><Settings className="h-4 w-4" aria-hidden /> Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => router.push("/about")}><Info className="h-4 w-4" aria-hidden /> About Cipher</DropdownMenuItem>
          <DropdownMenuItem destructive onSelect={async () => { await logout(); router.push("/"); }}><LogOut className="h-4 w-4" aria-hidden /> Log out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div></div>
  );
}

export default function Sidebar() {
  const signedIn = useSignedIn();
  return (
    <aside className="sidebar-rail hidden shrink-0 flex-col lg:flex">
      <div className="side-head">
        <Link href="/feed" className="flex items-center gap-2.5" aria-label="Cipher home">
          <Identicon seed="cipher" size={26} />
          <span className="wordmark">Cipher</span>
        </Link>
        <span className="iiitn-pill ml-auto">IIITN</span>
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="side-section"><p className="side-label">Views</p><Suspense><Views /></Suspense></div>
        {signedIn && <div className="side-section border-b-0"><p className="side-label"><span>Channels</span><Link href="/community" prefetch={false} className="icon-btn normal-case tracking-normal"><Plus size={12} strokeWidth={2.5} aria-hidden />Explore</Link></p><Channels /></div>}
      </nav>
      <ProfileRow />
    </aside>
  );
}
