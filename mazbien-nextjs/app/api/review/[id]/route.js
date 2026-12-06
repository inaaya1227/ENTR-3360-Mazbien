import { consultantSession } from "@/lib/consultantSession";
import { validateReviewDecision } from "@/lib/reviewDecision";

export const dynamic = "force-dynamic";

const ASSESSMENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function reviewError(error) {
  const message = error?.message || "The review could not be saved.";
  if (/not waiting for review/i.test(message)) {
    return Response.json({ error: "That assessment is not waiting for review." }, { status: 409 });
  }
  if (/only a consultant/i.test(message)) {
    return Response.json({ error: "Only a consultant can review assessments." }, { status: 403 });
  }
  if (/note is required/i.test(message)) {
    return Response.json({ error: "A note is required when requesting changes." }, { status: 400 });
  }
  if (/decision must be/i.test(message)) {
    return Response.json({ error: "Decision must be approved or changes_requested." }, { status: 400 });
  }
  return Response.json({ error: message }, { status: 500 });
}

async function loadAssessment(supabase, id) {
  const result = await supabase
    .from("assessments")
    .select(
      "id, company_name, industry, size, tier, score, status, quote_total, created_at, ai_summary, roles(name, department), followup_answers(question_text, answer_text), assessment_addons(addon_id, custom_name, price_at_selection)",
    )
    .eq("id", id)
    .maybeSingle();
  if (result.error) return { error: Response.json({ error: result.error.message }, { status: 500 }) };
  if (!result.data) {
    return { error: Response.json({ error: "That assessment is not available for review." }, { status: 404 }) };
  }
  return { assessment: result.data };
}

async function addonNames(supabase, rows) {
  const ids = [...new Set((rows || []).map((row) => row.addon_id).filter(Boolean))];
  const names = new Map();
  if (!ids.length) return names;
  const catalog = await supabase.from("addons").select("id, name").in("id", ids);
  if (!catalog.error) {
    for (const addon of catalog.data || []) names.set(addon.id, addon.name);
  }
  return names;
}

function reviewBody(assessment, names) {
  return {
    id: assessment.id,
    company_name: assessment.company_name,
    industry: assessment.industry,
    size: assessment.size,
    tier: assessment.tier,
    score: assessment.score,
    status: assessment.status,
    price_range: assessment.quote_total,
    created_at: assessment.created_at,
    summary: assessment.ai_summary || null,
    roles: assessment.roles || [],
    followup_answers: assessment.followup_answers || [],
    addons: (assessment.assessment_addons || []).map((addon) => ({
      name: addon.custom_name || names.get(addon.addon_id) || "",
      price_at_selection: addon.price_at_selection,
    })),
  };
}

export async function GET(request, { params }) {
  const session = await consultantSession(request);
  if (session.error) return session.error;

  const { id } = await params;
  if (!ASSESSMENT_ID.test(id || "")) {
    return Response.json({ error: "Send a saved assessment id." }, { status: 400 });
  }

  const loaded = await loadAssessment(session.supabase, id);
  if (loaded.error) return loaded.error;
  const names = await addonNames(session.supabase, loaded.assessment.assessment_addons);
  return Response.json(reviewBody(loaded.assessment, names));
}

export async function POST(request, { params }) {
  const session = await consultantSession(request);
  if (session.error) return session.error;

  const { id } = await params;
  if (!ASSESSMENT_ID.test(id || "")) {
    return Response.json({ error: "Send a saved assessment id." }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send the decision as JSON." }, { status: 400 });
  }

  const decision = validateReviewDecision(body?.decision, body?.note);
  if (!decision.ok) {
    return Response.json({ error: decision.error }, { status: decision.status });
  }

  const reviewed = await session.supabase.rpc("review_assessment", {
    assessment_id: id,
    decision: decision.decision,
    note: decision.note,
  });
  if (reviewed.error) return reviewError(reviewed.error);

  return Response.json({ assessment: reviewed.data });
}
