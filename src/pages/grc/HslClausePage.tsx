// src/pages/grc/HslClausePage.tsx
// Dedicated interactive views for HLS Clauses 04–10, Document Repository, Audit Management & Reports
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { ArrowLeft, Download, PlusCircle, CheckCircle2, RefreshCw } from "lucide-react";

interface HslClausePageProps {
  section:
    | "clause-04"
    | "clause-05"
    | "clause-06"
    | "clause-07"
    | "clause-08"
    | "clause-09"
    | "clause-10"
    | "documents"
    | "audits"
    | "reports";
}

const SECTION_META: Record<HslClausePageProps["section"], { title: string; subtitle: string; reportName: string }> = {
  "clause-04": { title: "Clause 04 – Context of the Organisation", subtitle: "Internal/external issues, interested parties, scope & climate-change relevance linked to MCA/NIC classification", reportName: "Organisational Context Report" },
  "clause-05": { title: "Clause 05 – Leadership", subtitle: "Top management commitment, CCO/FCO assignments, authority matrix & policy approval workflows", reportName: "Leadership and Governance Report" },
  "clause-06": { title: "Clause 06 – Planning", subtitle: "Compliance & financial objectives, action plans, change planning & integrated Risk Register", reportName: "Compliance Risk and Planning Report" },
  "clause-07": { title: "Clause 07 – Support", subtitle: "Employee competency, training programmes, awareness & version-controlled documentation", reportName: "Support and Documentation Report" },
  "clause-08": { title: "Clause 08 – Operation", subtitle: "Integrated execution register across CCO Regulatory, FCO GST/Tax/MCA & Industry-Specific obligations", reportName: "Operational Compliance Register" },
  "clause-09": { title: "Clause 09 – Performance Evaluation", subtitle: "CCO & FCO performance KPIs, internal audit execution & Management Review", reportName: "HLS Performance Evaluation Report" },
  "clause-10": { title: "Clause 10 – Improvement", subtitle: "Non-conformity registration, root cause analysis, CAPA linkage & continual improvement", reportName: "Continual Improvement Report" },
  documents: { title: "HLS Document Repository", subtitle: "Centralized clause-mapped policies, SOPs, and evidence artifacts (PDF, DOCX, XLSX, Images)", reportName: "HLS Document Repository Report" },
  audits: { title: "HLS Audit Management", subtitle: "Clause-wise internal audits, statutory audits, scores & findings", reportName: "HLS Audit Management Report" },
  reports: { title: "HLS Compliance Reports", subtitle: "Download clause-by-clause Management System reports grounded in live organizational data", reportName: "HLS Consolidated Compliance Report" },
};

