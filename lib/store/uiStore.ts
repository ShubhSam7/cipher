import { create } from "zustand";
import type { PostDTO } from "@/lib/posts";

interface UiState {
  isCreatePostOpen: boolean;
  setCreatePostOpen: (open: boolean) => void;
  // Posts created from the dialog this session, newest first. The feed merges
  // them in so they appear immediately without a refetch.
  createdPosts: PostDTO[];
  addCreatedPost: (post: PostDTO) => void;
  communitiesRevision: number;
  refreshCommunities: () => void;
  // Bumped when the viewer saves or unsaves a post, so the Saved count refreshes.
  savedRevision: number;
  refreshSaved: () => void;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  // The feed's inline composer (toggled by "+ New Post" and the N key).
  isComposerOpen: boolean;
  setComposerOpen: (open: boolean) => void;
  isMenuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  isCreatePostOpen: false,
  setCreatePostOpen: (isCreatePostOpen) => set({ isCreatePostOpen }),
  createdPosts: [],
  addCreatedPost: (post) => set((state) => ({ createdPosts: [post, ...state.createdPosts] })),
  communitiesRevision: 0,
  refreshCommunities: () => set(state => ({ communitiesRevision: state.communitiesRevision + 1 })),
  savedRevision: 0,
  refreshSaved: () => set(state => ({ savedRevision: state.savedRevision + 1 })),
  isSearchOpen: false,
  setSearchOpen: (isSearchOpen) => set({ isSearchOpen }),
  isComposerOpen: false,
  setComposerOpen: (isComposerOpen) => set({ isComposerOpen }),
  isMenuOpen: false,
  setMenuOpen: (isMenuOpen) => set({ isMenuOpen }),
}));
