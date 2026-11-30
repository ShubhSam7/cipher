"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { iiitnEmailPattern } from "@/lib/validation/auth";

// Each segment of an institute address, checked as you type.
const SEGMENTS = [
  { label: "DEGREE", hint: "2L", pattern: /^[a-zA-Z]{2}/ },
  { label: "YEAR", hint: "2D", pattern: /^[a-zA-Z]{2}\d{2}/ },
  { label: "BRANCH", hint: "3L", pattern: /^[a-zA-Z]{2}\d{2}[a-zA-Z]{3}/ },
  { label: "ROLL", hint: "3D", pattern: /^[a-zA-Z]{2}\d{2}[a-zA-Z]{3}\d{3}/ },
  { label: "@iiitn.ac.in", hint: "", pattern: /^[a-zA-Z]{2}\d{2}[a-zA-Z]{3}\d{3}@iiitn\.ac\.in$/ },
];

export default function EmailVerifier() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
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
    <div className="verify-module">
      <form onSubmit={event => { event.preventDefault(); submit(); }}>
        <label htmlFor="landing-email" className="verify-label">Institute email</label>
        <div className="verify-row">
          <input id="landing-email" type="email" inputMode="email" autoComplete="email" spellCheck={false} value={email}
            placeholder="bt23cse041@iiitn.ac.in" aria-describedby="email-segments email-error"
            onChange={event => { setEmail(event.target.value); setError(null); }} />
          <button type="submit" className="cobalt-btn min-h-12 px-5">Verify &amp; Decouple <ArrowRight size={16} aria-hidden /></button>
        </div>
      </form>
      <ol id="email-segments" className="segment-row" aria-label="Address check">
        {SEGMENTS.map((segment, index) => <li key={segment.label} className="segment" data-state={passed[index] ? (index === SEGMENTS.length - 1 ? "done" : "ok") : "idle"}>
          [{segment.label}{segment.hint && `: ${segment.hint}`}]
        </li>)}
      </ol>
      <p id="email-error" role="status" className="verify-note">{error ?? "Used only to confirm you are a student. A one-time code is sent here."}</p>
      {shapeOk && <div className="sr-only" aria-live="polite">Address format looks right.</div>}
    </div>
  );
}
