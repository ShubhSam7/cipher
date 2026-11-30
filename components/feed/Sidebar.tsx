"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BarChart3, Bookmark, Check, Flame, HelpCircle, Home, Info, LogOut, MoreHorizontal, Plus, Settings, User } from "lucide-react";
import { useTheme } from "next-themes";
import { THEMES } from "@/components/theme/ThemeSwitch";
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
      <span className="flex items-center gap-3"><Icon aria-hidden />{name}</span>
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
  const { theme, setTheme } = useTheme();
  if (!signedIn) return (
    <div className="profile-row flex-col items-stretch gap-2">
      <p className="text-xs text-[var(--muted-ink)]">You’re reading as a guest.</p>
      <Link href={signInHref(pathname)} onClick={onNavigate} className="cobalt-btn w-full">Sign in</Link>
      <Link href="/signup" onClick={onNavigate} className="ghost-btn w-full justify-center">Join with campus email</Link>
    </div>
  );
  if (!hydrated || !user) return <div className="profile-row" />;
  return (
    <div className="profile-row">
      <Link href={`/u/${user.user_handle}`} onClick={onNavigate} className="profile-link" aria-label={`Your profile, u/${user.user_handle}`}>
        <Identicon seed={user.user_handle} size={28} />
        <span className="min-w-0 truncate font-mono text-[13px]">u/{user.user_handle}</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger className="icon-btn h-8 w-8 px-0" aria-label="Account menu"><MoreHorizontal size={15} aria-hidden /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top">
          <DropdownMenuItem onSelect={() => router.push(`/u/${user.user_handle}`)}><User className="h-4 w-4" aria-hidden /> Profile</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => router.push("/settings")}><Settings className="h-4 w-4" aria-hidden /> Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          {THEMES.map(({ value, label, icon: Icon }) => <DropdownMenuItem key={value} onSelect={event => { event.preventDefault(); setTheme(value); }}>
            <Icon className="h-4 w-4" aria-hidden /> {label}{theme === value && <Check className="ml-auto h-4 w-4" aria-label="selected" />}
          </DropdownMenuItem>)}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => router.push("/about")}><Info className="h-4 w-4" aria-hidden /> About Cipher</DropdownMenuItem>
          <DropdownMenuItem destructive onSelect={async () => { await logout(); router.push("/"); }}><LogOut className="h-4 w-4" aria-hidden /> Log out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function Sidebar() {
  const signedIn = useSignedIn();
  return (
    <aside className="sidebar-rail hidden shrink-0 flex-col lg:flex">
      <div className="side-head">
        <Link href="/feed" className="wordmark" aria-label="Cipher home">CIPHER</Link>
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="side-section"><p className="side-label">Views</p><Suspense><Views /></Suspense></div>
        {signedIn && <div className="side-section border-b-0"><p className="side-label"><span>Channels</span><Link href="/community" prefetch={false} className="icon-btn normal-case tracking-normal"><Plus size={13} aria-hidden />Explore</Link></p><Channels /></div>}
      </nav>
      <ProfileRow />
    </aside>
  );
}
