import type { Metadata } from "next";

export const metadata: Metadata = { title: "About", description: "A pseudonymous campus space for verified IIIT Nagpur students." };

const sections = [
  { label: "Campus only", title: "A shared campus", body: "Cipher is for IIIT Nagpur students. Joining requires an institute email and an email verification code, so conversations stay rooted in campus life." },
  { label: "Pseudonymous", title: "Your public pseudonym", body: "Your handle represents you in posts, replies, and communities. Your email is not shown on your public profile. Pseudonymity is not complete anonymity: your account remains linked to the email you use to join. Avoid sharing personal information in your handle, bio, or posts." },
  { label: "Community", title: "Conversations with room for everyone", body: "Share a thought, ask for help, or find a community around your interests. Bring curiosity, respect other people, and remember there’s a fellow student behind every handle." },
];

export default function AboutPage() {
  return (
    <div className="about-page">
      <header className="about-head">
        <p className="landing-kicker">Cipher / About</p>
        <h1 className="about-title">Your campus.<br /><span className="highlight" style={{ ["--hl" as string]: "var(--canvas)" }}>Your conversations.</span></h1>
        <p className="about-lead">The everyday observations. The questions you’ve been sitting on. The conversations that keep going after class. Cipher gives them a space of their own.</p>
      </header>
      <ol>
        {sections.map((section, index) => <li key={section.title} className="about-row">
          <span className="about-num">{String(index + 1).padStart(2, "0")}</span>
          <div>
            <p className="landing-kicker">{section.label}</p>
            <h2 className="about-row-title">{section.title}</h2>
            <p className="about-body">{section.body}</p>
          </div>
        </li>)}
        <li className="about-row">
          <span className="about-num">04</span>
          <div>
            <p className="landing-kicker">Contact</p>
            <h2 className="about-row-title">Get in touch</h2>
            <a href="mailto:support@cipher.campus" className="about-link">support@cipher.campus →</a>
          </div>
        </li>
      </ol>
      <p className="about-foot">© {new Date().getFullYear()} Cipher · Built for IIIT Nagpur</p>
    </div>
  );
}
