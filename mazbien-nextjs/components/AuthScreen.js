"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SignInRibbon } from "@/components/Illustrations";
import { clearPasswordRecovery, isPasswordRecovery } from "@/lib/passwordRecovery";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";
import { useSession } from "@/lib/useSession";
import ui from "./ui.module.css";

export default function AuthScreen({ mode, embedded = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const session = useSession();
  const [accountMode, setAccountMode] = useState(mode === "signup" ? "signup" : "login");
  const isSignup = embedded ? accountMode === "signup" : mode === "signup";
  const checkEmail = !isSignup && searchParams.get("checkEmail") === "1";
  const passwordUpdated = !isSignup && searchParams.get("reset") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isPasswordRecovery()) {
      router.replace("/reset-password");
      return;
    }
    if (session) router.replace("/intake");
  }, [session, router]);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Enter an email and a password.");
      return;
    }
    if (password.length < 6) {
      setError("Use at least 6 characters for the password.");
      return;
    }
    if (isSignup && !agreed) {
      setError("Tick “I have read the privacy note and agree” before you create an account.");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }

    setSubmitting(true);
    if (isSignup) {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            consented_at: new Date().toISOString(),
          },
        },
      });
      setSubmitting(false);
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (!data.session) {
        router.replace("/login?checkEmail=1");
        return;
      }
      router.replace("/intake");
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    setSubmitting(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    clearPasswordRecovery();
    router.replace("/intake");
  }

  async function continueWithProvider(provider) {
    setError("");
    const supabase = getSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }
    setSubmitting(true);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (oauthError) {
      setSubmitting(false);
      setError(oauthError.message);
    }
  }

  function chooseMode(nextMode) {
    setAccountMode(nextMode);
    setError("");
    setAgreed(false);
  }

  const card = (
    <div className={embedded ? `${ui.card} ${ui.landingCard}` : ui.card}>
        {isSignup ? null : (
          <div className={ui.signInRibbon} aria-hidden="true">
            <SignInRibbon />
          </div>
        )}
        {embedded ? (
          <div className={ui.modeToggle} role="group" aria-label="Account action">
            <button
              type="button"
              className={isSignup ? ui.modeBtn : `${ui.modeBtn} ${ui.modeOn}`}
              aria-pressed={!isSignup}
              onClick={() => chooseMode("login")}
            >
              Sign in
            </button>
            <button
              type="button"
              className={isSignup ? `${ui.modeBtn} ${ui.modeOn}` : ui.modeBtn}
              aria-pressed={isSignup}
              onClick={() => chooseMode("signup")}
            >
              Create account
            </button>
          </div>
        ) : (
          <div className={ui.header}>
            <h3>{isSignup ? "Create your account" : "Sign in"}</h3>
          </div>
        )}
        <form onSubmit={onSubmit}>
          <div className={ui.body}>
            <p className={ui.hint} style={{ marginBottom: "1rem" }}>
              {isSignup
                ? "Email and password are stored with Supabase Auth. Assessments you send for review stay on this account."
                : "Sign in to continue telling us about your organization."}
            </p>
            {!isSupabaseConfigured() ? (
              <div className={ui.callout}>
                Supabase env vars are missing, so sign-in cannot reach a project yet.
              </div>
            ) : null}
            {checkEmail ? (
              <div className={ui.callout}>Check your email to confirm your account, then sign in.</div>
            ) : null}
            {passwordUpdated ? <div className={ui.callout}>Password updated. Please sign in.</div> : null}
            {error ? <p className={ui.error}>{error}</p> : null}
            <div className={ui.oauthRow}>
              <button
                type="button"
                className={ui.googleBtn}
                onClick={() => continueWithProvider("google")}
                disabled={submitting || session === undefined}
              >
                <GoogleMark />
                Continue with Google
              </button>
              <button
                type="button"
                className={ui.googleBtn}
                onClick={() => continueWithProvider("github")}
                disabled={submitting || session === undefined}
              >
                <GitHubMark />
                Continue with GitHub
              </button>
            </div>
            <p className={ui.oauthNote}>
              By continuing you agree to the <Link href="/privacy">privacy note</Link>.
            </p>
            <p className={ui.authDivider}>or</p>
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
            <label className={ui.field}>
              <span className={ui.label} htmlFor="password">
                Password
              </span>
              <input
                id="password"
                className={ui.input}
                type="password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <span className={ui.hint}>At least 6 characters.</span>
            </label>
            {isSignup ? (
              <div className={ui.consent}>
                <input
                  id="privacy-agree"
                  type="checkbox"
                  checked={agreed}
                  aria-labelledby="privacy-agree-label"
                  onChange={(event) => setAgreed(event.target.checked)}
                />
                <span
                  id="privacy-agree-label"
                  onClick={(event) => {
                    if (event.target.closest("a")) return;
                    setAgreed((value) => !value);
                  }}
                >
                  I have read the <Link href="/privacy">privacy note</Link> and agree.
                </span>
              </div>
            ) : (
              <Link href="/forgot-password" style={{ fontSize: "0.85rem", textDecoration: "underline" }}>
                Forgot password?
              </Link>
            )}
          </div>
          <div className={embedded ? `${ui.footer} ${ui.landingFooter}` : ui.footer}>
            {embedded ? null : isSignup ? (
              <Link href="/login" style={{ textDecoration: "underline" }}>
                Already have an account? Sign in
              </Link>
            ) : (
              <Link href="/signup" style={{ textDecoration: "underline" }}>
                Don&apos;t have an account? Sign up
              </Link>
            )}
            <button type="submit" className={ui.btn} disabled={submitting || session === undefined}>
              {submitting ? "Please wait..." : isSignup ? "Create account" : "Sign in"}
            </button>
          </div>
        </form>
    </div>
  );

  if (embedded) return card;

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "1.5rem" }}>
      <div style={{ width: "min(440px, 100%)" }}>
        <img src="/logo.png" alt="Mazbien" className={ui.authLogo} />
        {card}
      </div>
    </div>
  );
}

function GitHubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}
