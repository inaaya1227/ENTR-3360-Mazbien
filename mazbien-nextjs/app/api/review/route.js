import { consultantSession } from "@/lib/consultantSession";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const session = await consultantSession(request);
  if (session.error) return session.error;

  const result = await session.supabase
    .from("assessments")
    .select("id, company_name, industry, size, tier, quote_total, score, created_at")
    .eq("status", "sent_for_review")
    .order("created_at", { ascending: false });
  if (result.error) return Response.json({ error: result.error.message }, { status: 500 });

  return Response.json({
    assessments: (result.data || []).map((row) => ({
      id: row.id,
      company_name: row.company_name,
      industry: row.industry,
      size: row.size,
      tier: row.tier,
      quote_total: row.quote_total || null,
      score: row.score,
      created_at: row.created_at,
    })),
  });
}
