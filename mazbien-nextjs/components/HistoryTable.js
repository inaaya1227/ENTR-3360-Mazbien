"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyAssessmentsArt } from "@/components/Illustrations";
import { storedQuoteLabel } from "@/lib/addons";
import { clientFacingStatus, fetchAssessmentForEdit, fetchAssessmentHistory, statusLabel, tierLabel } from "@/lib/assessments";
import { depositStatusLabel } from "@/lib/deposit";
import { useDraft } from "@/lib/draftContext";
import ui from "./ui.module.css";

export default function HistoryTable() {
  const router = useRouter();
  const { setDraft } = useDraft();
  const [rows, setRows] = useState([]);
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState("");
  const [editError, setEditError] = useState("");

  useEffect(() => {
    fetchAssessmentHistory().then((result) => {
      setRows(result.rows || []);
      setWarning(result.warning || "");
      setLoading(false);
    });
  }, []);

  async function editAssessment(id) {
    setEditingId(id);
    setEditError("");
    const result = await fetchAssessmentForEdit(id);
    setEditingId("");
    if (!result.ok) {
      setEditError(result.error);
      return;
    }
    setDraft(result.draft);
    router.push("/intake");
  }

  return (
    <div className={ui.card}>
      <div className={ui.header}>
        <h3>Assessments on your account</h3>
      </div>
      <div className={ui.body} style={{ padding: 0 }}>
        {warning ? (
          <div className={ui.callout} style={{ margin: "1rem" }}>
            {warning}
          </div>
        ) : null}
        {editError ? (
          <div className={ui.callout} style={{ margin: "1rem" }}>
            {editError}
          </div>
        ) : null}
        <table className={ui.table}>
          <thead>
            <tr>
              <th>Organization</th>
              <th>Industry</th>
              <th>Package tier</th>
              <th>Price</th>
              <th>Status</th>
              <th>Deposit</th>
              <th>Previous status</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9}>Loading history…</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={9}>
                  <div className={ui.emptyState}>
                    <EmptyAssessmentsArt />
                    <p>No assessments yet. Send For Review from your recommendation to store one.</p>
                    <p>Your saved assessments will show up in this list.</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.company_name}</td>
                  <td>{row.industry}</td>
                  <td>{tierLabel(row.tier)}</td>
                  <td>{storedQuoteLabel(row.quote_total)}</td>
                  <td>
                    {clientFacingStatus(row.status) || statusLabel(row.status)}
                    {row.status === "changes_requested" && row.review_note ? (
                      <div className={ui.hint} style={{ marginTop: "0.35rem" }}>
                        {row.review_note}
                      </div>
                    ) : null}
                  </td>
                  <td>{depositStatusLabel(row.deposit_status) || "—"}</td>
                  <td>{statusLabel(row.previous_status)}</td>
                  <td>{row.created_at ? new Date(row.created_at).toLocaleDateString() : "—"}</td>
                  <td>
                    <button
                      type="button"
                      className={ui.btnSecondary}
                      disabled={editingId === row.id}
                      onClick={() => editAssessment(row.id)}
                    >
                      {editingId === row.id ? "Opening…" : "Edit"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
