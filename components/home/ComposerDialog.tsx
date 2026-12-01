"use client";

import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useUiStore } from "@/lib/store/uiStore";
import type { StreamItem } from "@/lib/validation/stream";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import Composer from "./Composer";

const hrefOf = (item: StreamItem) => item.kind === "post" ? `/post/${item.id}` : item.kind === "question" ? `/questions/${item.id}` : `/polls/${item.id}`;

/** The one place to create a post, question or poll: opened by N, "+ New Post", the profile prompt and the mobile +. */
export default function ComposerDialog() {
  const open = useUiStore(state => state.isCreatePostOpen);
  const setOpen = useUiStore(state => state.setCreatePostOpen);
  const mode = useUiStore(state => state.composerMode);
  const addCreatedItem = useUiStore(state => state.addCreatedItem);
  const pathname = usePathname();
  const router = useRouter();

  const created = (item: StreamItem) => {
    addCreatedItem(item);
    setOpen(false);
    const label = item.kind === "post" ? "Posted" : item.kind === "question" ? "Question asked" : "Poll is live";
    // The home feed shows new items in place; elsewhere, offer a way there.
    toast.success(label, pathname === "/feed" ? undefined : { action: { label: "View", onClick: () => router.push(hrefOf(item)) } });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg p-0" aria-describedby="composer-description">
        <div className="dialog-strip">
          <div>
            <DialogTitle>New on Cipher</DialogTitle>
            <DialogDescription id="composer-description" className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider">Posting under your pseudonym</DialogDescription>
          </div>
        </div>
        {/* Keyed by mode so reopening in a different mode starts fresh. */}
        {open && <Composer key={mode} initialMode={mode} onCreated={created} onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
