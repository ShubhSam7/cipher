import SessionSync from "@/components/SessionSync";
import Sidebar from "@/components/feed/Sidebar";
import MobileNav from "@/components/feed/MobileNav";
import Shortcuts from "@/components/feed/Shortcuts";
import CreatePostModal from "@/components/feed/CreatePostModal";
import SearchDialog from "@/components/home/SearchDialog";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <a
        href="#main"
        className="sr-only z-50 bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <SessionSync />
      <Shortcuts />
      <div className="app-frame">
        <Sidebar />
        <main id="main" tabIndex={-1} className="app-content focus:outline-none">
          {children}
        </main>
      </div>
      <MobileNav />
      <CreatePostModal />
      <SearchDialog />
    </div>
  );
}
