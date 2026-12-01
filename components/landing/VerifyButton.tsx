"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Shuffle } from "lucide-react";
import { iiitnEmailPattern } from "@/lib/validation/auth";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Identicon } from "@/components/ui/Identicon";
import { cn } from "@/lib/utils";

// Each segment of an institute address, checked as you type.
const SEGMENTS = [
  { label: "DEGREE", hint: "2L", pattern: /^[a-zA-Z]{2}/ },
  { label: "YEAR", hint: "2D", pattern: /^[a-zA-Z]{2}\d{2}/ },
  { label: "BRANCH", hint: "3L", pattern: /^[a-zA-Z]{2}\d{2}[a-zA-Z]{3}/ },
  { label: "ROLL", hint: "3D", pattern: /^[a-zA-Z]{2}\d{2}[a-zA-Z]{3}\d{3}/ },
  { label: "@iiitn.ac.in", hint: "", pattern: /^[a-zA-Z]{2}\d{2}[a-zA-Z]{3}\d{3}@iiitn\.ac\.in$/ },
];

const ADJECTIVES = ["clever", "quiet", "midnight", "paper", "lucky", "sleepy", "neon", "brave", "chai", "little"];
const NOUNS = ["eagle", "orbit", "mango", "plane", "comet", "otter", "falcon", "panda", "lynx", "koala"];
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const randomAlias = () => `${pick(ADJECTIVES)}_${pick(NOUNS)}_${Math.floor(Math.random() * 9000) + 1000}`;

function VerifyForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [alias, setAlias] = useState(randomAlias);
  const value = email.trim().toLowerCase();
  const passed = SEGMENTS.map(segment => segment.pattern.test(value));
  const shapeOk = passed.every(Boolean);

  const submit = () => {
    if (!shapeOk) { setError("Use your full institute address, e.g. bt23cse041@iiitn.ac.in."); return; }
    // The signup API accepts B.Tech addresses on the supported branches only.
    if (!iiitnEmailPattern.test(value)) { setError("Signup is open to B.Tech CSE, CSA, CSD, CSH, ECE and IoT addresses for now."); return; }
    router.push(`/signup?email=${encodeURIComponent(value)}`);
  };

  return (
    <form className="flex flex-col gap-4 p-5" onSubmit={event => { event.preventDefault(); submit(); }}>
      <div className="flex items-center gap-4 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] p-3">
        <Identicon seed={alias} size={56} className="border-2" />
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-[var(--ink-muted)]">You could appear as</p>
          <p className="truncate font-mono text-[15px] font-bold">u/{alias}</p>
          <p className="text-xs text-[var(--ink-muted)]">Example alias. You pick your own handle next.</p>
        </div>
        <button type="button" className="icon-btn shrink-0" onClick={() => setAlias(randomAlias())} aria-label="Generate another alias"><Shuffle size={12} strokeWidth={2.5} aria-hidden />New</button>
      </div>

      <label htmlFor="verify-email" className="eyebrow">Institute email</label>
      <input id="verify-email" className="verify-input -mt-2" type="email" inputMode="email" autoComplete="email" spellCheck={false} autoFocus value={email}
        placeholder="bt23cse041@iiitn.ac.in" aria-invalid={!!error} aria-describedby="verify-segments verify-status"
        onChange={event => { setEmail(event.target.value); setError(null); }} />
      <ol id="verify-segments" className="segment-row -mt-1" aria-label="Address check">
        {SEGMENTS.map((segment, index) => <li key={segment.label} className="segment" data-state={passed[index] ? (index === SEGMENTS.length - 1 ? "done" : "ok") : "idle"}>
          [{segment.label}{segment.hint && `: ${segment.hint}`}]
        </li>)}
      </ol>
      <p id="verify-status" role="status" className={cn("text-sm", error ? "error-panel" : "text-[var(--ink-muted)]")}>
        {error ?? "Used only to confirm you’re a student. We send a one-time code here; it never appears on your posts."}
      </p>

      <button type="submit" className="btn-pill btn-pill--lime w-full">Verify with OTP <ArrowRight size={16} aria-hidden /></button>
      <p className="text-center text-sm">Already verified? <Link href="/signin" className="font-bold underline underline-offset-4">Sign in</Link></p>
    </form>
  );
}

/** A button that opens the campus-email check, then hands the address to the existing OTP signup. */
export default function VerifyButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>{children}</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md p-0" aria-describedby="verify-description">
          <div className="dialog-strip">
            <div>
              <DialogTitle>Get inside Cipher</DialogTitle>
              <DialogDescription id="verify-description" className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider">@iiitn.ac.in only · zero real names</DialogDescription>
            </div>
          </div>
          {open && <VerifyForm />}
        </DialogContent>
      </Dialog>
    </>
  );
}
