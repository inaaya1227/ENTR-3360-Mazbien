import { bearerToken, requireUser, userClientFromRequest } from "@/lib/supabaseUser";

export const dynamic = "force-dynamic";

const ASSESSMENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fileName(companyName, id) {
  const slug = String(companyName || "assessment")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${slug || "assessment"}-${id.slice(0, 8)}.json`;
}

export async function GET(request, { params }) {
  const token = bearerToken(request);
  const supabase = userClientFromRequest(request);
  if (!supabase || !(await requireUser(supabase, token))) {
    return Response.json({ error: "Sign in before exporting an assessment." }, { status: 401 });
  }

  const { id } = await params;
  if (!ASSESSMENT_ID.test(id || "")) {
    return Response.json({ error: "Send a saved assessment id." }, { status: 400 });
  }

  const assessmentResult = await supabase
    .from("assessments")
    .select(
      "id, company_name, industry, tier, status, created_at, ai_summary, roles(name, department), followup_answers(question_text, answer_text), assessment_addons(addon_id, custom_name, price_at_selection), scheduled_sessions(id, module_name, starts_at, ends_at)",
    )
    .eq("id", id)
    .maybeSingle();
  if (assessmentResult.error) {
    return Response.json({ error: assessmentResult.error.message }, { status: 500 });
  }
  if (!assessmentResult.data) {
    return Response.json({ error: "That assessment is not on your account." }, { status: 404 });
  }

  const assessment = assessmentResult.data;
  const addonIds = [...new Set((assessment.assessment_addons || []).map((addon) => addon.addon_id).filter(Boolean))];
  const addonNames = new Map();
  if (addonIds.length) {
    const catalogResult = await supabase.from("addons").select("id, name").in("id", addonIds);
    if (!catalogResult.error) {
      for (const addon of catalogResult.data || []) addonNames.set(addon.id, addon.name);
    }
  }
  const paymentResult = await supabase
    .from("payments")
    .select("status, created_at")
    .eq("assessment_id", id)
    .order("created_at", { ascending: false })
    .limit(1);
  const depositStatus = paymentResult.error ? null : paymentResult.data?.[0]?.status || null;

  const sessions = [...(assessment.scheduled_sessions || [])].sort((a, b) =>
    String(a.starts_at).localeCompare(String(b.starts_at)),
  );
  const file = {
    id: assessment.id,
    company_name: assessment.company_name,
    industry: assessment.industry,
    tier: assessment.tier,
    status: assessment.status,
    deposit_status: depositStatus,
    created_at: assessment.created_at,
    roles: assessment.roles || [],
    followup_answers: assessment.followup_answers || [],
    addons: (assessment.assessment_addons || []).map((addon) => ({
      name: addon.custom_name || addonNames.get(addon.addon_id) || "",
      price_at_selection: addon.price_at_selection,
    })),
    summary: assessment.ai_summary || null,
    scheduled_sessions: sessions.map((session) => ({
      id: session.id,
      module_name: session.module_name,
      starts_at: session.starts_at,
      ends_at: session.ends_at,
    })),
  };

  return new Response(JSON.stringify(file, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName(assessment.company_name, assessment.id)}"`,
    },
  });
}
