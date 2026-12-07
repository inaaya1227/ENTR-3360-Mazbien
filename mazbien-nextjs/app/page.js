import { Suspense } from "react";
import Link from "next/link";
import { createLucideIcon } from "lucide-react";
import AuthScreen from "@/components/AuthScreen";
import { HeroIllustration, StepGlyph } from "@/components/Illustrations";
import { SOCIAL_LINKS } from "@/lib/socials";
import styles from "./page.module.css";

const Instagram = createLucideIcon("instagram", [
  ["rect", { width: "20", height: "20", x: "2", y: "2", rx: "5", ry: "5", key: "ig-frame" }],
  ["path", { d: "M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z", key: "ig-lens" }],
  ["line", { x1: "17.5", x2: "17.51", y1: "6.5", y2: "6.5", key: "ig-dot" }],
]);

const Linkedin = createLucideIcon("linkedin", [
  ["path", { d: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z", key: "li-body" }],
  ["rect", { width: "4", height: "12", x: "2", y: "9", key: "li-bar" }],
  ["circle", { cx: "4", cy: "4", r: "2", key: "li-dot" }],
]);

const SOCIAL_ICONS = {
  Instagram,
  LinkedIn: Linkedin,
};

const STEPS = [
  {
    title: "Tell us about your organization",
    body: "Tell us about your organization.",
  },
  {
    title: "Follow-up questions",
    body: "Answer a few follow-up questions (optional).",
  },
  {
    title: "Your draft",
    body: "Get your draft recommendation and training delivery plan.",
  },
  {
    title: "Send it for review",
    body: "Send it for review. Your Mazbien consultant checks it.",
  },
  {
    title: "Book training",
    body: "Pay a deposit to book training (test mode).",
  },
];

export default function HomePage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.copy}>
          <img src="/logo.png" alt="Mazbien" width={72} height={65} className={styles.logo} />
          <div className={styles.headlineRow}>
            <h1>Know where your team stands with AI.</h1>
            <div className={styles.heroArt}>
              <HeroIllustration />
            </div>
          </div>
          <p className={styles.slogan}>From AI curiosity to a clear training plan for your team.</p>
          <p className={styles.description}>
            Tell us about your organization. You get a draft recommendation and a training delivery plan. After you send
            it for review, your Mazbien consultant checks it and you can pay a deposit to book training (test mode).
          </p>
          <ul className={styles.chips}>
            <li>Department-by-department readiness</li>
            <li>Tailored training pathways</li>
            <li>Transparent pricing</li>
          </ul>
        </div>
        <div className={styles.auth}>
          <Suspense fallback={<p className={styles.loading}>Loading sign in…</p>}>
            <AuthScreen mode="login" embedded />
          </Suspense>
        </div>
      </section>

      <section className={styles.how} aria-labelledby="how-heading">
        <h2 id="how-heading">How it works</h2>
        <ol className={styles.steps}>
          {STEPS.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <div className={styles.stepMark}>
                <span className={styles.num}>{index + 1}</span>
                <StepGlyph index={index} />
              </div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className={styles.footer}>
        <div className={styles.socials}>
          {SOCIAL_LINKS.map((link) => {
            const Icon = SOCIAL_ICONS[link.name];
            if (!Icon) return null;
            return (
              <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label}>
                <Icon size={18} aria-hidden="true" />
              </a>
            );
          })}
        </div>
        <div className={styles.footerLine}>
          <p>Mazbien · IntelliHub Inc.</p>
          <p>AI training needs assessment</p>
          <Link href="/privacy" className={styles.privacyLink}>
            Privacy
          </Link>
        </div>
      </footer>
    </div>
  );
}
