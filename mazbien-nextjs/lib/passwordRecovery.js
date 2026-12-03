export const RECOVERY_STORAGE_KEY = "mazbien-password-recovery";

export const RESET_LINK_SENT = "If an account exists for that email, we've sent a reset link.";

export const RESET_RATE_LIMIT = "Too many requests, try again later";

export const RESET_LINK_INVALID = "This reset link is expired or invalid.";

export function urlLooksLikeRecovery(href) {
  try {
    const url = new URL(href, "http://localhost");
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    if (url.searchParams.get("type") === "recovery" || hash.get("type") === "recovery") return true;
    const onReset = url.pathname === "/reset-password";
    return onReset && (url.searchParams.has("code") || hash.has("access_token"));
  } catch {
    return false;
  }
}

export function recoveryLinkError(href) {
  try {
    const url = new URL(href, "http://localhost");
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    return Boolean(
      url.searchParams.get("error") ||
        url.searchParams.get("error_code") ||
        hash.get("error") ||
        hash.get("error_code"),
    );
  } catch {
    return false;
  }
}

export function markPasswordRecovery() {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(RECOVERY_STORAGE_KEY, "1");
}

export function clearPasswordRecovery() {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
}

export function isPasswordRecovery() {
  if (typeof sessionStorage === "undefined") return false;
  return sessionStorage.getItem(RECOVERY_STORAGE_KEY) === "1";
}

export function isResetRateLimit(error) {
  if (!error) return false;
  const status = Number(error.status);
  const code = String(error.code || "").toLowerCase();
  const message = String(error.message || "").toLowerCase();
  return status === 429 || code.includes("rate_limit") || message.includes("rate limit") || message.includes("too many");
}

export function passwordChangeError(password, confirm) {
  if (password.length < 6) return "Use at least 6 characters for the password.";
  if (password !== confirm) return "Those passwords do not match.";
  return "";
}

export function isExpiredRecoveryError(error) {
  const message = String(error?.message || "").toLowerCase();
  return (
    message.includes("expired") ||
    message.includes("invalid") ||
    message.includes("session") ||
    message.includes("jwt")
  );
}
