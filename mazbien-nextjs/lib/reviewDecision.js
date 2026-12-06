export function validateReviewDecision(decision, note) {
  const cleanedDecision = String(decision || "").trim();
  const cleanedNote = note == null ? "" : String(note);
  if (cleanedDecision !== "approved" && cleanedDecision !== "changes_requested") {
    return { ok: false, status: 400, error: "Decision must be approved or changes_requested." };
  }
  if (cleanedDecision === "changes_requested" && !cleanedNote.trim()) {
    return { ok: false, status: 400, error: "A note is required when requesting changes." };
  }
  return { ok: true, decision: cleanedDecision, note: cleanedNote.trim() || null };
}
