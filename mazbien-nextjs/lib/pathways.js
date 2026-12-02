import { aiExperienceLabel } from "./catalog";

const MODULES_BY_DEPT = {
  Sales: [
    "Prompt foundations for outreach",
    "CRM note and pipeline copilots",
    "Proposal drafting labs",
  ],
  "Customer Service": [
    "Tone-safe reply patterns",
    "Tier-1 deflection playbooks",
    "Knowledge-base prompting",
  ],
  "Administration/OPS": [
    "SOP summarization",
    "Handoff and exception prompts",
    "Shift huddle copilots",
  ],
  Finance: [
    "Spreadsheet copilots with review gates",
    "Close-cycle narrative drafting",
    "Sensitive-data handling",
  ],
  "Human Resources": [
    "Policy Q&A with source citations",
    "Interview note structuring",
    "Manager coaching prompts",
  ],
  Marketing: [
    "Brand-safe generation",
    "Campaign brief acceleration",
    "Performance commentary drafts",
  ],
  Engineering: [
    "Approved coding assistants",
    "Secure prompt patterns",
    "PR and test generation labs",
  ],
  "Legal & Compliance": [
    "Clause comparison (human-in-loop)",
    "Intake triage prompts",
    "AI use-policy workshop",
  ],
  Logistics: [
    "Dispatch exception summaries",
    "Vendor email copilots",
    "Capacity planning notes",
  ],
};

function experienceFor(draft, department) {
  return draft.departmentExperience?.[department] || "";
}

function priorityForRole(role, draft) {
  const pain = (draft.painPoints || "").toLowerCase();
  const dept = role.department.toLowerCase();
  const experience = experienceFor(draft, role.department);
  if (experience === "None") return "High";
  if (pain && (pain.includes(dept.split(" ")[0]) || pain.includes(role.name.toLowerCase().split(" ")[0]))) {
    return "High";
  }
  if (experience === "Advanced") return "Low";
  return "Medium";
}

export function buildPathways(draft) {
  return (draft.roles || []).map((role) => {
    const modules = MODULES_BY_DEPT[role.department] || [
      "Prompt foundations",
      "Role workflow lab",
      "Quality and citation habits",
    ];
    return {
      name: role.name,
      department: role.department,
      priority: priorityForRole(role, draft),
      modules,
    };
  });
}

export function buildChecklist(draft, displayTier) {
  const items = [
    "Confirm your organization’s AI tool licenses before Week 2 labs",
    "Name one champion in each department you selected",
    "Gather sample work your team can use in the labs, with private details removed",
    "Agree the result you want to measure, and where you are starting from",
  ];
  if ((draft.departments || []).some((department) => draft.departmentExperience?.[department] === "None")) {
    items.push("Plan a change briefing before the skills labs");
  }
  if (displayTier === "gold" || displayTier === "premium") {
    items.push("Draft an AI use-policy workshop agenda with your legal team");
  }
  if ((draft.departments || []).includes("Customer Service")) {
    items.push("Pull 30 days of ticket categories so the labs can measure deflection");
  }
  return items;
}

export function buildProposalSummary(draft, scoring, displayTier, copy, quote) {
  const roleNames = (draft.roles || []).map((role) => role.name).join(", ") || "selected roles";
  const depts = (draft.departments || []).join(", ") || "the departments you selected";
  const name = draft.companyName?.trim();
  const who = name ? `Your organization, ${name},` : "Your organization";
  return `${who} (${draft.industry || "unspecified industry"}, ${
    draft.size || "size TBD"
  }) is recommended for Mazbien ${copy.name} — ${copy.title}. Your training need score is ${
    scoring.total
  }, from ${draft.roles?.length || 0} roles and ${draft.departments?.length || 0} departments. AI experience is ${
    (draft.departments || [])
      .map((department) => {
        const level = draft.departmentExperience?.[department];
        return `${department} (${level ? aiExperienceLabel(level) : "unspecified"})`;
      })
      .join(", ") || "unspecified"
  }. Recommended training covers ${roleNames} across ${depts}. Your estimated price: ${
    quote?.totalLabel || copy.price
  }. This is your draft. Send it for review and your Mazbien consultant will check it before it is final.`;
}