export default function HslClausePage({ section }: HslClausePageProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Interactive form states
  const [contextForm, setContextForm] = useState({
    internalIssues: "",
    externalIssues: "",
    interestedParties: "",
    stakeholderExpectations: "",
    scopeStatement: "",
    businessProcesses: "",
    climateChangeRelevant: false,
    climateChangeNotes: "",
  });
  const [leadershipForm, setLeadershipForm] = useState({
    commitmentStatement: "",
    ccoAssigned: "",
    fcoAssigned: "",
    departmentOwners: "",
    authorityMatrix: "",
  });
  const [objForm, setObjForm] = useState({ title: "", owner: "CCO", deadline: "" });
  const [trainForm, setTrainForm] = useState({ programme: "", department: "All", completionRate: "0%" });
  const [docForm, setDocForm] = useState({ title: "", clauseNumber: "07", docType: "Policy / SOP", fileFormat: "PDF", version: "v1.0" });
  const [auditForm, setAuditForm] = useState({ auditTitle: "", clauseNumber: "09", auditorName: "", score: "90", findingsCount: "0" });
  const [mrmForm, setMrmForm] = useState({ reviewPeriod: "Q4 2026", chairperson: "CEO / Board", decisionsSummary: "" });
  const [impForm, setImpForm] = useState({ findingTitle: "", rootCause: "", correctiveAction: "", preventiveAction: "" });

  const meta = SECTION_META[section];

  useEffect(() => {
    document.title = `${meta.title} | GOVENICS HLS Core`;
  }, [meta.title]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/hsl-core", { credentials: "include" });
      if (res.ok) {
        const j = await res.json();
        if (j.success) {
          setData(j);
          if (j.hlsState?.context) setContextForm((prev) => ({ ...prev, ...j.hlsState.context }));
          if (j.hlsState?.leadership) setLeadershipForm((prev) => ({ ...prev, ...j.hlsState.leadership }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const submitAction = async (action: string, payload: any, msg: string) => {
    const res = await fetch("/api/grc/hsl-core", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    if (res.ok) {
      setToast(msg);
      setTimeout(() => setToast(null), 3000);
      await loadData();
    }
  };

  const downloadCsvReport = (reportTitle: string) => {
    const obligations = data?.crossLinks?.obligations || [];
    const rows = obligations.map(
      (o: any) => `"${reportTitle}","${o.ruleId}","${o.title}","${o.legislation}","${o.priority}","${o.status}","${o.deadline}"`
    );
    const csv = ["Report,ID,Requirement,Legislation,Priority,Status,Deadline", ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hlsState = data?.hlsState || {};
  const cross = data?.crossLinks || {};
  const company = cross.company || {};
  const cls = cross.classification?.classification || null;

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <Link to="/grc/hsl-core" className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-200 hover:text-white mb-1">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to HLS Overview</span>
              </Link>
              <h1 className="text-2xl font-black font-heading">{meta.title}</h1>
              <p className="text-xs text-blue-100 mt-0.5">{meta.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => downloadCsvReport(meta.reportName)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#0C2D9C] text-xs font-bold hover:bg-blue-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export {meta.reportName}</span>
              </button>
              <button
                onClick={loadData}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {toast && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{toast}</span>
            </div>
          )}

          {/* CLAUSE 04: CONTEXT OF ORGANISATION */}
          {section === "clause-04" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div><span className="text-slate-400 block">Organisation</span><strong>{company.companyName || "Registered Entity"}</strong></div>
                <div><span className="text-slate-400 block">Industry &amp; Sub-Industry</span><strong>{company.industrySector || "—"} {company.subIndustry ? `(${company.subIndustry})` : ""}</strong></div>
                <div><span className="text-slate-400 block">MCA &amp; NIC Mapping</span><strong>{cls ? `${cls.primaryMapping?.mcaCategoryCode} / NIC ${cls.primaryMapping?.nic2025Code}` : "Link via Industry Classification"}</strong></div>
                <div><span className="text-slate-400 block">Location &amp; Size</span><strong>{[company.city, company.state, company.country].filter(Boolean).join(", ") || "India"} · {company.companySize || "Enterprise"}</strong></div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">Organisational Context &amp; Climate-Change Assessment</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <textarea rows={2} placeholder="Internal organisational issues..." value={contextForm.internalIssues} onChange={(e) => setContextForm({ ...contextForm, internalIssues: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <textarea rows={2} placeholder="External organisational issues (regulatory, market, environmental)..." value={contextForm.externalIssues} onChange={(e) => setContextForm({ ...contextForm, externalIssues: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" placeholder="Interested parties (Regulators, Customers, Employees, Investors)..." value={contextForm.interestedParties} onChange={(e) => setContextForm({ ...contextForm, interestedParties: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" placeholder="Stakeholder expectations..." value={contextForm.stakeholderExpectations} onChange={(e) => setContextForm({ ...contextForm, stakeholderExpectations: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" placeholder="Management system scope statement..." value={contextForm.scopeStatement} onChange={(e) => setContextForm({ ...contextForm, scopeStatement: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" placeholder="Core business processes..." value={contextForm.businessProcesses} onChange={(e) => setContextForm({ ...contextForm, businessProcesses: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                </div>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 pt-1">
                  <input type="checkbox" checked={contextForm.climateChangeRelevant} onChange={(e) => setContextForm({ ...contextForm, climateChangeRelevant: e.target.checked })} />
                  <span>Climate-change issues are relevant to our Management System (ISO Amd 1:2024)</span>
                </label>
                {contextForm.climateChangeRelevant && (
                  <input type="text" placeholder="Climate-change relevance & environmental obligations notes..." value={contextForm.climateChangeNotes} onChange={(e) => setContextForm({ ...contextForm, climateChangeNotes: e.target.value })} className="w-full p-2.5 text-xs border border-slate-200 rounded-xl" />
                )}
                <button onClick={() => submitAction("saveContext", contextForm, "Clause 04 Organisational Context saved.")} className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                  Save Context Assessment
                </button>
              </div>
            </div>
          )}

          {/* CLAUSE 05: LEADERSHIP */}
          {section === "clause-05" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">Leadership Commitment, Role Assignments &amp; Authority Matrix</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input type="text" placeholder="Top management commitment statement..." value={leadershipForm.commitmentStatement} onChange={(e) => setLeadershipForm({ ...leadershipForm, commitmentStatement: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl md:col-span-2" />
                  <input type="text" placeholder="Assigned CCO (Chief Compliance Officer)..." value={leadershipForm.ccoAssigned} onChange={(e) => setLeadershipForm({ ...leadershipForm, ccoAssigned: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" placeholder="Assigned FCO (Financial Compliance Officer)..." value={leadershipForm.fcoAssigned} onChange={(e) => setLeadershipForm({ ...leadershipForm, fcoAssigned: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" placeholder="Departmental compliance owners..." value={leadershipForm.departmentOwners} onChange={(e) => setLeadershipForm({ ...leadershipForm, departmentOwners: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" placeholder="Authority & approval hierarchy..." value={leadershipForm.authorityMatrix} onChange={(e) => setLeadershipForm({ ...leadershipForm, authorityMatrix: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => submitAction("saveLeadership", leadershipForm, "Leadership & Governance matrix saved.")} className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                    Save Leadership Matrix
                  </button>
                  <button onClick={() => submitAction("approvePolicy", { policyName: "Compliance Policy", decision: "Approved" }, "Compliance Policy approved.")} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                    Approve Compliance Policy ({hlsState.leadership?.compliancePolicyStatus || "Draft"})
                  </button>
                  <button onClick={() => submitAction("approvePolicy", { policyName: "Financial Compliance Policy", decision: "Approved" }, "Financial Compliance Policy approved.")} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
                    Approve Financial Policy ({hlsState.leadership?.financialPolicyStatus || "Draft"})
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CLAUSE 06: PLANNING */}
          {section === "clause-06" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">Compliance &amp; Financial Objectives</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" placeholder="Objective / Action Plan..." value={objForm.title} onChange={(e) => setObjForm({ ...objForm, title: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" placeholder="Owner (CCO / FCO)" value={objForm.owner} onChange={(e) => setObjForm({ ...objForm, owner: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="date" value={objForm.deadline} onChange={(e) => setObjForm({ ...objForm, deadline: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                </div>
                <button
                  onClick={() => objForm.title && submitAction("addObjective", objForm, "Objective added to Clause 06.")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Add Objective</span>
                </button>
                <div className="space-y-2 pt-2">
                  {(hlsState.planning?.objectives || []).map((o: any) => (
                    <div key={o.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                      <span className="font-bold">{o.title}</span>
                      <span>Owner: {o.owner} · Due: {o.deadline || "Ongoing"}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
                <h3 className="text-sm font-black text-[#0C1B3A]">Connected CCO Risk Register ({(cross.ccoStore?.risks || []).length})</h3>
                {(cross.ccoStore?.risks || []).map((r: any) => (
                  <div key={r.riskId} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                    <span className="font-bold">{r.description}</span>
                    <span>Inherent Score: {r.inherentScore} · Status: {r.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CLAUSE 07: SUPPORT */}
          {section === "clause-07" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">Competency, Training &amp; Awareness Programmes</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input type="text" placeholder="Training / Awareness Programme..." value={trainForm.programme} onChange={(e) => setTrainForm({ ...trainForm, programme: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <input type="text" placeholder="Department..." value={trainForm.department} onChange={(e) => setTrainForm({ ...trainForm, department: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <input type="text" placeholder="Completion % (e.g., 85%)" value={trainForm.completionRate} onChange={(e) => setTrainForm({ ...trainForm, completionRate: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
              </div>
              <button
                onClick={() => trainForm.programme && submitAction("addTraining", trainForm, "Training record saved.")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Log Training Programme</span>
              </button>
              <div className="space-y-2">
                {(hlsState.support?.trainings || []).map((t: any) => (
                  <div key={t.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                    <span className="font-bold">{t.programme} ({t.department})</span>
                    <span className="font-bold text-[#0C2D9C]">{t.completionRate}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CLAUSE 08: OPERATION */}
          {section === "clause-08" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">A. CCO Operational Regulatory Register ({(cross.obligations || []).length})</h2>
                <div className="overflow-x-auto max-h-96 border border-slate-200 rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr><th className="p-3">Obligation</th><th className="p-3">Legislation</th><th className="p-3">Deadline</th><th className="p-3">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(cross.obligations || []).map((o: any) => (
                        <tr key={o.ruleId}>
                          <td className="p-3 font-bold text-slate-900">{o.title}</td>
                          <td className="p-3 text-slate-600">{o.legislation}</td>
                          <td className="p-3 text-slate-700">{o.deadline}</td>
                          <td className="p-3 font-bold text-[#0C2D9C]">{o.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">
                  B. FCO Financial Operations (GST: {(cross.fcoStore?.gstReturns || []).length} · Tax: {(cross.fcoStore?.taxRecords || []).length} · MCA: {(cross.fcoStore?.mcaFilings || []).length})
                </h2>
                <Link to="/grc/fco" className="inline-block text-xs font-bold text-[#2563EB] hover:underline">
                  Manage GST, Income Tax, MCA &amp; Controls in FCO Workspace →
                </Link>
              </div>
            </div>
          )}

          {/* CLAUSE 09: PERFORMANCE EVALUATION */}
          {section === "clause-09" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">Management Review &amp; Performance Evaluation</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input type="text" placeholder="Review Period (e.g., Q4 2026)" value={mrmForm.reviewPeriod} onChange={(e) => setMrmForm({ ...mrmForm, reviewPeriod: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <input type="text" placeholder="Chairperson" value={mrmForm.chairperson} onChange={(e) => setMrmForm({ ...mrmForm, chairperson: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <input type="text" placeholder="Decisions & effectiveness summary..." value={mrmForm.decisionsSummary} onChange={(e) => setMrmForm({ ...mrmForm, decisionsSummary: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
              </div>
              <button
                onClick={() => mrmForm.decisionsSummary && submitAction("addManagementReview", mrmForm, "Management Review recorded.")}
                className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
              >
                Log Management Review
              </button>
              <div className="space-y-2">
                {(hlsState.managementReviews || []).map((m: any) => (
                  <div key={m.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                    <span className="font-bold">{m.reviewPeriod} ({m.chairperson}) — {m.decisionsSummary}</span>
                    <span className="font-bold text-emerald-700">{m.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CLAUSE 10: IMPROVEMENT */}
          {section === "clause-10" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">Non-Conformity, Root Cause &amp; Continual Improvement</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Finding / Non-conformity title..." value={impForm.findingTitle} onChange={(e) => setImpForm({ ...impForm, findingTitle: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <input type="text" placeholder="Root cause analysis..." value={impForm.rootCause} onChange={(e) => setImpForm({ ...impForm, rootCause: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <input type="text" placeholder="Corrective action..." value={impForm.correctiveAction} onChange={(e) => setImpForm({ ...impForm, correctiveAction: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <input type="text" placeholder="Preventive action..." value={impForm.preventiveAction} onChange={(e) => setImpForm({ ...impForm, preventiveAction: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
              </div>
              <button
                onClick={() => impForm.findingTitle && submitAction("addImprovement", impForm, "Improvement record logged.")}
                className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
              >
                Log Improvement &amp; CAPA
              </button>
              <div className="space-y-2">
                {(hlsState.improvements || []).map((im: any) => (
                  <div key={im.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                    <span className="font-bold">{im.findingTitle} (RCA: {im.rootCause})</span>
                    <span className="font-bold text-[#0C2D9C]">{im.stage}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HLS DOCUMENT REPOSITORY */}
          {section === "documents" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">HLS Controlled Documents &amp; Evidence (PDF, DOCX, XLSX, Images)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input type="text" placeholder="Document / Evidence title..." value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <select value={docForm.clauseNumber} onChange={(e) => setDocForm({ ...docForm, clauseNumber: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl bg-white">
                  {["04", "05", "06", "07", "08", "09", "10"].map((c) => <option key={c} value={c}>Clause {c}</option>)}
                </select>
                <select value={docForm.fileFormat} onChange={(e) => setDocForm({ ...docForm, fileFormat: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl bg-white">
                  {["PDF", "DOCX", "XLSX", "PNG/JPG"].map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <button
                  onClick={() => docForm.title && submitAction("addDocument", docForm, "Document registered in HLS Repository.")}
                  className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  Register Document
                </button>
              </div>
              <div className="space-y-2">
                {(hlsState.documents || []).map((d: any) => (
                  <div key={d.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                    <span className="font-bold">Clause {d.clauseNumber} · {d.title} ({d.fileFormat})</span>
                    <span className="text-slate-500">{d.version} · {d.uploadedBy}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HLS AUDIT MANAGEMENT */}
          {section === "audits" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">Clause-Based HLS Audit Management</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input type="text" placeholder="Audit title..." value={auditForm.auditTitle} onChange={(e) => setAuditForm({ ...auditForm, auditTitle: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <select value={auditForm.clauseNumber} onChange={(e) => setAuditForm({ ...auditForm, clauseNumber: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl bg-white">
                  {["04", "05", "06", "07", "08", "09", "10"].map((c) => <option key={c} value={c}>Clause {c}</option>)}
                </select>
                <input type="text" placeholder="Lead Auditor..." value={auditForm.auditorName} onChange={(e) => setAuditForm({ ...auditForm, auditorName: e.target.value })} className="p-2.5 text-xs border border-slate-200 rounded-xl" />
                <button
                  onClick={() => auditForm.auditTitle && submitAction("addAudit", auditForm, "HLS Audit scheduled.")}
                  className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  Schedule HLS Audit
                </button>
              </div>
              <div className="space-y-2">
                {(hlsState.audits || []).map((a: any) => (
                  <div key={a.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                    <span className="font-bold">Clause {a.clauseNumber} · {a.auditTitle}</span>
                    <span className="font-bold text-[#0C2D9C]">{a.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HLS COMPLIANCE REPORTS */}
          {section === "reports" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.values(SECTION_META).slice(0, 7).map((m) => (
                <div key={m.reportName} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-black text-[#0C1B3A]">{m.reportName}</h3>
                    <p className="text-xs text-slate-500 mt-1">{m.subtitle}</p>
                  </div>
                  <button
                    onClick={() => downloadCsvReport(m.reportName)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold hover:bg-blue-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
