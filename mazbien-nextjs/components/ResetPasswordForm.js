"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  RESET_LINK_INVALID,
  clearPasswordRecovery,
  isExpiredRecoveryError,
  isPasswordRecovery,
  markPasswordRecovery,
  passwordChangeError,
  recoveryLinkError,
  urlLooksLikeRecovery,
} from "@/lib/passwordRecovery";
import { clearLocalAssessmentData } from "@/lib/draftStore";
import { getSupabaseClient } from "@/lib/supabaseClient";
import ui from "./ui.module.css";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [phase, setPhase] = useState("waiting");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setPhase("invalid");
      return undefined;
    }

    const href = window.location.href;
    if (recoveryLinkError(href)) {
      clearPasswordRecovery();
      setPhase("invalid");
      return undefined;
    }

    const looksLikeRecovery = urlLooksLikeRecovery(href);
    if (looksLikeRecovery) markPasswordRecovery();

    let settled = false;
    function ready() {
      settled = true;
      setPhase("ready");
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) return;
      if (event === "PASSWORD_RECOVERY" || looksLikeRecovery || isPasswordRecovery()) {
        markPasswordRecovery();
        ready();
      }
    });

    supabase.auth.getSession().then(({ data: sessionData }) => {
      if (settled) return;
      if (sessionData.session) {
        ready();
        return;
      }
      if (!looksLikeRecovery) {
        clearPasswordRecovery();
        setPhase("invalid");
      }
    });

    const timer = setTimeout(() => {
      if (settled) return;
      supabase.auth.getSession().then(({ data: sessionData }) => {
        if (settled) return;
        if (sessionData.session) {
          ready();
          return;
        }
        clearPasswordRecovery();
        setPhase("invalid");
      });
    }, 5000);

    return () => {
      settled = true;
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const problem = passwordChangeError(password, confirm);
    if (problem) {
      setError(problem);
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setPhase("invalid");
      return;
    }
    setSubmitting(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setSubmitting(false);
      if (isExpiredRecoveryError(updateError)) {
        clearPasswordRecovery();
        setPhase("invalid");
        return;
      }
      setError(updateError.message);
      return;
    }
    clearPasswordRecovery();
    clearLocalAssessmentData();
    await supabase.auth.signOut();
    router.replace("/login?reset=1");
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "1.5rem" }}>
      <div style={{ width: "min(440px, 100%)" }}>
        <img src="/logo.png" alt="Mazbien" className={ui.authLogo} />
        <div className={ui.card}>
          <div className={ui.header}>
            <h3>Choose a new password</h3>
          </div>
          {phase === "waiting" ? (
            <div className={ui.body}>
              <p className={ui.hint}>Checking your reset link…</p>
            </div>
          ) : null}
          {phase === "invalid" ? (
            <div className={ui.body}>
              <p className={ui.error}>{RESET_LINK_INVALID}</p>
              <p style={{ marginTop: "1rem" }}>
                <Link href="/forgot-password" style={{ textDecoration: "underline" }}>
                  Request a new reset link
                </Link>
              </p>
            </div>
          ) : null}
          {phase === "ready" ? (
            <form onSubmit={onSubmit}>
              <div className={ui.body}>
                <p className={ui.hint} style={{ marginBottom: "1rem" }}>
                  Choose a new password for your account.
                </p>
                {error ? <p className={ui.error}>{error}</p> : null}
                <label className={ui.field}>
                  <span className={ui.label} htmlFor="password">
                    New password
                  </span>
                  <input
                    id="password"
                    className={ui.input}
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <span className={ui.hint}>At least 6 characters.</span>
                </label>
                <label className={ui.field}>
                  <span className={ui.label} htmlFor="confirm">
                    Confirm password
                  </span>
                  <input
                    id="confirm"
                    className={ui.input}
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                  />
                </label>
              </div>
              <div className={ui.footer}>
                <Link href="/forgot-password" style={{ textDecoration: "underline" }}>
                  Request a new reset link
                </Link>
                <button type="submit" className={ui.btn} disabled={submitting}>
                  {submitting ? "Please wait..." : "Update password"}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}
