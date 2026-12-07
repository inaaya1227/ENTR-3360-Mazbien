import Link from "next/link";
import styles from "./privacy.module.css";

export const metadata = {
  title: "Privacy note — Mazbien",
  description: "What Mazbien collects, who can see it, and who processes it.",
};

export default function PrivacyPage() {
  return (
    <main className={styles.page}>
      <article className={styles.note}>
        <p className={styles.kicker}>
          <Link href="/">Mazbien</Link>
        </p>
        <h1>Privacy note</h1>

        <section>
          <h2>What we collect</h2>
          <p>
            We collect your email and password. Those are handled by Supabase Auth. We also collect organization
            details, assessment answers including the free-text pain points and desired outcomes, follow-up answers,
            consultant notes, booking details, and deposit status.
          </p>
        </section>

        <section>
          <h2>Who can see it</h2>
          <p>
            You can see your own information. Mazbien consultants can read assessments that were sent for review.
            Drafts are visible only to their owner.
          </p>
        </section>

        <section>
          <h2>Who processes it</h2>
          <ul>
            <li>Supabase stores the data and sends sign-in and password reset emails.</li>
            <li>OpenRouter, and the model providers behind it, process the AI text.</li>
            <li>
              Stripe, in test mode, takes the deposit. Card and contact details are entered on Stripe&apos;s page and
              never stored by Mazbien. The app sends only the company name, an assessment ID, and the amount.
            </li>
            <li>
              Google Calendar holds booked sessions. Event titles and descriptions contain only the company and module
              names, on one shared demo calendar.
            </li>
            <li>
              Resend sends a booking confirmation to your own address, with the company name and session times.
            </li>
            <li>Vercel hosts the app and keeps server logs.</li>
          </ul>
        </section>

        <section>
          <h2>AI</h2>
          <p>
            The summary sends the company name, industry, size, departments with AI experience levels, roles (name,
            department, priority), tier, score, price text, and add-on names. The training-plan proposal also sends
            pain points, desired outcomes, and follow-up answers. Neither sends email addresses, user IDs, tools, or
            consultant notes.
          </p>
        </section>

        <section>
          <h2>In your browser</h2>
          <p>
            The sign-in session and a working copy of your draft and saved assessments stay in this browser. They are
            cleared when you sign out. The app sets no cookies and uses no analytics or advertising.
          </p>
        </section>

        <section>
          <h2>Server logs</h2>
          <p>
            Error logs hold technical details. If an email send fails, the log may include your email address.
          </p>
        </section>

        <section className={styles.demo}>
          <h2>Demo notice</h2>
          <p>
            This is a class project. Use fictional information only, and don&apos;t enter real personal or confidential
            information, especially in free-text fields.
          </p>
        </section>

        <section>
          <h2>Retention and deletion</h2>
          <p>
            Data is kept while the demo runs and deleted on request at{" "}
            <a href="mailto:zubaria.inaaya@gmail.com">zubaria.inaaya@gmail.com</a>.
          </p>
        </section>
      </article>
    </main>
  );
}
