import { bearerToken, requireUser, userClientFromRequest } from "@/lib/supabaseUser";

export const dynamic = "force-dynamic";

async function signedInClient(request) {
  const token = bearerToken(request);
  const supabase = userClientFromRequest(request);
  if (!supabase || !(await requireUser(supabase, token))) return null;
  return supabase;
}

export async function GET(request) {
  const supabase = await signedInClient(request);
  if (!supabase) {
    return Response.json({ error: "Sign in before loading your assessments." }, { status: 401 });
  }

  let { data, error } = await supabase
    .from("assessments")
    .select("id, company_name, industry, tier, quote_total, status, previous_status, review_note, created_at")
    .order("created_at", { ascending: false });

  if (error && /review_note|previous_status/.test(error.message || "")) {
    const fallback = await supabase
      .from("assessments")
      .select("id, company_name, industry, tier, quote_total, status, created_at")
      .order("created_at", { ascending: false });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) return Response.json({ error: error.message }, { status: 500 });

  const rows = data || [];
  const latestDeposit = new Map();
  const ids = rows.map((row) => row.id);
  if (ids.length) {
    const paymentResult = await supabase
      .from("payments")
      .select("assessment_id, status, created_at")
      .in("assessment_id", ids)
      .order("created_at", { ascending: false });
    if (!paymentResult.error) {
      for (const payment of paymentResult.data || []) {
        if (!latestDeposit.has(payment.assessment_id)) latestDeposit.set(payment.assessment_id, payment.status);
      }
    }
  }

  return Response.json({
    assessments: rows.map((row) => ({
      id: row.id,
      company_name: row.company_name,
      industry: row.industry,
      tier: row.tier,
      quote_total: row.quote_total || null,
      status: row.status,
      previous_status: row.previous_status || null,
      review_note: row.review_note || null,
      deposit_status: latestDeposit.get(row.id) || null,
      created_at: row.created_at,
    })),
  });
}
