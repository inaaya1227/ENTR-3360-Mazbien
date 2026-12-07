"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EmptyQueueArt } from "@/components/Illustrations";
import { storedQuoteLabel } from "@/lib/addons";
import { tierLabel } from "@/lib/assessments";
import { getSupabaseClient } from "@/lib/supabaseClient";
import ui from "./ui.module.css";

async function loadQueue() {
  const supabase = getSupabaseClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  if (!session?.access_token) return { error: "Sign in before reviewing an assessment." };
  const response = await fetch("/api/review", {
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return { error: data.error || "The review queue could not be loaded." };
  return { assessments: data.assessments || [] };
}

export default function ReviewQueue() {
  const [rows, setRows] = useState([]);
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQueue().then((result) => {
      setRows(result.assessments || []);
      setWarning(result.error || "");
      setLoading(false);
    });
  }, []);

  return (
    <div className={ui.card}>
      <div className={ui.header}>
        <h3>Review queue</h3>
      </div>
      <div className={ui.body} style={{ padding: 0 }}>
        {warning ? (
          <div className={ui.callout} style={{ margin: "1rem" }}>
            {warning}
          </div>
        ) : null}
        <table className={ui.table}>
          <thead>
            <tr>
              <th>Organization</th>
              <th>Industry</th>
              <th>Size</th>
              <th>Package tier</th>
              <th>Price</th>
              <th>Score</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>Loading the queue…</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <div className={ui.emptyState}>
                    <EmptyQueueArt />
                    <p>No assessments are waiting for review.</p>
                    <p>When an assessment is sent, it will appear here.</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.company_name}</td>
                  <td>{row.industry}</td>
                  <td>{row.size}</td>
                  <td>{tierLabel(row.tier)}</td>
                  <td>{storedQuoteLabel(row.quote_total)}</td>
                  <td>{row.score}</td>
                  <td>{row.created_at ? new Date(row.created_at).toLocaleDateString() : "—"}</td>
                  <td>
                    <Link href={`/review/${row.id}`} className={ui.btnSecondary}>
                      Review
                    </Link>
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
