import assert from "node:assert/strict";
import test from "node:test";
import { generateFollowups } from "./followups.js";

const departments = [
  "Sales",
  "Customer Service",
  "Administration/OPS",
  "Finance",
  "Human Resources",
  "Marketing",
  "Engineering",
  "Legal & Compliance",
  "Logistics",
];

function draft(overrides = {}) {
  return {
    companyName: "Apex",
    industry: "Healthcare",
    departments,
    departmentExperience: Object.fromEntries(departments.map((department) => [department, "Some"])),
    roles: departments.map((department) => ({ name: "Lead", department })),
    painPoints: "Repetitive weekly reporting takes 12 hours.",
    followupAnswers: [],
    ...overrides,
  };
}

test("follow-up questions speak to you and your team and never say client", () => {
  const questions = generateFollowups(draft());
  assert.ok(questions.length > departments.length);
  for (const item of questions) {
    assert.equal(/\bclient\b/i.test(item.question), false, item.question);
    assert.match(item.question, /\byou|\byour\b/i);
  }
});

test("a missing organization name does not fall back to the word client", () => {
  const questions = generateFollowups(draft({ companyName: "" }));
  assert.match(questions[0].question, /your organization/i);
  assert.equal(questions.some((item) => /\bclient\b/i.test(item.question)), false);
});

test("branching still opens the same follow-up for the same answer", () => {
  const questions = generateFollowups(
    draft({
      departments: ["Sales"],
      departmentExperience: { Sales: "Some" },
      roles: [{ name: "Account Executive", department: "Sales" }],
      painPoints: "",
      industry: "",
      followupAnswers: [{ id: "sales-cycle", answer: "We rewrite every proposal from scratch." }],
    }),
  );
  assert.equal(questions.some((item) => item.id === "sales-proposal-cycle"), true);
  assert.equal(questions.some((item) => item.id === "sales-crm-quality"), false);
  assert.equal(questions.some((item) => item.id === "sales-where-hours"), false);
});

test("an hours answer still opens the hours follow-up and not the proposal one", () => {
  const questions = generateFollowups(
    draft({
      departments: ["Sales"],
      departmentExperience: { Sales: "None" },
      roles: [],
      painPoints: "",
      industry: "",
      followupAnswers: [{ id: "sales-cycle", answer: "The team spends 10 hours a week on this." }],
    }),
  );
  assert.equal(questions.some((item) => item.id === "sales-where-hours"), true);
  assert.equal(questions.some((item) => item.id === "sales-proposal-cycle"), false);
});
