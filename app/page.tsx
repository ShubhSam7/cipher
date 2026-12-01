import Link from "next/link";
import { ArrowBigUp, ArrowRight, Bookmark, Check, MessageSquare } from "lucide-react";
import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import VerifyButton from "@/components/landing/VerifyButton";
import { Identicon } from "@/components/ui/Identicon";

async function studentCount() {
  try { return await prisma.user.count(); } catch { return null; }
}

const QUOTES = [
  { text: "Finally asked about the placement cell without my whole batch knowing it was me.", by: "u/clever_eagle_6969", batch: "CSE batch ’27", bg: "var(--lavender)", rotate: "-1deg" },
  { text: "Mess polls are the only elections on campus I actually vote in.", by: "u/quiet_orbit_1204", batch: "ECE batch ’26", bg: "var(--yellow)", rotate: "1deg" },
  { text: "Seniors answered my internship question honestly. No clout, just answers.", by: "u/paper_plane_8812", batch: "CSD batch ’28", bg: "var(--sky)", rotate: "-0.75deg" },
];

const FEATURES = [
  { title: "Pseudonymous by design", body: "Your @iiitn.ac.in address is checked once with a one-time code. Everything you post carries only the handle you choose.", bg: "var(--canvas)", rotate: "1deg" },
  { title: "Live campus pulse & polls", body: "Instant, anonymous sentiment on mess food, fests and exams. One vote per verified student.", bg: "var(--sky)", rotate: "-1deg" },
  { title: "Threaded Q&A without clout", body: "Ask seniors about placements, internships and professors, and get honest, threaded answers.", bg: "var(--paper)", rotate: "1deg" },
];

