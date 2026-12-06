import { bearerToken, requireUser, userClientFromRequest } from "@/lib/supabaseUser";

const SIGN_IN = "Sign in before reviewing an assessment.";
const CONSULTANT_ONLY = "Only a consultant can review assessments.";

export async function consultantSession(request) {
  const token = bearerToken(request);
  const supabase = userClientFromRequest(request);
  const user = supabase ? await requireUser(supabase, token) : null;
  if (!user) {
    return { error: Response.json({ error: SIGN_IN }, { status: 401 }) };
  }

  const profile = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile.error) {
    return { error: Response.json({ error: profile.error.message }, { status: 500 }) };
  }
  if (profile.data?.role !== "consultant") {
    return { error: Response.json({ error: CONSULTANT_ONLY }, { status: 403 }) };
  }

  return { supabase, user };
}
