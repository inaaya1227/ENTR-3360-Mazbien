import assert from "node:assert/strict";
import test from "node:test";
import { depositCents, depositStatusLabel, tierRangeLowDollars } from "./deposit.js";

test("deposit is 10 percent of the tier low end plus add-on dollars, rounded to a whole dollar", () => {
  assert.equal(tierRangeLowDollars("bronze"), 120);
  assert.equal(tierRangeLowDollars("silver"), 280);
  assert.equal(tierRangeLowDollars("gold"), 540);
  assert.equal(tierRangeLowDollars("premium"), null);
  assert.equal(depositCents(120, 180), 3000);
  assert.equal(depositCents(280, 0), 2800);
  assert.equal(depositCents(125, 0), 1300);
});

test("deposit statuses use the screen labels", () => {
  assert.equal(depositStatusLabel("paid"), "Deposit paid");
  assert.equal(depositStatusLabel("pending"), "Deposit not paid yet");
  assert.equal(depositStatusLabel("failed"), "Your payment did not go through");
});