/** A scalloped sticker: 18 points alternating between two radii. */
function Starburst() {
  const points = Array.from({ length: 36 }, (_, index) => {
    const angle = (Math.PI * index) / 18;
    const radius = index % 2 ? 50 : 60;
    return `${(64 + radius * Math.cos(angle)).toFixed(1)},${(64 + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg className="deck-sticker" viewBox="0 0 128 128" role="img" aria-label="100% verified IIITN">
      <polygon points={points} fill="var(--hot)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
      <text x="64" y="58" textAnchor="middle" fill="var(--yellow)" fontSize="22">100%</text>
      <text x="64" y="76" textAnchor="middle" fill="var(--yellow)" fontSize="10.5" letterSpacing="1">VERIFIED</text>
      <text x="64" y="90" textAnchor="middle" fill="var(--yellow)" fontSize="10.5" letterSpacing="1">IIITN</text>
    </svg>
  );
}

/** Two sample cards drawn with the app's own card styles. Static, and labelled as samples. */
function HeroDeck() {
  return (
    <div className="hero-deck" role="img" aria-label="Two sample Cipher cards: a post and a poll">
      <div className="deck-card deck-card--back" aria-hidden>
        <div className="card-meta">
          <Identicon seed="clever_eagle_6969" size={24} />
          <span className="handle">clever_eagle_6969</span>
          <span className="channel-tag">#hostel</span>
          <span>2h</span>
          <span className="hot-badge">HOT</span>
          <span className="nb-pill ml-auto px-2 py-0 text-[10px]">Sample</span>
        </div>
        <p className="card-body">Mess paneer was actually good today. Who changed the cook? <span className="hashtag">#IIITN</span> <span className="hashtag">#mess</span></p>
        <div className="card-actions">
          <span className="card-action bg-[var(--lime)] shadow-[2px_2px_0_#111]"><ArrowBigUp className="fill-current" /><span>42</span></span>
          <span className="card-action"><MessageSquare /><span>17</span></span>
          <span className="card-action bookmark"><Bookmark /></span>
        </div>
      </div>
      <div className="deck-card deck-card--front" data-tone="lavender" aria-hidden>
        <div className="card-head">
          <div className="card-meta">
            <Identicon seed="quiet_orbit_1204" size={24} />
            <span className="handle">quiet_orbit_1204</span>
            <span className="channel-tag">#academics</span>
          </div>
          <span className="type-badge">Poll</span>
        </div>
        <p className="card-title">Best spot to study before end-sems?</p>
        <div className="poll-choices">
          <div className="poll-choice" data-leading="true"><span className="flex items-center gap-2.5"><span className="poll-check"><Check size={12} strokeWidth={3} /></span>Central library</span><span className="poll-percent">58%</span></div>
          <div className="poll-choice"><span className="poll-choice__fill" style={{ width: "27%" }} /><span>Hostel room</span><span className="poll-percent">27%</span></div>
        </div>
        <p className="poll-foot"><span>Sample results</span><span>Anonymous voting</span></p>
      </div>
      <Starburst />
    </div>
  );
}

/** Signed-in students go straight to the feed; everyone else verifies their campus email first. */
function Enter({ signedIn, children, className }: { signedIn: boolean; children: React.ReactNode; className: string }) {
  return signedIn
    ? <Link href="/feed" className={className}>{children}</Link>
    : <VerifyButton className={className}>{children}</VerifyButton>;
}

export default async function Home() {
  const [count, session] = await Promise.all([studentCount(), getServerSession()]);
  const signedIn = session.success;

  return (
    <div className="landing">
      <a href="#main" className="btn-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]">Skip to content</a>

      <header className="landing-nav">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Cipher home">
          <Identicon seed="cipher" size={30} className="border-2" />
          <span className="min-w-0">
            <span className="wordmark block">Cipher</span>
            <span className="landing-tagline block">The unfiltered IIIT Nagpur feed.</span>
          </span>
        </Link>
        <Enter signedIn={signedIn} className="btn-pill btn-pill--lime btn-pill--sm">{signedIn ? "Open feed" : "Enter feed"} <ArrowRight size={14} aria-hidden /></Enter>
      </header>

      <main id="main">
        <section className="landing-section max-w-4xl pb-12 pt-16 text-center" aria-labelledby="hero-heading">
          <h1 id="hero-heading" className="hero-title">The antidote to <span className="highlight">campus silence.</span></h1>
          <p className="hero-sub">Verified IIIT Nagpur students only. Zero real names, zero admin filters. Just real campus polls, confessions and unfiltered Q&amp;A.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Enter signedIn={signedIn} className="btn-pill btn-pill--lime">{signedIn ? "Open your feed" : "Join with @iiitn.ac.in"} <ArrowRight size={16} aria-hidden /></Enter>
            <Link href="/feed" className="btn-pill">Browse live feed</Link>
          </div>
          <HeroDeck />
        </section>

        <section className="landing-section max-w-3xl pb-16" aria-label="Cipher in numbers">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="metric-card">
              <p className="metric-value">{count === null ? "Live" : count.toLocaleString("en-IN")}</p>
              <p className="metric-label">Verified students</p>
            </div>
            <div className="metric-card bg-[var(--lime)]">
              <p className="metric-value">100%</p>
              <p className="metric-label">Pseudonymous aliases</p>
            </div>
            <div className="metric-card">
              <p className="metric-value">@iiitn</p>
              <p className="metric-label">Campus domain gated</p>
            </div>
          </div>
        </section>

        <section className="landing-section my-16 max-w-3xl" aria-labelledby="voices-heading">
          <h2 className="eyebrow text-center" id="voices-heading">Campus voices · illustrative</h2>
          <div className="mt-14 flex flex-col gap-16">
            {QUOTES.map(quote => <figure key={quote.by} className="quote-card" style={{ background: quote.bg, rotate: quote.rotate }}>
              <span className="quote-avatar"><Identicon seed={quote.by} size={52} className="border-0" /></span>
              <blockquote className="quote-text">“{quote.text}”</blockquote>
              <figcaption className="quote-by">{quote.by} · {quote.batch}</figcaption>
            </figure>)}
          </div>
        </section>

        <section className="landing-section grid max-w-5xl grid-cols-1 gap-10 py-16 lg:grid-cols-12" aria-labelledby="how-heading">
          <div className="lg:col-span-5">
            <span className="nb-pill bg-[var(--yellow)]">How Cipher works</span>
            <h2 id="how-heading" className="serif mt-5 text-5xl leading-[1.02]">Campus-verified conversations hiding in <span className="highlight highlight--pink">plain sight.</span></h2>
            <p className="mt-5 font-mono text-sm leading-relaxed text-[var(--ink-muted)]">Sign up with your @iiitn.ac.in address and confirm it with a one-time code. Then pick a pseudonymous handle. Your email stays with the account and never shows up on a post, profile or reply.</p>
            <Enter signedIn={signedIn} className="btn-pill btn-pill--lime mt-7">{signedIn ? "Go to your feed" : "Generate your alias"} <ArrowRight size={16} aria-hidden /></Enter>
          </div>
          <div className="flex flex-col gap-6 lg:col-span-7">
            {FEATURES.map(feature => <article key={feature.title} className="feature-card" style={{ background: feature.bg, rotate: feature.rotate }}>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>)}
          </div>
        </section>

        <section className="landing-section max-w-5xl pb-20 pt-8" aria-labelledby="gate-heading">
          <div className="spotlight">
            <div className="spotlight-bar">
              <span className="rounded-full bg-[var(--ink)] px-3 py-0.5 text-[var(--yellow)]">CAMPUS EXCLUSIVE</span>
              <span>● Verification gate active</span>
            </div>
            <div className="px-6 py-14 text-center">
              <p className="eyebrow text-[var(--yellow)]">No outsiders. No doxxing.</p>
              <h2 id="gate-heading" className="serif mt-4 text-5xl leading-none sm:text-7xl">Only @iiitn.ac.in <span className="text-[var(--yellow)]">gets inside.</span></h2>
              <div className="mt-10 flex justify-center">
                <p className="spotlight-callout"><span>bt23csa041@iiitn.ac.in</span><span className="rounded-md bg-[var(--yellow)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink)]">INSTANT OTP GATE</span></p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} Cipher · Built for IIIT Nagpur</span>
        <span className="flex gap-5"><Link href="/signin">Sign in</Link><Link href="/about">About</Link></span>
      </footer>
    </div>
  );
}
