import assert from "node:assert/strict";
import test from "node:test";
import {
  DEMO_EMAIL_MESSAGE,
  EMAIL_LIMIT,
  bookingConfirmationText,
  isRecipientRefusal,
  redactSecrets,
  resetEmailLimit,
  takeEmailSlot,
} from "./bookingEmail.js";

test("a booking confirmation lists each scheduled session", () => {
  const text = bookingConfirmationText({
    companyName: "Apex",
    sessions: [
      {
        module_name: "Prompt foundations",
        starts_at: "2026-06-15T15:00:00.000Z",
        ends_at: "2026-06-15T16:00:00.000Z",
      },
    ],
  });
  assert.match(text, /Organization: Apex/);
  assert.match(text, /Prompt foundations/);
  assert.match(text, /America\/Edmonton/);
  assert.equal(text.includes("someone-else@example.com"), false);
});

test("one user can send only a few booking emails in the window", () => {
  resetEmailLimit();
  const now = Date.parse("2026-06-15T15:00:00.000Z");
  for (let i = 0; i < EMAIL_LIMIT; i += 1) assert.equal(takeEmailSlot("user-a", now + i), true);
  assert.equal(takeEmailSlot("user-a", now + EMAIL_LIMIT), false);
  assert.equal(takeEmailSlot("user-b", now), true);
});

test("a Resend testing-recipient refusal is the demo-account message", () => {
  const body = {
    name: "validation_error",
    message:
      "You can only send testing emails to your own email address (demo@example.com). To send emails to other recipients, please verify a domain.",
  };
  assert.equal(isRecipientRefusal(403, body), true);
  assert.equal(DEMO_EMAIL_MESSAGE.includes("demo account"), true);
});

test("logs never keep a Resend key", () => {
  assert.equal(redactSecrets("refused re_abc123XYZ for this recipient"), "refused [redacted] for this recipient");
});
