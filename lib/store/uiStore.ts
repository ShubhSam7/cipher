import { create } from "zustand";
import type { PostDTO } from "@/lib/posts";
import type { StreamItem } from "@/lib/validation/stream";

export type ComposerMode = "post" | "question" | "poll";

interface UiState {
  // The composer dialog (N, "+ New Post", the profile prompt bar, the mobile +).
  isCreatePostOpen: boolean;
  setCreatePostOpen: (open: boolean) => void;
  composerMode: ComposerMode;
  openComposer: (mode?: ComposerMode) => void;
  // Posts created from the dialog this session, newest first. The feed merges
  // them in so they appear immediately without a refetch.
  createdPosts: PostDTO[];
  addCreatedPost: (post: PostDTO) => void;
  // Every item created this session (posts, questions, polls), newest first, for the home stream.
  createdItems: StreamItem[];
  addCreatedItem: (item: StreamItem) => void;
  communitiesRevision: number;
  refreshCommunities: () => void;
  // Bumped when the viewer saves or unsaves a post, so the Saved count refreshes.
  savedRevision: number;
  refreshSaved: () => void;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  isMenuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  isCreatePostOpen: false,
  setCreatePostOpen: (isCreatePostOpen) => set({ isCreatePostOpen }),
  composerMode: "post",
  openComposer: (composerMode = "post") => set({ isCreatePostOpen: true, composerMode }),
  createdPosts: [],
  addCreatedPost: (post) => set((state) => ({ createdPosts: [post, ...state.createdPosts] })),
  createdItems: [],
  addCreatedItem: (item) => set((state) => ({
    createdItems: [item, ...state.createdItems],
    createdPosts: item.kind === "post" ? [item.post, ...state.createdPosts] : state.createdPosts,
  })),
  communitiesRevision: 0,
  refreshCommunities: () => set(state => ({ communitiesRevision: state.communitiesRevision + 1 })),
  savedRevision: 0,
  refreshSaved: () => set(state => ({ savedRevision: state.savedRevision + 1 })),
  isSearchOpen: false,
  setSearchOpen: (isSearchOpen) => set({ isSearchOpen }),
  isMenuOpen: false,
  setMenuOpen: (isMenuOpen) => set({ isMenuOpen }),
}));
