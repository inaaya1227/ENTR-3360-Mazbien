import { formatEdmonton } from "./scheduleRules.js";

export const DEMO_EMAIL_MESSAGE =
  "Email can only be delivered to the demo account in this setup.";

export const EMAIL_LIMIT = 3;
export const EMAIL_WINDOW_MS = 10 * 60 * 1000;
const RESEND_TIMEOUT_MS = 5000;

const sends = new Map();

export function resetEmailLimit() {
  sends.clear();
}

export function takeEmailSlot(userId, now = Date.now()) {
  const id = String(userId || "");
  const stamps = (sends.get(id) || []).filter((time) => now - time < EMAIL_WINDOW_MS);
  if (stamps.length >= EMAIL_LIMIT) {
    sends.set(id, stamps);
    return false;
  }
  stamps.push(now);
  sends.set(id, stamps);
  return true;
}

export function bookingConfirmationText({ companyName, sessions }) {
  const lines = (sessions || []).map((session) => {
    const start = formatEdmonton(session.starts_at, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    const end = formatEdmonton(session.ends_at, { hour: "numeric", minute: "2-digit" });
    return `- ${session.module_name}: ${start} – ${end} (America/Edmonton)`;
  });
  return ["Your training sessions are booked.", "", `Organization: ${companyName?.trim() || "your organization"}`, "", ...lines].join(
    "\n",
  );
}

export function redactSecrets(value) {
  return String(value ?? "").replace(/re_[A-Za-z0-9]+/g, "[redacted]");
}

export function isRecipientRefusal(status, body) {
  const message = String(body?.message || body?.error || "");
  const name = String(body?.name || "");
  const text = `${name} ${message}`.toLowerCase();
  if (status === 403 && /email|recipient/.test(text)) return true;
  if (/testing emails|own email address|only send/.test(text)) return true;
  if (name === "validation_error" && (/\bto\b/.test(text) || /recipient/.test(text))) return true;
  return false;
}

export async function sendWithResend({ to, subject, text }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) return { ok: false, reason: "config" };

  let response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, text }),
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    console.error(timedOut ? "Resend timed out" : "Resend request failed", redactSecrets(error?.message));
    return { ok: false, reason: timedOut ? "timeout" : "network" };
  }

  const raw = await response.text();
  let body = {};
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    body = { message: raw };
  }
  if (!response.ok) {
    console.error("Resend refused the email", response.status, redactSecrets(raw));
    return { ok: false, reason: isRecipientRefusal(response.status, body) ? "recipient" : "resend" };
  }
  return { ok: true, id: body.id || "" };
}
