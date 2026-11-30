"use client";

import { createContext, useCallback, useContext, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuthStore } from "@/lib/store/authStore";

const SignedIn = createContext(true);

/** Whether the server saw a session for this request. Signed-out readers get a read-only app. */
export function ViewerProvider({ signedIn, children }: { signedIn: boolean; children: React.ReactNode }) {
  useEffect(() => {
    // A stale persisted user must not make a signed-out tab look signed in.
    if (!signedIn && useAuthStore.getState().user) useAuthStore.getState().clear();
  }, [signedIn]);
  return <SignedIn.Provider value={signedIn}>{children}</SignedIn.Provider>;
}

export const useSignedIn = () => useContext(SignedIn);

export function signInHref(next: string) {
  return `/signin?next=${encodeURIComponent(next)}`;
}

/**
 * Returns a guard for interactive actions: for guests it sends them to sign in and returns true
 * (the caller stops); for signed-in users it returns false.
 */
export function useGuestGate() {
  const signedIn = useSignedIn();
  const router = useRouter();
  const pathname = usePathname();
  return useCallback((action = "join in") => {
    if (signedIn) return false;
    toast(`Sign in to ${action}`, { description: "Cipher is read-only until you verify your campus email." });
    router.push(signInHref(pathname));
    return true;
  }, [signedIn, router, pathname]);
}
