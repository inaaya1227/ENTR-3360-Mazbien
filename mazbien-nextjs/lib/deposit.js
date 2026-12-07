import { TIER_COPY } from "./catalog.js";

export function tierRangeLowDollars(tier) {
  const low = TIER_COPY[tier]?.low;
  return typeof low === "number" ? low : null;
}

export function depositStatusLabel(status) {
  if (status === "paid") return "Deposit paid";
  if (status === "pending") return "Deposit not paid yet";
  if (status === "failed") return "Your payment did not go through";
  return "";
}

export function depositCents(tierLowDollars, addonDollars) {
  const base = Number(tierLowDollars);
  const addons = Number(addonDollars);
  if (!Number.isFinite(base) || base < 0 || !Number.isFinite(addons) || addons < 0) return null;
  return Math.round((base + addons) / 10) * 100;
}
