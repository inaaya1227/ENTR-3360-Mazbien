import assert from "node:assert/strict";
import test from "node:test";
import {
  RESET_RATE_LIMIT,
  isExpiredRecoveryError,
  isResetRateLimit,
  passwordChangeError,
  recoveryLinkError,
  urlLooksLikeRecovery,
} from "./passwordRecovery.js";

test("a recovery redirect is recognized without treating every login code as recovery", () => {
  assert.equal(urlLooksLikeRecovery("https://app.example/reset-password?code=abc"), true);
  assert.equal(urlLooksLikeRecovery("https://app.example/reset-password#access_token=t&type=recovery"), true);
  assert.equal(urlLooksLikeRecovery("https://app.example/?code=oauth"), false);
});

test("an expired reset link is recognized from the error in the URL", () => {
  assert.equal(recoveryLinkError("https://app.example/reset-password#error=access_denied&error_code=otp_expired"), true);
  assert.equal(recoveryLinkError("https://app.example/reset-password?code=abc"), false);
});

test("rate-limit errors are separate from a missing account", () => {
  assert.equal(isResetRateLimit({ status: 429, message: "Email rate limit exceeded" }), true);
  assert.equal(isResetRateLimit({ code: "over_email_send_rate_limit", message: "Email rate limit exceeded" }), true);
  assert.equal(isResetRateLimit({ message: "User not found" }), false);
  assert.match(RESET_RATE_LIMIT, /Too many requests/);
});

test("a new password must be at least 6 characters and match", () => {
  assert.equal(passwordChangeError("short", "short"), "Use at least 6 characters for the password.");
  assert.equal(passwordChangeError("longer", "other1"), "Those passwords do not match.");
  assert.equal(passwordChangeError("longer", "longer"), "");
});

test("an expired or missing recovery session is treated as an invalid link", () => {
  assert.equal(isExpiredRecoveryError({ message: "Email link is invalid or has expired" }), true);
  assert.equal(isExpiredRecoveryError({ message: "Auth session missing!" }), true);
  assert.equal(isExpiredRecoveryError({ message: "Password should be at least 6 characters" }), false);
});
