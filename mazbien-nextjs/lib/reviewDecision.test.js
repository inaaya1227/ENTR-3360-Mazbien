import assert from "node:assert/strict";
import test from "node:test";
import { validateReviewDecision } from "./reviewDecision.js";

test("approve does not need a note", () => {
  assert.deepEqual(validateReviewDecision("approved", ""), {
    ok: true,
    decision: "approved",
    note: null,
  });
  assert.deepEqual(validateReviewDecision("  approved  ", null), {
    ok: true,
    decision: "approved",
    note: null,
  });
});

test("approve keeps a trimmed note when one is sent", () => {
  assert.deepEqual(validateReviewDecision("approved", "  Looks ready.  "), {
    ok: true,
    decision: "approved",
    note: "Looks ready.",
  });
});

test("requesting changes requires a non-blank note", () => {
  assert.deepEqual(validateReviewDecision("changes_requested", "  Add the team size.  "), {
    ok: true,
    decision: "changes_requested",
    note: "Add the team size.",
  });

  for (const note of ["", "   ", null, undefined]) {
    const result = validateReviewDecision("changes_requested", note);
    assert.equal(result.ok, false);
    assert.equal(result.status, 400);
    assert.equal(result.error, "A note is required when requesting changes.");
  }
});

test("a decision must be approved or changes_requested", () => {
  for (const decision of ["", "sent_for_review", "draft", "APPROVED", null]) {
    const result = validateReviewDecision(decision, "A note");
    assert.equal(result.ok, false);
    assert.equal(result.status, 400);
    assert.equal(result.error, "Decision must be approved or changes_requested.");
  }
});
