import assert from "node:assert/strict";
import test from "node:test";
import { approvalBlock } from "./approvalGate.js";

const KINDS = [
  ["sessions", "You can book sessions only after a consultant approves this assessment."],
  ["deposit", "You can pay a deposit only after a consultant approves this assessment."],
  ["bookingEmail", "You can email a booking confirmation only after a consultant approves this assessment."],
];

test("approved assessments are not blocked", () => {
  for (const [kind] of KINDS) {
    assert.equal(approvalBlock("approved", kind), null);
  }
});

test("booking, deposit, and booking email stay closed until the assessment is approved", () => {
  for (const status of ["sent_for_review", "draft", "in_review", "changes_requested", null, ""]) {
    for (const [kind, error] of KINDS) {
      assert.deepEqual(approvalBlock(status, kind), { status: 409, error });
    }
  }
});
