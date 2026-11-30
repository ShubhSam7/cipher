"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Home, Plus, Search, User } from "lucide-react";
import { useUiStore } from "@/lib/store/uiStore";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Channels, ProfileRow } from "./Sidebar";
import { useGuestGate, useSignedIn } from "@/components/ViewerContext";

/** Below lg: a floating capsule for the main actions, and a sheet for channels and identity. */
export default function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const setSearchOpen = useUiStore(state => state.setSearchOpen);
  const setComposerOpen = useUiStore(state => state.setComposerOpen);
  const menuOpen = useUiStore(state => state.isMenuOpen);
  const setMenuOpen = useUiStore(state => state.setMenuOpen);
  const signedIn = useSignedIn();
  const gate = useGuestGate();
  const compose = () => {
    if (gate("post")) return;
    if (pathname === "/feed") { setComposerOpen(true); window.scrollTo({ top: 0 }); }
    else router.push("/feed?compose=1");
  };
  return <>
    <nav className="capsule-nav" aria-label="Quick">
      <Link href="/feed" aria-current={pathname === "/feed" ? "page" : undefined}><Home aria-hidden />Feed</Link>
      <button type="button" onClick={() => setSearchOpen(true)}><Search aria-hidden />Search</button>
      <button type="button" className="capsule-new" aria-label="New post" onClick={compose}><Plus aria-hidden /></button>
      <Link href="/polls" aria-current={pathname.startsWith("/polls") ? "page" : undefined}><BarChart3 aria-hidden />Polls</Link>
      <button type="button" onClick={() => setMenuOpen(true)}><User aria-hidden />You</button>
    </nav>
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetContent aria-describedby={undefined} className="flex flex-col bg-[var(--paper)] p-0 lg:hidden">
        <div className="side-head"><SheetTitle className="wordmark">CIPHER</SheetTitle></div>
        <nav aria-label="Menu" className="min-h-0 flex-1 overflow-y-auto">
          <div className="side-section"><p className="side-label">Go to</p><ul>
            {[["Popular", "/feed?sort=popular"], ["Questions", "/questions"], ["Saved", "/saved"], ["Communities", "/community"], ["Settings", "/settings"], ["About", "/about"]].map(([name, href]) => <li key={href}><Link href={href} className="view-link" onClick={() => setMenuOpen(false)} aria-current={pathname.startsWith(href) ? "page" : undefined}>{name}</Link></li>)}
          </ul></div>
          {signedIn && <div className="side-section border-b-0"><p className="side-label">Channels</p><Channels onNavigate={() => setMenuOpen(false)} /></div>}
        </nav>
        <ProfileRow onNavigate={() => setMenuOpen(false)} />
      </SheetContent>
    </Sheet>
  </>;
}
