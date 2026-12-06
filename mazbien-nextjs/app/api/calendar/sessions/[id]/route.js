import { deleteTrainingEvent } from "@/lib/googleCalendar";
import { bearerToken, requireUser, userClientFromRequest } from "@/lib/supabaseUser";

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(request, { params }) {
  const token = bearerToken(request);
  const supabase = userClientFromRequest(request);
  if (!supabase || !(await requireUser(supabase, token))) {
    return Response.json({ error: "Sign in before cancelling a session." }, { status: 401 });
  }

  const { id } = await params;
  if (!SESSION_ID.test(id || "")) {
    return Response.json({ error: "Send a saved session id." }, { status: 400 });
  }

  const found = await supabase
    .from("scheduled_sessions")
    .select("id, google_event_id")
    .eq("id", id)
    .maybeSingle();
  if (found.error) return Response.json({ error: found.error.message }, { status: 500 });
  if (!found.data) {
    return Response.json({ error: "That session is not on your account." }, { status: 404 });
  }

  if (found.data.google_event_id) {
    const removed = await deleteTrainingEvent(found.data.google_event_id);
    if (!removed?.ok) {
      return Response.json(
        { error: "Google Calendar could not be reached. The session was not cancelled." },
        { status: 502 },
      );
    }
  }

  const deleted = await supabase.from("scheduled_sessions").delete().eq("id", id).select("id");
  if (deleted.error) return Response.json({ error: deleted.error.message }, { status: 500 });
  if (!deleted.data?.length) {
    return Response.json({ error: "That session is not on your account." }, { status: 404 });
  }

  return Response.json({ cancelled: true });
}
