"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { TIER_COPY } from "@/lib/catalog";
import {
  buildQuote,
  buildSelectedAddons,
  formatAddonPrice,
  isCatalogAddonSelected,
  isCustomAddonSelected,
  suggestedIdsFor,
  withCatalogPrices,
} from "@/lib/addons";
import { formFromSummary, SUMMARY_UNAVAILABLE } from "@/lib/aiSummary";
import { clientFacingStatus, fetchAddonCatalog, saveAssessmentForReview } from "@/lib/assessments";
import { intakeIsComplete } from "@/lib/draftStore";
import { useDraft } from "@/lib/draftContext";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { buildChecklist, buildPathways, buildProposalSummary } from "@/lib/pathways";
import { allDepartmentReadiness } from "@/lib/readiness";
import { depositStatusLabel } from "@/lib/deposit";
import { resolveDisplayTier, scoreAssessment } from "@/lib/scoring";
import PreviousStatus from "./PreviousStatus";
import ScheduleSessions from "./ScheduleSessions";
import ReadinessRadar from "./ReadinessRadar";
import ui from "./ui.module.css";

export default function DashboardClient() {
  const router = useRouter();
  const { draft, setDraft, ready } = useDraft();
  const [tab, setTab] = useState("client");
  const [deptIndex, setDeptIndex] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [customError, setCustomError] = useState("");
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState("");
  const [aiDraft, setAiDraft] = useState(null);
  const [aiError, setAiError] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [summaryForm, setSummaryForm] = useState({ overview: "", roles: [], ai_generated: false });
  const [summaryStatus, setSummaryStatus] = useState("");
  const [summaryMessage, setSummaryMessage] = useState("");
  const [summarizing, setSummarizing] = useState(false);
  const [summarySaving, setSummarySaving] = useState(false);
  const [depositing, setDepositing] = useState(false);
  const [depositError, setDepositError] = useState("");
  const [payment, setPayment] = useState(null);
  const [savedReview, setSavedReview] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState("");

  const scoring = useMemo(
    () =>
      scoreAssessment({
        roles: draft.roles,
        departments: draft.departments,
        departmentExperience: draft.departmentExperience || {},
      }),
    [draft],
  );
  const displayTier = resolveDisplayTier(scoring.recommendedTier, draft.premiumOverride);
  const copy = TIER_COPY[displayTier];
  const pathways = useMemo(() => buildPathways(draft), [draft]);
  const suggestedIds = useMemo(
    () => (catalog ? suggestedIdsFor(draft, scoring.recommendedTier, catalog) : new Set()),
    [catalog, draft, scoring.recommendedTier],
  );
  const orderedCatalog = useMemo(() => {
    return [...(catalog || [])].sort(
      (a, b) => Number(suggestedIds.has(b.id)) - Number(suggestedIds.has(a.id)),
    );
  }, [catalog, suggestedIds]);
  const selectedAddons = useMemo(
    () => (catalog ? buildSelectedAddons(draft, scoring.recommendedTier, catalog) : []),
    [catalog, draft, scoring.recommendedTier],
  );

  useEffect(() => {
    let cancelled = false;
    fetchAddonCatalog().then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setCatalogError(result.error);
        setCatalog([]);
        return;
      }
      setCatalogError("");
      setCatalog(withCatalogPrices(result.rows));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const quote = useMemo(() => buildQuote(displayTier, selectedAddons), [displayTier, selectedAddons]);
  const readiness = useMemo(() => allDepartmentReadiness(draft), [draft]);
  const selectedDept = readiness[deptIndex] || readiness[0];
  const checklist = useMemo(() => buildChecklist(draft, displayTier), [draft, displayTier]);
  const summary = useMemo(
    () => buildProposalSummary(draft, scoring, displayTier, copy, quote),
    [draft, scoring, displayTier, copy, quote],
  );

  useEffect(() => {
    if (!draft.assessmentId) {
      setPayment(null);
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) return;
    let cancelled = false;
    supabase
      .from("payments")
      .select("status, paid_at, amount_cents, currency")
      .eq("assessment_id", draft.assessmentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (!cancelled) setPayment(data?.[0] || null);
      });
    return () => {
      cancelled = true;
    };
  }, [draft.assessmentId]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !draft.assessmentId) {
      setSavedReview(null);
      return undefined;
    }
    let cancelled = false;
    supabase
      .from("assessments")
      .select("status, review_note")
      .eq("id", draft.assessmentId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (!error && data) {
          setSavedReview(data);
          return;
        }
        supabase
          .from("assessments")
          .select("status")
          .eq("id", draft.assessmentId)
          .maybeSingle()
          .then((fallback) => {
            if (!cancelled && fallback.data) setSavedReview(fallback.data);
          });
      });
    return () => {
      cancelled = true;
    };
  }, [draft.assessmentId, draft.status]);

  const savedSummaryKey = JSON.stringify(draft.aiSummary || null);
  const roleNameKey = (draft.roles || []).map((role) => role.name).join("|");
  useEffect(() => {
    setSummaryForm(formFromSummary(draft.aiSummary, (draft.roles || []).map((role) => role.name)));
    setSummaryStatus(draft.aiSummaryStatus || "");
  }, [draft.assessmentId, draft.aiSummary, draft.aiSummaryStatus, savedSummaryKey, roleNameKey]);

  function persist(next) {
    setDraft(next);
  }

  function toggleAddon(id, checked) {
    persist({
      ...draft,
      addonOverrides: { ...draft.addonOverrides, [id]: checked },
    });
  }

  function addCustomAddon() {
    const name = customName.trim();
    const price = Number(String(customPrice).replace(/[$,\s]/g, ""));
    if (!name) {
      setCustomError("Type an add-on name first.");
      return;
    }
    if (!Number.isInteger(price) || price <= 0) {
      setCustomError("Enter a price in whole dollars.");
      return;
    }
    const duplicate = (draft.customAddons || []).some((item) => item.name.trim().toLowerCase() === name.toLowerCase());
    if (duplicate) {
      setCustomError("That add-on is already on the list.");
      return;
    }
    setCustomError("");
    persist({
      ...draft,
      customAddons: [...(draft.customAddons || []), { id: `custom:${crypto.randomUUID()}`, name, price }],
    });
    setCustomName("");
    setCustomPrice("");
  }

  function removeCustomAddon(id) {
    const nextOverrides = { ...draft.addonOverrides };
    delete nextOverrides[id];
    persist({
      ...draft,
      addonOverrides: nextOverrides,
      customAddons: (draft.customAddons || []).filter((item) => item.id !== id),
    });
  }

  async function draftWithOpenRouter() {
    setDrafting(true);
    setAiError("");
    const supabase = getSupabaseClient();
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    if (!session?.access_token) {
      setDrafting(false);
      setAiError("Sign in again before drafting the training delivery plan.");
      return;
    }

    try {
      const response = await fetch("/api/proposal", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName: draft.companyName,
          industry: draft.industry,
          size: draft.size,
          departments: draft.departments,
          departmentExperience: draft.departmentExperience,
          roles: (draft.roles || []).map((role) => ({ name: role.name, department: role.department })),
          painPoints: draft.painPoints,
          desiredOutcomes: draft.desiredOutcomes,
          followupAnswers: (draft.followupAnswers || []).map((item) => ({
            question: item.question,
            answer: item.answer,
          })),
          tier: copy.name,
          score: scoring.total,
          quote: quote.totalLabel,
          pathways: pathways.map((item) => ({
            name: item.name,
            department: item.department,
            priority: item.priority,
            modules: item.modules,
          })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setAiError(data.error || "OpenRouter could not draft the training delivery plan.");
        return;
      }
      setAiDraft({ source: summary, text: data.summary || "" });
    } catch {
      setAiError("OpenRouter could not be reached.");
    } finally {
      setDrafting(false);
    }
  }

  function showSummaryResult(data, ok) {
    const safeErrors = new Set([
      "Sign in before drafting a summary.",
      "Sign in again before drafting a summary.",
      "Send the assessment id as JSON.",
      "Send a saved assessment id.",
      "That assessment is not on your account.",
      "Send the summary as overview and roles.",
      "The summary could not be saved.",
    ]);
    if (data?.summary) setSummaryForm(formFromSummary(data.summary, (draft.roles || []).map((role) => role.name)));
    if (ok && data?.status) {
      setSummaryStatus(data.status);
      persist({
        ...draft,
        aiSummary: data.summary,
        aiSummaryStatus: data.status,
        aiSummaryModel: data.model || "",
        aiSummaryUpdatedAt: data.updatedAt || "",
      });
    }
    const detail = data?.message || data?.error || "";
    const notes = [];
    if (data?.fallback) notes.push(SUMMARY_UNAVAILABLE);
    if (detail && detail !== SUMMARY_UNAVAILABLE && safeErrors.has(detail)) notes.push(detail);
    if (!ok && notes.length === 0) notes.push(SUMMARY_UNAVAILABLE);
    setSummaryMessage(notes.join(" "));
  }

  async function postSummary(body) {
    const supabase = getSupabaseClient();
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    if (!session?.access_token) return { ok: false, data: { error: "Sign in again before drafting a summary." } };
    try {
      const response = await fetch("/api/summary", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      return { ok: response.ok, data };
    } catch {
      return { ok: false, data: { fallback: true, message: SUMMARY_UNAVAILABLE } };
    }
  }

  async function draftSummaryWithAi() {
    setSummarizing(true);
    setSummaryMessage("");
    try {
      if (!draft.assessmentId) {
        setSummaryMessage("Send For Review first. The summary is drafted from what you saved.");
        return;
      }
      const result = await postSummary({ assessmentId: draft.assessmentId });
      showSummaryResult(result.data, result.ok);
    } finally {
      setSummarizing(false);
    }
  }

  async function saveSummary(action) {
    setSummarySaving(true);
    setSummaryMessage("");
    try {
      if (!draft.assessmentId) {
        setSummaryMessage("Send For Review first. The summary is drafted from what you saved.");
        return;
      }
      const result = await postSummary({ assessmentId: draft.assessmentId, action, summary: summaryForm });
      showSummaryResult(result.data, result.ok);
    } finally {
      setSummarySaving(false);
    }
  }

  async function confirmSend() {
    setSaving(true);
    setMessage("");
    const result = await saveAssessmentForReview({ draft, scoring, displayTier, pathways });
    setSaving(false);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    persist({
      ...draft,
      status: "sent_for_review",
      assessmentId: result.id || draft.assessmentId,
    });
    setModalOpen(false);
    const saved = result.updated
      ? "Updated your assessment. Your Mazbien consultant will check it. Nothing was billed."
      : "Sent for review. Your Mazbien consultant will check it. Nothing was billed.";
    setMessage(result.warning ? `${saved} ${result.warning}` : saved);
    router.push("/history");
  }

  async function collectDeposit() {
    setDepositing(true);
    setDepositError("");
    try {
      const supabase = getSupabaseClient();
      const session = supabase ? (await supabase.auth.getSession()).data.session : null;
      if (!session?.access_token) {
        setDepositError("Sign in again before paying your deposit.");
        return;
      }
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ assessmentId: draft.assessmentId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) {
        setDepositError(data.error || "Stripe could not start your deposit.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setDepositError("Stripe could not be reached.");
    } finally {
      setDepositing(false);
    }
  }

  async function exportAssessment() {
    setExportNotice("");
    if (!draft.assessmentId) {
      setExportNotice("Send For Review first. Then you can export this assessment.");
      return;
    }
    const supabase = getSupabaseClient();
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    if (!session?.access_token) {
      setExportNotice("Sign in again before exporting this assessment.");
      return;
    }
    setExporting(true);
    try {
      const response = await fetch(`/api/assessments/${draft.assessmentId}/export`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setExportNotice(data.error || "This assessment could not be exported.");
        return;
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = match?.[1] || "assessment.json";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportNotice("This assessment could not be exported.");
    } finally {
      setExporting(false);
    }
  }

  if (!ready) {
    return <p>Loading dashboard…</p>;
  }

  if (!intakeIsComplete(draft)) {
    return (
      <div className={ui.card}>
        <div className={ui.body}>
          <p>No answers yet. Tell us about your organization first. Follow-up questions are optional.</p>
          <button type="button" className={ui.btn} style={{ marginTop: "1rem" }} onClick={() => router.push("/intake")}>
            Tell us about your organization
          </button>
        </div>
      </div>
    );
  }

  const reviewStatus = savedReview?.status || draft.status;
  const assessmentSubmitted =
    Boolean(draft.assessmentId) &&
    (reviewStatus === "sent_for_review" || reviewStatus === "approved" || reviewStatus === "changes_requested");
  const assessmentApproved = Boolean(draft.assessmentId) && reviewStatus === "approved";

  return (
    <>
      <p className={ui.callout}>
        This is your draft recommendation. Send it for review and your Mazbien consultant will check it before it is final.
      </p>
      {clientFacingStatus(savedReview?.status || draft.status) ? (
        <div className={ui.callout}>
          {clientFacingStatus(savedReview?.status || draft.status)}
          {(savedReview?.status || draft.status) === "changes_requested" && savedReview?.review_note ? (
            <p style={{ marginTop: "0.45rem" }}>{savedReview.review_note}</p>
          ) : null}
        </div>
      ) : null}
      <div className={ui.tabs}>
        <button type="button" className={tab === "client" ? ui.tabOn : ui.tab} onClick={() => setTab("client")}>
          Your recommendation (draft)
        </button>
        <button type="button" className={tab === "delivery" ? ui.tabOn : ui.tab} onClick={() => setTab("delivery")}>
          Your training delivery plan
        </button>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "1rem" }}>
        <button type="button" className={ui.btnSecondary} disabled={exporting} onClick={exportAssessment}>
          {exporting ? "Exporting…" : "Export"}
        </button>
      </div>
      {exportNotice ? <div className={ui.callout}>{exportNotice}</div> : null}

      <PreviousStatus draft={draft} />
      {message ? <div className={ui.callout}>{message}</div> : null}

      {tab === "client" ? (
        <>
          <div className={ui.card} style={{ marginBottom: "1rem" }}>
            <div className={ui.header}>
              <div>
                <h3>
                  {copy.name} · {copy.title}
                </h3>
                <p style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                  {draft.companyName} · Your training need score {scoring.total} · recommended {scoring.copy.name}
                  {draft.premiumOverride ? " · Custom package flagged" : ""}
                </p>
              </div>
              <span className={ui.badge}>{quote.totalLabel}</span>
            </div>
            <div className={ui.body}>
              <p>{copy.tagline}</p>
              <p className={ui.hint} style={{ marginTop: "0.4rem" }}>
                {copy.duration}
              </p>
              <div style={{ marginTop: "1rem", display: "grid", gap: "0.45rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
                  <span>
                    {copy.name} base{draft.premiumOverride ? " · Custom package" : ""}
                  </span>
                  <span>{quote.baseLabel}</span>
                </div>
                {quote.lines.map((line) => (
                  <div key={line.id} style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
                    <span>{line.name}</span>
                    <span>+ {formatAddonPrice(line.price)}</span>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
                  <strong>Your estimated price</strong>
                  <strong>{quote.totalLabel}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className={ui.card} style={{ marginBottom: "1rem" }}>
            <div className={ui.header}>
              <h3>Recommendation summary</h3>
              {summaryStatus === "draft" || summaryStatus === "approved" ? (
                <span className={ui.badge}>{summaryStatus === "approved" ? "Final" : "Draft"}</span>
              ) : null}
            </div>
            <div className={ui.body}>
              <p className={ui.hint}>Your package, your training need score, and your price stay as calculated. Edits here do not change them.</p>
              <label className={ui.label} style={{ display: "block", marginTop: "0.85rem" }}>
                Overview
                <textarea
                  className={ui.textarea}
                  style={{ marginTop: "0.4rem" }}
                  value={summaryForm.overview}
                  onChange={(event) =>
                    setSummaryForm((current) => ({ ...current, overview: event.target.value, ai_generated: false }))
                  }
                />
              </label>
              {summaryForm.roles.map((item, index) => (
                <label key={`${item.role}-${index}`} className={ui.label} style={{ display: "block", marginTop: "0.75rem" }}>
                  {item.role || "Role"}
                  <textarea
                    className={ui.textarea}
                    style={{ marginTop: "0.4rem" }}
                    value={item.why}
                    onChange={(event) => {
                      const why = event.target.value;
                      setSummaryForm((current) => ({
                        ...current,
                        ai_generated: false,
                        roles: current.roles.map((role, roleIndex) => (roleIndex === index ? { ...role, why } : role)),
                      }));
                    }}
                  />
                </label>
              ))}
              {summaryMessage ? (
                <p className={ui.error} style={{ marginTop: "0.75rem" }}>
                  {summaryMessage}
                </p>
              ) : null}
              <p className={`${ui.hint} ${ui.dataNote}`}>
                Draft summary with AI sends the company name, industry, size, departments with AI experience levels,
                roles (name, department, priority), tier, score, price text and add-on names.
              </p>
            </div>
            <div className={ui.footer}>
              <span className={ui.hint}>Uses what you saved. Mark summary final keeps this text.</span>
              <button type="button" className={ui.btnSecondary} disabled={summarizing || summarySaving} onClick={draftSummaryWithAi}>
                {summarizing ? "Drafting…" : "Draft summary with AI"}
              </button>
              <button type="button" className={ui.btnSecondary} disabled={summarizing || summarySaving} onClick={() => saveSummary("save")}>
                {summarySaving ? "Saving…" : "Save draft"}
              </button>
              <button type="button" className={ui.btn} disabled={summarizing || summarySaving} onClick={() => saveSummary("approve")}>
                Mark summary final
              </button>
            </div>
          </div>

          <div className={ui.card} style={{ marginBottom: "1rem" }}>
            <div className={ui.header}>
              <h3>Pay your deposit (test mode)</h3>
            </div>
            <div className={ui.body}>
              {assessmentApproved ? (
                <>
                  <p className={ui.hint}>
                    {depositStatusLabel(payment?.status) ||
                      "Deposit not paid yet. Your package, training need score, and price stay as calculated."}
                  </p>
                  {depositError ? (
                    <p className={ui.error} style={{ marginTop: "0.75rem" }}>
                      {depositError}
                    </p>
                  ) : null}
                </>
              ) : assessmentSubmitted ? (
                <p className={ui.hint}>You can pay a deposit after Mazbien approves this assessment.</p>
              ) : (
                <p className={ui.hint}>You can pay after you send this for review.</p>
              )}
            </div>
            {assessmentApproved && payment?.status !== "paid" ? (
              <div className={ui.footer} style={{ flexDirection: "column", alignItems: "flex-start" }}>
                <button type="button" className={ui.btnSecondary} disabled={depositing} onClick={collectDeposit}>
                  {depositing ? "Opening Stripe…" : "Pay deposit"}
                </button>
                <span className={ui.hint}>
                  Demo payment. Use the test card 4242 4242 4242 4242. No real money moves.
                </span>
                <span className={ui.hint}>Card details are entered on Stripe and never stored by Mazbien.</span>
              </div>
            ) : assessmentSubmitted ? (
              <div className={ui.footer} style={{ flexDirection: "column", alignItems: "flex-start" }}>
                <button type="button" className={ui.btnSecondary} disabled>
                  Pay deposit
                </button>
                <span className={ui.hint}>
                  Demo payment. Use the test card 4242 4242 4242 4242. No real money moves.
                </span>
                <span className={ui.hint}>Card details are entered on Stripe and never stored by Mazbien.</span>
              </div>
            ) : null}
          </div>

          {assessmentApproved ? (
            <ScheduleSessions
              assessmentId={draft.assessmentId}
              modules={[...new Set(pathways.flatMap((pathway) => pathway.modules))]}
            />
          ) : assessmentSubmitted ? (
            <div className={ui.card} style={{ marginBottom: "1rem" }}>
              <div className={ui.header}>
                <h3>Book your training sessions</h3>
              </div>
              <div className={ui.body}>
                <p className={ui.hint}>You can book training after Mazbien approves this assessment.</p>
              </div>
            </div>
          ) : null}

          <div className={ui.grid2} style={{ marginBottom: "1rem" }}>
            <div className={ui.card}>
              <div className={ui.header}>
                <h3>Your team's AI readiness</h3>
                <select
                  className={ui.select}
                  style={{ width: "auto" }}
                  value={String(deptIndex)}
                  onChange={(event) => setDeptIndex(Number(event.target.value))}
                >
                  {readiness.map((item, index) => (
                    <option key={item.department} value={index}>
                      {item.department}
                    </option>
                  ))}
                </select>
              </div>
              <div className={ui.body}>
                {selectedDept ? (
                  <>
                    <ReadinessRadar axes={selectedDept.axes} />
                    <p className={ui.hint}>Higher on this chart means more ready.</p>
                  </>
                ) : (
                  <p>Choose your departments first.</p>
                )}
              </div>
            </div>
            <div className={ui.card}>
              <div className={ui.header}>
                <h3>How your package was chosen</h3>
              </div>
              <div className={ui.body} style={{ padding: 0 }}>
                <table className={ui.table}>
                  <thead>
                    <tr>
                      <th>Input</th>
                      <th>Value</th>
                      <th>Rule</th>
                      <th>Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scoring.breakdown.map((row) => (
                      <tr key={row.input}>
                        <td>{row.input}</td>
                        <td>{row.value}</td>
                        <td>{row.rule}</td>
                        <td>{row.points}</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={3}>
                        <strong>Your training need score · Silver ≥ {scoring.thresholds.silver}, Gold ≥ {scoring.thresholds.gold}</strong>
                      </td>
                      <td>
                        <strong>{scoring.total}</strong>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p className={ui.hint} style={{ padding: "0.75rem 1rem 0" }}>
                  A higher score means more training would help.
                </p>
                <p className={ui.hint} style={{ padding: "0.75rem 1rem" }}>
                  Need a custom package? Flag it and your Mazbien consultant will scope it with you.
                </p>
              </div>
            </div>
          </div>

          <div className={ui.card} style={{ marginBottom: "1rem" }}>
            <div className={ui.header}>
              <h3>Recommended training for each role</h3>
            </div>
            <div className={ui.body}>
              {pathways.map((pathway) => (
                <div key={`${pathway.department}-${pathway.name}`} style={{ marginBottom: "1rem" }}>
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "0.35rem" }}>
                    <strong>{pathway.name}</strong>
                    <span className={ui.hint}>{pathway.department}</span>
                    <span className={`${ui.badge} ${ui[pathway.priority.toLowerCase()]}`}>{pathway.priority}</span>
                  </div>
                  <ul style={{ marginLeft: "1.1rem", fontSize: "0.88rem" }}>
                    {pathway.modules.map((moduleName) => (
                      <li key={moduleName}>{moduleName}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className={ui.card} style={{ marginBottom: "1rem" }}>
            <div className={ui.header}>
              <h3>Optional extras (the price updates as you choose)</h3>
              <span className={ui.badge}>{selectedAddons.length} selected</span>
            </div>
            <div className={ui.body}>
              <p className={ui.hint} style={{ marginBottom: "0.9rem" }}>
                Suggested extras start checked. Each one you choose is added to the price. Send For Review saves the same total.
              </p>
              {catalogError ? <p className={ui.hint}>{catalogError}</p> : null}
              {catalog === null ? <p className={ui.hint}>Loading optional extras…</p> : null}
              {orderedCatalog.map((addon) => {
                const suggested = suggestedIds.has(addon.id);
                return (
                  <label key={addon.id} style={{ display: "flex", gap: "0.55rem", alignItems: "flex-start", marginBottom: "0.85rem" }}>
                    <input
                      type="checkbox"
                      checked={isCatalogAddonSelected(draft, addon.id, suggestedIds)}
                      onChange={(event) => toggleAddon(addon.id, event.target.checked)}
                      style={{ marginTop: "0.2rem" }}
                    />
                    <span>
                      <strong>{addon.name}</strong>{" "}
                      <span className={ui.badge}>{formatAddonPrice(addon.price)}</span>{" "}
                      {suggested ? <span className={ui.badge}>Suggested</span> : null}
                      <div className={ui.hint}>{addon.detail}</div>
                      {suggested ? <div className={ui.hint}>{addon.why}</div> : null}
                    </span>
                  </label>
                );
              })}
              {(draft.customAddons || []).map((addon) => (
                <div key={addon.id} style={{ display: "flex", gap: "0.55rem", alignItems: "flex-start", marginBottom: "0.85rem" }}>
                  <input
                    type="checkbox"
                    checked={isCustomAddonSelected(draft, addon.id)}
                    onChange={(event) => toggleAddon(addon.id, event.target.checked)}
                    style={{ marginTop: "0.2rem" }}
                  />
                  <span style={{ flex: 1 }}>
                    <strong>{addon.name}</strong> <span className={ui.badge}>{formatAddonPrice(addon.price)}</span>{" "}
                    <span className={ui.badge}>Custom</span>
                    <div className={ui.hint}>Added for your team.</div>
                  </span>
                  <button type="button" className={ui.btnSecondary} onClick={() => removeCustomAddon(addon.id)}>
                    Remove
                  </button>
                </div>
              ))}
              <div className={ui.field} style={{ marginBottom: 0, marginTop: "0.4rem" }}>
                <label className={ui.label} htmlFor="custom-addon">
                  Add custom add-on
                </label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    id="custom-addon"
                    className={ui.input}
                    value={customName}
                    onChange={(event) => setCustomName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addCustomAddon();
                      }
                    }}
                    placeholder="On-site kickoff workshop"
                  />
                  <input
                    className={ui.input}
                    value={customPrice}
                    onChange={(event) => setCustomPrice(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addCustomAddon();
                      }
                    }}
                    inputMode="numeric"
                    placeholder="Price"
                    aria-label="Custom add-on price"
                    style={{ maxWidth: "8rem" }}
                  />
                  <button type="button" className={ui.btnSecondary} onClick={addCustomAddon}>
                    Add
                  </button>
                </div>
                {customError ? <span className={ui.error}>{customError}</span> : null}
              </div>
            </div>
          </div>

          <div className={ui.card}>
            <div className={ui.header}>
              <h3>Notes for your Mazbien consultant (optional)</h3>
            </div>
            <div className={ui.body}>
              <label className={ui.field}>
                <span className={ui.label}>
                  <input
                    type="checkbox"
                    checked={draft.premiumOverride}
                    onChange={(event) => persist({ ...draft, premiumOverride: event.target.checked })}
                  />{" "}
                  Flag a custom package
                </span>
                <span className={ui.hint}>Does not change your training need score.</span>
              </label>
              <div className={ui.field}>
                <label className={ui.label} htmlFor="notes">
                  Notes for your Mazbien consultant (optional)
                </label>
                <textarea
                  id="notes"
                  className={ui.textarea}
                  value={draft.consultantNotes}
                  onChange={(event) => persist({ ...draft, consultantNotes: event.target.value })}
                  placeholder="Anything you want your Mazbien consultant to know."
                />
              </div>
            </div>
            <div className={ui.footer}>
              <span className={ui.hint}>
                Send For Review saves this assessment. Your Mazbien consultant will check it. You can then pay a
                test-mode deposit. Nothing is emailed.
              </span>
              <button type="button" className={ui.btnBrass} disabled={catalog === null} onClick={() => setModalOpen(true)}>
                Send For Review
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className={ui.card} style={{ marginBottom: "1rem" }}>
            <div className={ui.header}>
              <h3>Your training, in priority order</h3>
            </div>
            <div className={ui.body}>
              {["High", "Medium", "Low"].map((priority) => (
                <div key={priority} style={{ marginBottom: "1rem" }}>
                  <strong>{priority} priority</strong>
                  <ul style={{ marginLeft: "1.1rem", marginTop: "0.35rem" }}>
                    {pathways
                      .filter((item) => item.priority === priority)
                      .flatMap((item) =>
                        item.modules.map((moduleName) => (
                          <li key={`${item.name}-${moduleName}`}>
                            {item.name}: {moduleName}
                          </li>
                        )),
                      )}
                    {pathways.filter((item) => item.priority === priority).length === 0 ? (
                      <li className={ui.hint}>None</li>
                    ) : null}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className={ui.card} style={{ marginBottom: "1rem" }}>
            <div className={ui.header}>
              <h3>Summary of your plan</h3>
            </div>
            <div className={ui.body}>
              <p>{summary}</p>
              {aiDraft?.source === summary && aiDraft.text ? (
                <>
                  <p className={ui.hint} style={{ marginTop: "1rem" }}>
                    Draft written for your organization. Your training need score and package stay as calculated.
                  </p>
                  <p>{aiDraft.text}</p>
                </>
              ) : null}
              {aiError ? (
                <p className={ui.hint} style={{ marginTop: "0.75rem" }}>
                  {aiError}
                </p>
              ) : null}
              <p className={`${ui.hint} ${ui.dataNote}`}>
                This also sends pain points, desired outcomes and follow-up answers.
              </p>
            </div>
            <div className={ui.footer}>
              <span className={ui.hint}>Uses what you have entered. This draft is not saved on the assessment.</span>
              <button type="button" className={ui.btnSecondary} disabled={drafting} onClick={draftWithOpenRouter}>
                {drafting ? "Drafting…" : "Draft with OpenRouter"}
              </button>
            </div>
          </div>
          <div className={ui.card}>
            <div className={ui.header}>
              <h3>Before training starts: your checklist</h3>
            </div>
            <div className={ui.body}>
              {checklist.map((item) => (
                <label key={item} style={{ display: "flex", gap: "0.5rem", marginBottom: "0.65rem" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(draft.checklist[item])}
                    onChange={(event) =>
                      persist({
                        ...draft,
                        checklist: { ...draft.checklist, [item]: event.target.checked },
                      })
                    }
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
            <div className={ui.footer}>
              <span className={ui.hint}>Your Mazbien consultant will check it.</span>
              <button type="button" className={ui.btnSecondary} onClick={() => router.push("/followup")}>
                Edit your follow-up answers
              </button>
              <button type="button" className={ui.btnBrass} disabled={catalog === null} onClick={() => setModalOpen(true)}>
                Send For Review
              </button>
            </div>
          </div>
        </>
      )}

      {modalOpen ? (
        <div className={ui.modalBack}>
          <div className={ui.modal}>
            <div className={ui.header}>
              <h3>Confirm Send For Review</h3>
              <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <div className={ui.body}>
              <div className={ui.callout}>
                Your Mazbien consultant will check it. This does not charge you or email anyone.
              </div>
              <p>
                <strong>Your organization:</strong> {draft.companyName}
              </p>
              <p>
                <strong>Package tier:</strong> {copy.name} — {copy.title}
              </p>
              <p>
                <strong>Roles:</strong> {draft.roles.length}
              </p>
              <p>
                <strong>Your estimated price:</strong> {quote.totalLabel}
              </p>
              {quote.lines.map((line) => (
                <p key={line.id}>
                  {line.name}: + {formatAddonPrice(line.price)}
                </p>
              ))}
              <p>
                <strong>Optional extras:</strong>{" "}
                {selectedAddons.length ? selectedAddons.map((item) => item.name).join(", ") : "None selected"}
              </p>
            </div>
            <div className={ui.footer}>
              <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className={ui.btn} disabled={saving} onClick={confirmSend}>
                {saving ? "Saving..." : "Send For Review"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
