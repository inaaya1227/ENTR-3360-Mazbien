import { approvalBlock } from "@/lib/approvalGate";
import {
  DEMO_EMAIL_MESSAGE,
  bookingConfirmationText,
  sendWithResend,
  takeEmailSlot,
} from "@/lib/bookingEmail";
import { bearerToken, requireUser, userClientFromRequest } from "@/lib/supabaseUser";

const ASSESSMENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const KEEP_WORKING = "Email could not be sent just now. You can keep working and try again.";

export async function POST(request) {
  const token = bearerToken(request);
  const supabase = userClientFromRequest(request);
  const user = supabase ? await requireUser(supabase, token) : null;
  if (!user) {
    return Response.json({ error: "Sign in before emailing a booking confirmation." }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send the assessment id as JSON." }, { status: 400 });
  }

  const assessmentId = String(body?.assessmentId || "").trim();
  if (!ASSESSMENT_ID.test(assessmentId)) {
    return Response.json({ error: "Send a saved assessment id." }, { status: 400 });
  }

  const to = String(user.email || "").trim();
  if (!to) {
    return Response.json({ error: "Your account has no email address." }, { status: 400 });
  }

  const assessmentResult = await supabase
    .from("assessments")
    .select("id, company_name, status")
    .eq("id", assessmentId)
    .maybeSingle();
  if (assessmentResult.error) {
    return Response.json({ error: assessmentResult.error.message }, { status: 500 });
  }
  if (!assessmentResult.data) {
    return Response.json({ error: "That assessment is not on your account." }, { status: 404 });
  }
  const blocked = approvalBlock(assessmentResult.data.status, "bookingEmail");
  if (blocked) return Response.json({ error: blocked.error }, { status: blocked.status });

  const sessionsResult = await supabase
    .from("scheduled_sessions")
    .select("module_name, starts_at, ends_at")
    .eq("assessment_id", assessmentId)
    .order("starts_at");
  if (sessionsResult.error) {
    return Response.json({ error: sessionsResult.error.message }, { status: 500 });
  }
  const sessions = sessionsResult.data || [];
  if (!sessions.length) {
    return Response.json({ error: "Book a session before emailing a confirmation." }, { status: 400 });
  }

  if (!process.env.RESEND_API_KEY?.trim() || !process.env.RESEND_FROM_EMAIL?.trim()) {
    return Response.json({ error: "Email is not set up on this server yet. You can keep working." }, { status: 503 });
  }
  if (!takeEmailSlot(user.id)) {
    return Response.json({ error: "You can send another booking email in a few minutes." }, { status: 429 });
  }

  const companyName = assessmentResult.data.company_name || "";
  const sent = await sendWithResend({
    to,
    subject: `Training booked — ${companyName || "your organization"}`,
    text: bookingConfirmationText({ companyName, sessions }),
  });

  if (sent.ok) return Response.json({ sent: true });
  if (sent.reason === "recipient") {
    return Response.json({ error: DEMO_EMAIL_MESSAGE }, { status: 422 });
  }
  return Response.json({ error: KEEP_WORKING }, { status: 502 });
}
