export const INDUSTRIES = [
  "Technology",
  "Logistics & Transport",
  "Healthcare",
  "Financial Services",
  "Manufacturing",
  "Professional Services",
  "Retail",
  "Education",
];

export const ORG_SIZES = [
  { value: "1-50", label: "1–50 staff" },
  { value: "51-150", label: "51–150 staff" },
  { value: "151-500", label: "151–500 staff" },
  { value: "501-2000", label: "501–2,000 staff" },
  { value: "2000+", label: "2,000+ staff" },
];

export const DEPARTMENTS = [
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

export const SUGGESTED_ROLES = {
  Sales: ["Account Executive", "Sales Operations Analyst", "SDR / BDR"],
  "Customer Service": ["Support Specialist", "Team Lead", "QA / Knowledge Manager"],
  "Administration/OPS": ["Operations Manager", "Process Analyst", "Coordinator"],
  Finance: ["Financial Analyst", "Controller", "AP / AR Specialist"],
  "Human Resources": ["HR Business Partner", "Recruiter", "People Ops"],
  Marketing: ["Content Manager", "Demand Gen", "Brand Specialist"],
  Engineering: ["Software Engineer", "Engineering Manager", "QA Engineer"],
  "Legal & Compliance": ["Counsel", "Compliance Analyst", "Contract Manager"],
  Logistics: ["Dispatcher", "Warehouse Supervisor", "Supply Planner"],
};

export const TOOLS = [
  "Excel / Google Sheets",
  "Salesforce",
  "HubSpot",
  "Slack",
  "Microsoft 365 / Teams",
  "ServiceNow",
  "Zendesk",
  "Jira",
  "SAP",
  "Notion",
  "ChatGPT",
  "Microsoft Copilot",
];

export const AI_LEVELS = ["None", "Some", "Advanced"];

export const AI_LEVEL_LABELS = {
  None: "Low",
  Some: "Medium",
  Advanced: "High",
};

export const AI_EXPERIENCE_HINT =
  "Low is little or no use, Medium is some regular use, High is everyday use.";

export function aiExperienceLabel(level) {
  return AI_LEVEL_LABELS[level] || level || "—";
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatDollars(amount) {
  return usd.format(Number(amount) || 0);
}

export function formatDollarRange(low, high) {
  return `${formatDollars(low)} – ${formatDollars(high)}`;
}

export const TIER_COPY = {
  bronze: {
    name: "Bronze",
    title: "Foundational Sprint",
    tagline: "Focused prompt foundations and one-department workflow labs.",
    low: 120,
    high: 180,
    price: formatDollarRange(120, 180),
    duration: "3–4 weeks • 16–24 hours",
  },
  silver: {
    name: "Silver",
    title: "Operational Acceleration",
    tagline: "Cross-team pathways, champions, and measurable adoption checkpoints.",
    low: 280,
    high: 420,
    price: formatDollarRange(280, 420),
    duration: "6–8 weeks • 32–48 hours",
  },
  gold: {
    name: "Gold",
    title: "Enterprise Transformation",
    tagline: "Multi-department rollout with governance, labs, and executive briefing.",
    low: 540,
    high: 780,
    price: formatDollarRange(540, 780),
    duration: "8–10 weeks • 56–72 hours",
  },
  premium: {
    name: "Premium",
    title: "Manual Enterprise Scoping",
    tagline: "Need a custom package? Flag it and your Mazbien consultant will scope it with you.",
    price: "Custom scoped",
    duration: "By engagement design",
  },
};

export const RADAR_AXES = [
  "AI Awareness",
  "Tool Fluency",
  "Process Repeatability",
  "Data Literacy",
  "Change Readiness",
];

export const MAX_ROLES = 10;
