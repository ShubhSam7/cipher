"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BarChart3, Bookmark, Flame, HelpCircle, Home, LogOut, MoreHorizontal, RefreshCw, Settings, User } from "lucide-react";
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
      {name === "Saved" && <SavedCount />}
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

export function IdentityModule() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { user, logout } = useAuthStore();
  if (!hydrated || !user) return <div className="identity-module" />;
  return (
    <div className="identity-module">
      <p className="side-label px-0">Identity</p>
      <div className="identity-card">
        <Identicon seed={user.user_handle} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[13px] font-medium">{user.user_handle}</p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Pseudonym</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger className="icon-btn px-1.5" aria-label="Account menu"><MoreHorizontal size={14} aria-hidden /></DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top">
            <DropdownMenuItem onSelect={() => router.push(`/u/${user.user_handle}`)}><User className="h-4 w-4" aria-hidden /> Profile</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/settings")}><Settings className="h-4 w-4" aria-hidden /> Settings</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/about")}>About Cipher</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={async () => { await logout(); router.push("/"); }}><LogOut className="h-4 w-4" aria-hidden /> Log out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {/* Handles change in Settings, at most once every 30 days. */}
      <Link href="/settings" className="icon-btn mt-2 w-full justify-between" title="Change your pseudonym in Settings">
        <span className="flex items-center gap-2"><RefreshCw size={13} aria-hidden />Rotate alias</span><span className="keycap">R</span>
      </Link>
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="sidebar-rail hidden shrink-0 flex-col lg:flex">
      <div className="side-head">
        <Link href="/feed" className="wordmark" aria-label="Cipher home">CIPHER</Link>
        <div><span className="status-pill"><span className="volt-dot" aria-hidden />IIITN // ONLINE</span></div>
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="side-section"><p className="side-label">Views</p><Suspense><Views /></Suspense></div>
        <div className="side-section border-b-0"><p className="side-label"><span>Channels</span><Link href="/community" prefetch={false} className="normal-case tracking-normal">+ explore</Link></p><Channels /></div>
      </nav>
      <IdentityModule />
    </aside>
  );
}
