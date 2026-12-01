"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function BackButton({ fallback = "/feed", label = "Back" }: { fallback?: string; label?: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className="back-btn w-fit"
    >
      <ArrowLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden />
      {label}
    </button>
  );
}
