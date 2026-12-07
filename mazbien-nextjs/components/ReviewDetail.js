"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { formatAddonPrice, storedQuoteLabel } from "@/lib/addons";
import { tierLabel } from "@/lib/assessments";
import { getSupabaseClient } from "@/lib/supabaseClient";
import ui from "./ui.module.css";

async function reviewRequest(id, options) {
  const supabase = getSupabaseClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  if (!session?.access_token) return { ok: false, error: "Sign in before reviewing an assessment." };
  const response = await fetch(`/api/review/${id}`, {
    method: options?.method || "GET",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
    },
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, error: data.error || "The review could not be loaded." };
  return { ok: true, data };
}

function SummaryText({ summary }) {
  if (!summary || typeof summary !== "object" || !summary.overview) {
    return <p className={ui.hint}>No summary yet.</p>;
  }
  return (
    <>
      <p>{summary.overview}</p>
      {Array.isArray(summary.roles)
        ? summary.roles.map((item) => (
            <p key={item.role} style={{ marginTop: "0.65rem" }}>
              <strong>{item.role}</strong>
              {item.why ? ` — ${item.why}` : ""}
            </p>
          ))
        : null}
    </>
  );
}

export default function ReviewDetail() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const [assessment, setAssessment] = useState(null);
  const [warning, setWarning] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState("");

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    reviewRequest(id).then((loaded) => {
      if (!active) return;
      if (!loaded.ok) {
        setWarning(loaded.error);
        return;
      }
      setAssessment(loaded.data);
    });
    return () => {
      active = false;
    };
  }, [id]);

  async function decide(decision) {
    setWarning("");
    setResult("");
    if (decision === "changes_requested" && !note.trim()) {
      setWarning("A note is required when requesting changes.");
      return;
    }
    setSaving(true);
    const saved = await reviewRequest(id, { method: "POST", body: { decision, note: note.trim() } });
    setSaving(false);
    if (!saved.ok) {
      setWarning(saved.error);
      return;
    }
    const status = saved.data?.assessment?.status;
    setAssessment((current) => (current ? { ...current, status } : current));
    setResult(decision === "approved" ? "Approved by Mazbien" : "Changes requested");
  }

  if (warning && !assessment) {
    return (
      <div className={ui.callout}>{warning}</div>
    );
  }
  if (!assessment) return <p>Loading review…</p>;

  return (
    <div className={ui.card}>
      <div className={ui.header}>
        <h3>{assessment.company_name}</h3>
        <span>{tierLabel(assessment.tier)}</span>
      </div>
      <div className={ui.body}>
        {warning ? <div className={ui.callout}>{warning}</div> : null}
        {result ? <div className={ui.callout}>{result}</div> : null}
        <p>
          {assessment.industry || "—"} · {assessment.size || "—"} · Score {assessment.score ?? "—"}
        </p>
        <p className={ui.hint} style={{ marginTop: "0.35rem" }}>
          Price range: {storedQuoteLabel(assessment.price_range)}
        </p>

        <h3 className="serif" style={{ marginTop: "1.25rem", fontSize: "1.25rem" }}>
          Summary
        </h3>
        <SummaryText summary={assessment.summary} />

        <h3 className="serif" style={{ marginTop: "1.25rem", fontSize: "1.25rem" }}>
          Roles
        </h3>
        {assessment.roles?.length ? (
          <ul style={{ margin: "0.45rem 0 0 1.1rem" }}>
            {assessment.roles.map((role) => (
              <li key={`${role.department}-${role.name}`}>
                {role.name}
                {role.department ? ` · ${role.department}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className={ui.hint}>No roles saved.</p>
        )}

        <h3 className="serif" style={{ marginTop: "1.25rem", fontSize: "1.25rem" }}>
          Follow-up answers
        </h3>
        {assessment.followup_answers?.length ? (
          assessment.followup_answers.map((item) => (
            <p key={item.question_text} style={{ marginTop: "0.65rem" }}>
              <strong>{item.question_text}</strong>
              <br />
              {item.answer_text || "—"}
            </p>
          ))
        ) : (
          <p className={ui.hint}>No follow-up answers.</p>
        )}

        <h3 className="serif" style={{ marginTop: "1.25rem", fontSize: "1.25rem" }}>
          Add-ons
        </h3>
        {assessment.addons?.length ? (
          <ul style={{ margin: "0.45rem 0 0 1.1rem" }}>
            {assessment.addons.map((addon) => (
              <li key={`${addon.name}-${addon.price_at_selection}`}>
                {addon.name || "Add-on"} · {formatAddonPrice(addon.price_at_selection)}
              </li>
            ))}
          </ul>
        ) : (
          <p className={ui.hint}>No add-ons.</p>
        )}

        <label className={ui.field} style={{ display: "block", marginTop: "1.25rem" }}>
          <span className={ui.label}>Note</span>
          <textarea className={ui.textarea} value={note} onChange={(event) => setNote(event.target.value)} rows={4} />
        </label>
      </div>
      <div className={ui.footer}>
        <button type="button" className={ui.btn} disabled={saving} onClick={() => decide("approved")}>
          {saving ? "Saving…" : "Approve"}
        </button>
        <button type="button" className={ui.btnSecondary} disabled={saving} onClick={() => decide("changes_requested")}>
          Request changes
        </button>
      </div>
    </div>
  );
}
