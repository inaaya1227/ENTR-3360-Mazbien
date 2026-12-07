"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ClipboardCheck, ClipboardList, History, LayoutDashboard, MessageSquareText } from "lucide-react";
import { DraftProvider } from "@/lib/draftContext";
import { clearLocalAssessmentData } from "@/lib/draftStore";
import { clearPasswordRecovery, isPasswordRecovery } from "@/lib/passwordRecovery";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { useProfileRole } from "@/lib/useProfileRole";
import { useSession } from "@/lib/useSession";
import styles from "./AppShell.module.css";

const LINKS = [
  { href: "/intake", label: "Your organization", icon: ClipboardList },
  { href: "/followup", label: "Follow-up (optional)", icon: MessageSquareText },
  { href: "/dashboard", label: "Your recommendation", icon: LayoutDashboard },
  { href: "/history", label: "Your assessments", icon: History },
];

function AppShellInner({ children, eyebrow, title, lede }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession();
  const role = useProfileRole(session?.user?.id);
  const links = role === "consultant" ? [...LINKS, { href: "/review", label: "Review queue", icon: ClipboardCheck }] : LINKS;

  useEffect(() => {
    if (isPasswordRecovery()) {
      router.replace("/reset-password");
      return;
    }
    if (session === null) router.replace("/login");
  }, [session, router]);

  async function signOut() {
    clearPasswordRecovery();
    clearLocalAssessmentData();
    const supabase = getSupabaseClient();
    if (supabase) await supabase.auth.signOut();
    router.replace("/login");
  }

  if (isPasswordRecovery() || !session) {
    return <div className={styles.shell}>Checking session…</div>;
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <img src="/logo.png" alt="" width={44} height={40} className={styles.logo} />
          <div>
            <h1>Mazbien</h1>
            <p>AI Training Needs Assessment</p>
          </div>
        </div>
        <nav className={styles.nav}>
          {links.map((link) => {
            const Icon = link.icon;
            const active = link.href === "/review" ? pathname === "/review" || pathname.startsWith("/review/") : pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? `${styles.link} ${styles.active}` : styles.link}
              >
                <Icon size={16} />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className={styles.consultant}>
          <strong>{session.user.email}</strong>
          Signed in
          <Link href="/privacy" className={styles.privacyLink}>
            Privacy
          </Link>
          <button type="button" className={styles.signOut} onClick={signOut}>
            Sign Out
          </button>
        </div>
      </aside>
      <div className={styles.main}>
        {eyebrow ? <div className={styles.eyebrow}>{eyebrow}</div> : null}
        {title ? (
          <h2 className="serif" style={{ fontSize: "2rem", marginBottom: "0.35rem" }}>
            {title}
          </h2>
        ) : null}
        {lede ? (
          <p style={{ color: "var(--muted)", maxWidth: "46rem", marginBottom: "1.25rem" }}>{lede}</p>
        ) : null}
        <DraftProvider userId={session.user.id} key={session.user.id}>
          {children}
        </DraftProvider>
      </div>
    </div>
  );
}

export default function AppShell(props) {
  return (
    <Suspense fallback={<div className={styles.shell}>Loading workspace…</div>}>
      <AppShellInner {...props} />
    </Suspense>
  );
}
