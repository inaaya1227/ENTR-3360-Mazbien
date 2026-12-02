import assert from "node:assert/strict";
import test from "node:test";
import { SUMMARY_SYSTEM_PROMPT, factsForModel, reviewModelSummary, templateSummary } from "./aiSummary.js";

const facts = {
  companyName: "Apex",
  industry: "Logistics",
  size: "51-150",
  departments: [{ department: "Sales", aiExperience: "Some" }],
  roles: [{ name: "Account Executive", department: "Sales", priority: "High" }],
  tier: "silver",
  score: 48,
  fixedPrice: "$12,000 – $18,000",
  selectedAddons: ["Change-management office hours"],
};

const addons = [4500];

function reply(summary) {
  return JSON.stringify(summary);
}

test("facts sent to the model map stored AI experience to Low, Medium, High", () => {
  const mapped = factsForModel(facts);
  assert.equal(mapped.departments[0].aiExperience, "Medium");
});

test("the template summary uses Low, Medium, High and not stored experience words", () => {
  const summary = templateSummary(facts);
  assert.match(summary.overview, /Sales Medium/);
  assert.match(summary.overview, /Low, Medium, or High/);
  assert.equal(/\b(None|Some|Advanced)\b/.test(summary.overview), false);
});

test("a missing organization name stays in the third person", () => {
  const summary = templateSummary({ ...facts, companyName: "" });
  assert.match(summary.overview, /^This organization /);
  assert.equal(/\b(client|you|your)\b/i.test(summary.overview), false);
});

test("the summary prompt asks for third person and forbids the word client", () => {
  assert.match(SUMMARY_SYSTEM_PROMPT, /neutral third person/);
  assert.match(SUMMARY_SYSTEM_PROMPT, /Do not use the word client/);
  assert.match(SUMMARY_SYSTEM_PROMPT, /Do not address the reader as you or your/);
});

test("an invented role is rejected", () => {
  const result = reviewModelSummary(
    reply({
      overview: "Apex stays on the silver tier.",
      roles: [{ role: "Chief Imaginary Officer", why: "Owns a made-up function." }],
    }),
    facts,
    addons,
  );
  assert.equal(result.ok, false);
  assert.equal(result.reason, "role");
});

test("a tier word other than the assessment tier is rejected", () => {
  const result = reviewModelSummary(
    reply({
      overview: "Move Apex to the gold tier.",
      roles: [{ role: "Account Executive", why: "Owns the pipeline." }],
    }),
    facts,
    addons,
  );
  assert.equal(result.ok, false);
  assert.equal(result.reason, "tier");
});

test("a dollar amount that is not in the fixed price or an add-on is rejected", () => {
  const result = reviewModelSummary(
    reply({
      overview: "The engagement should be billed at $15,000.",
      roles: [{ role: "Account Executive", why: "Owns the pipeline." }],
    }),
    facts,
    addons,
  );
  assert.equal(result.ok, false);
  assert.equal(result.reason, "price");
});

test("malformed JSON is rejected", () => {
  assert.equal(reviewModelSummary("{overview: true", facts, addons).reason, "json");
  assert.equal(reviewModelSummary("Sure, here is the summary.", facts, addons).reason, "json");
});

test("a valid reply wrapped in a code fence is parsed and accepted", () => {
  const fenced = [
    "```json",
    reply({
      overview: "Apex stays on the silver tier. The fixed price is $12,000 – $18,000, plus the $4,500 add-on.",
      roles: [{ role: "Account Executive", why: "Owns the pipeline." }],
    }),
    "```",
  ].join("\n");
  const result = reviewModelSummary(fenced, facts, addons);
  assert.equal(result.ok, true);
  assert.equal(result.summary.ai_generated, true);
  assert.equal(result.summary.roles[0].role, "Account Executive");
});
