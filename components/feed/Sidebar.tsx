"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut, Moon, Settings, Sun, User } from "lucide-react";
import NavList from "@/components/nav/NavList";
import { CipherMark } from "@/components/brand/CipherMark";
import { UserAvatar } from "@/components/ui/avatar";
import { useAuthStore } from "@/lib/store/authStore";
import { useHydrated } from "@/lib/hooks/useHydrated";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Sidebar() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { user, logout } = useAuthStore();
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <aside className="sidebar-rail sticky hidden shrink-0 flex-col md:flex">
      <Link href="/feed" className="side-brand" aria-label="Cipher home">
        <span className="brand-mark" aria-hidden><CipherMark size={26} /></span>
        <span className="nav-label text-[17px] font-semibold tracking-tight">cipher</span>
        <span className="side-badge mono nav-label">IIITN</span>
      </Link>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto">
        <NavList />
      </nav>
      {hydrated && user && <DropdownMenu>
        <DropdownMenuTrigger className="side-user" aria-label="Account menu">
          <UserAvatar handle={user.user_handle} size="sm" />
          <span className="nav-label min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">u/{user.user_handle}</span>
            <span className="metadata block">Pseudonymous</span>
          </span>
          <Settings size={16} className="nav-label shrink-0 text-muted-foreground" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top">
          <DropdownMenuItem onSelect={() => router.push(`/u/${user.user_handle}`)}><User className="h-4 w-4" aria-hidden /> Profile</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => router.push("/settings")}><Settings className="h-4 w-4" aria-hidden /> Settings</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
            {resolvedTheme === "dark" ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />} {resolvedTheme === "dark" ? "Light" : "Dark"} theme
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={async () => { await logout(); router.push("/"); }}><LogOut className="h-4 w-4" aria-hidden /> Log out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>}
    </aside>
  );
}
