"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { navItems, utilityNavItems } from "./navItems";
import { useAuthStore } from "@/lib/store/authStore";
import { useUiStore } from "@/lib/store/uiStore";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { useApi } from "@/lib/hooks/useApi";
import JoinedCommunities from "./JoinedCommunities";

function SavedCount() {
  const revision = useUiStore(state => state.savedRevision);
  const { data } = useApi<{ total: number }>(`/api/v1/saved?countOnly=1&revision=${revision}`);
  return data && data.total > 0 ? <span className="nav-count mono" aria-label={`${data.total} saved`}>{data.total}</span> : null;
}

export default function NavList({ onNavigate, showUtility = false }: { onNavigate?: () => void; showUtility?: boolean }) {
  const pathname = usePathname();
  const userId = useAuthStore(state => state.user?.id);
  const hydrated = useHydrated();
  const signedIn = hydrated && !!userId;

  return (
    <><ul className="space-y-0.5">
      {[...navItems, ...(showUtility ? utilityNavItems : [])].map(({ name, path, icon: Icon, tone }) => {
        const isActive = pathname === path || pathname.startsWith(`${path}/`) || (path === "/feed" && (pathname === "/post" || pathname.startsWith("/post/")));
        return (
          <li key={path} className={path === "/settings" ? "nav-utility-start" : undefined}>
            <Link
              href={path}
              prefetch={false}
              data-tone={tone}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn("nav-link flex items-center justify-between gap-3 transition-colors", isActive && "nav-link--active")}
            >
              <span className="flex items-center gap-3">
                <span className="nav-icon"><Icon aria-hidden /></span>
                <span className="nav-label">{name}</span>
              </span>
              <span className="nav-end">
                {path === "/saved" && signedIn && <SavedCount />}
                {isActive && path !== "/saved" && <span className="nav-live" aria-hidden />}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>{signedIn && <JoinedCommunities key={userId} onNavigate={onNavigate} />}</>
  );
}
