import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import EmailVerifier from "@/components/landing/EmailVerifier";
import { ChannelPreview, PollStrip } from "@/components/landing/LandingPreviews";
import { Identicon } from "@/components/ui/Identicon";
import { ThemeSwitch } from "@/components/theme/ThemeSwitch";

// What actually happens to a student's address, step by step.
const FLOW = [
  { label: "bt23cse041@iiitn.ac.in", note: "verified with a one-time code" },
  { label: "never shown", note: "not on posts, profiles or replies" },
  { label: "cobalt_owl_42", note: "the pseudonym everyone sees" },
];

export default function Home() {
  return (
    <div className="landing-cobalt">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-[var(--surface)] focus:p-4">Skip to content</a>
      <header className="landing-strip">
        <div className="flex items-baseline gap-3">
          <Link href="/" className="wordmark" aria-label="Cipher home">CIPHER</Link>
          <span className="font-mono text-[11px] tracking-wider text-[var(--muted-ink)]">IIITN_NETWORK</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeSwitch compact />
          <Link href="/signin" className="ghost-btn hidden sm:inline-flex">Sign in</Link>
          <Link href="/feed" className="cobalt-btn">Enter Feed <ArrowRight size={15} aria-hidden /></Link>
        </div>
      </header>

      <main id="main">
        <section className="landing-hero-cobalt" aria-labelledby="hero-heading">
          <div className="hero-left">
            <p className="landing-kicker">Anonymous · Verified · IIIT Nagpur</p>
            <h1 id="hero-heading" className="hero-title">Campus voice.<br /><span className="text-[var(--cobalt)]">Zero trace</span> on your name.</h1>
            <p className="hero-copy">Talk openly with verified IIIT Nagpur students. Your institute email proves you belong; everyone else only ever sees your pseudonym.</p>
            <EmailVerifier />
          </div>
          <div className="hero-right">
            <div className="identity-preview">
              <p className="landing-kicker flex items-center justify-between"><span>Zero-link identity</span><span className="text-[var(--muted-ink)]">how it works</span></p>
              <ol className="mt-4 space-y-0">
                {FLOW.map((step, index) => <li key={step.label} className="flow-step">
                  <span className="hot-rank">{String(index + 1).padStart(2, "0")}</span>
                  <span className="min-w-0"><span className={index === 1 ? "font-mono text-sm line-through decoration-[var(--cobalt)]" : "font-mono text-sm"}>{step.label}</span><span className="block text-xs text-[var(--muted-ink)]">{step.note}</span></span>
                </li>)}
              </ol>
              <div className="mt-5 flex items-center gap-4 border-t border-[var(--hairline)] pt-5">
                <Identicon seed="cobalt_owl_42" size={64} />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted-ink)]">You appear as</p>
                  <p className="font-display text-2xl font-bold tracking-tight">cobalt_owl_42</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--muted-ink)]"><Check size={13} className="text-[var(--cobalt)]" aria-hidden />Pick your own handle when you sign up</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Channels" className="border-b border-[var(--hairline)]"><ChannelPreview /></section>
        <section aria-label="Campus poll" className="border-b border-[var(--hairline)]"><PollStrip /></section>
      </main>

      <footer className="landing-strip border-b-0">
        <span className="font-mono text-[11px] text-[var(--muted-ink)]">© {new Date().getFullYear()} CIPHER · BUILT FOR IIIT NAGPUR</span>
        <Link href="/about" className="font-mono text-[11px] text-[var(--muted-ink)] hover:text-[var(--cobalt)]">ABOUT →</Link>
      </footer>
    </div>
  );
}
