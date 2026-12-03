"use client";

import { useState } from "react";
import Link from "next/link";
import { RESET_LINK_SENT, RESET_RATE_LIMIT, isResetRateLimit } from "@/lib/passwordRecovery";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";
import ui from "./ui.module.css";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter your email.");
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }
    setSubmitting(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmed, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (resetError && isResetRateLimit(resetError)) {
      setError(RESET_RATE_LIMIT);
      return;
    }
    setNotice(RESET_LINK_SENT);
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "1.5rem" }}>
      <div style={{ width: "min(440px, 100%)" }}>
        <img src="/logo.png" alt="Mazbien" className={ui.authLogo} />
        <div className={ui.card}>
          <div className={ui.header}>
            <h3>Forgot password?</h3>
          </div>
          <form onSubmit={onSubmit}>
            <div className={ui.body}>
              <p className={ui.hint} style={{ marginBottom: "1rem" }}>
                Enter your email and we will send a link to choose a new password.
              </p>
              {!isSupabaseConfigured() ? (
                <div className={ui.callout}>Supabase env vars are missing, so a reset link cannot be sent yet.</div>
              ) : null}
              {notice ? <div className={ui.callout}>{notice}</div> : null}
              {error ? <p className={ui.error}>{error}</p> : null}
              <label className={ui.field}>
                <span className={ui.label} htmlFor="email">
                  Email
                </span>
                <input
                  id="email"
                  className={ui.input}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
            </div>
            <div className={ui.footer}>
              <Link href="/login" style={{ textDecoration: "underline" }}>
                Back to sign in
              </Link>
              <button type="submit" className={ui.btn} disabled={submitting}>
                {submitting ? "Please wait..." : "Send reset link"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
