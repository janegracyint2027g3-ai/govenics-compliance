// src/components/hls/HlsDocumentAuditReports.tsx
// Enhanced HLS Document Repository, HLS Audit Management & 10 HLS Compliance Reports
import { useState } from "react";
import { Download, PlusCircle, FileText, ShieldCheck, AlertTriangle, CheckCircle2, Info } from "lucide-react";

interface Props {
  section: "documents" | "audits" | "reports";
  data: any;
  submitAction: (action: string, payload: any, msg: string) => Promise<void>;
}

const TEN_REPORTS = [
  { id: "iso-standard-impl", title: "ISO Standard Implementation Report", desc: "Per-standard internal implementation progress, edition, and external certification distinction." },
  { id: "clause-progress", title: "Clause-Wise Progress Report", desc: "Implementation breakdown across Harmonized Structure Clauses 04–10." },
  { id: "requirement-status", title: "Requirement-Wise Status Report", desc: "Detailed subclause status, assigned owners, target dates, N/A justifications, and review status." },
  { id: "internal-audit", title: "Internal Audit Report", desc: "Annual audit programme, completed audits, scores, observations, and nonconformity classifications." },
  { id: "nonconformity", title: "Nonconformity Report", desc: "All Major/Minor nonconformities across Clauses 04–10 and audit findings." },
  { id: "corrective-action", title: "Corrective Action (CAPA) Report", desc: "Root cause analyses, corrective actions, effectiveness verification, and CAPA closure status." },
  { id: "training-competency", title: "Training & Competency Report", desc: "Employee competency matrix, certificates, scheduled trainings, and awareness records." },
  { id: "document-status", title: "Document Status Report", desc: "Controlled ISO documents by category, version, approval state, and upcoming expiry alerts." },
  { id: "management-review", title: "Management Review Report", desc: "Management review periods, chairpersons, governance decisions, and action items." },
  { id: "iso-readiness", title: "ISO Readiness Report", desc: "Consolidated internal audit readiness score, evidence coverage, and gap summary (distinct from certification)." },
];

export function HlsDocumentAuditReports({ section, data, submitAction }: Props) {
  const hlsState = data?.hlsState || {};
  const activeStandards: string[] = hlsState.activeStandards || ["ISO 9001"];
  const catalog: Record<string, any[]> = data?.standardRequirementsCatalog || {};
  const implMap: Record<string, any> = hlsState.implementationRecords || {};

  // Document Repository state
  const [docForm, setDocForm] = useState({
    title: "",
    standardCode: activeStandards[0] || "ISO 9001",
    clauseNumber: "07",
    requirementId: "",
    category: "Policy / SOP",
    classification: "Internal",
    fileFormat: "PDF",
    version: "v1.0",
    owner: "",
    reviewDate: "",
    expiryDate: "",
    accessPermissions: "All Compliance Users",
  });
  const [docFilterStd, setDocFilterStd] = useState("ALL");

  // Audit Management state
  const [auditTab, setAuditTab] = useState<"programme" | "findings">("programme");
  const [auditForm, setAuditForm] = useState({
    programmeYear: String(new Date().getFullYear()),
    standardCode: activeStandards[0] || "ISO 9001",
    clauseNumber: "09",
    auditTitle: "",
    auditType: "Internal ISO Audit",
    scope: "",
    criteria: "",
    auditorName: "",
    auditDate: "",
    checklistSummary: "",
  });
  const [findingForm, setFindingForm] = useState({
    auditId: "",
    standardCode: activeStandards[0] || "ISO 9001",
    clauseNumber: "08",
    classification: "Minor Nonconformity",
    observation: "",
    objectiveEvidence: "",
    owner: "",
    targetDate: "",
  });

  // Reports filter state
  const [reportStdFilter, setReportStdFilter] = useState("ALL");

  const reqsForDoc = (catalog[docForm.standardCode] || []).filter((r) => r.clauseNumber === docForm.clauseNumber);

  // ── 1. HLS DOCUMENT REPOSITORY ───────────────────────────────────────────
  if (section === "documents") {
    const docs: any[] = (hlsState.documents || []).filter((d: any) => docFilterStd === "ALL" || d.standardCode === docFilterStd);
    const now = new Date();
    const soonThreshold = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    return (
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0C1B3A] flex items-center gap-2">
          <Info className="w-4 h-4 text-[#0C2D9C] shrink-0" />
          <span>Documents are linked directly to ISO Standards, Clauses, and Requirements with version control and expiry tracking. Uploading a document does <strong>not</strong> automatically mark an ISO requirement as Implemented.</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-black text-[#0C1B3A]">Register Controlled ISO Document</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input type="text" placeholder="Document title..." value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
            <select value={docForm.standardCode} onChange={(e) => setDocForm({ ...docForm, standardCode: e.target.value, requirementId: "" })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
              {activeStandards.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={docForm.clauseNumber} onChange={(e) => setDocForm({ ...docForm, clauseNumber: e.target.value, requirementId: "" })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
              {["04", "05", "06", "07", "08", "09", "10"].map((c) => <option key={c} value={c}>Clause {c}</option>)}
            </select>
            <select value={docForm.requirementId} onChange={(e) => setDocForm({ ...docForm, requirementId: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
              <option value="">Link to Specific Requirement (Optional)</option>
              {reqsForDoc.map((r) => <option key={r.requirementId} value={r.requirementId}>{r.subclause} · {r.title}</option>)}
            </select>
            <select value={docForm.category} onChange={(e) => setDocForm({ ...docForm, category: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
              {["Policy / SOP", "Work Instruction", "Record / Evidence", "Audit Report", "Risk Assessment", "Certificate / License"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={docForm.classification} onChange={(e) => setDocForm({ ...docForm, classification: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
              {["Public", "Internal", "Confidential", "Restricted"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="text" placeholder="Version (e.g., v1.0) & Owner..." value={docForm.version} onChange={(e) => setDocForm({ ...docForm, version: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
            <input type="date" title="Expiry / Next Review Date" value={docForm.expiryDate} onChange={(e) => setDocForm({ ...docForm, expiryDate: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
          </div>
          <button type="button" onClick={() => { if (!docForm.title.trim()) return; submitAction("addDocument", docForm, "Controlled document registered in HLS Repository."); setDocForm({ ...docForm, title: "" }); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
            <PlusCircle className="w-3.5 h-3.5" /> Register Document
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-[#0C1B3A] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#0C2D9C]" /> Controlled Documents ({docs.length})
            </h3>
            <select value={docFilterStd} onChange={(e) => setDocFilterStd(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-white">
              <option value="ALL">All ISO Standards</option>
              {activeStandards.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {docs.length === 0 ? (
            <p className="text-xs text-slate-500">No HLS controlled documents registered yet.</p>
          ) : (
            <div className="space-y-2">
              {docs.map((d: any) => {
                const isExpired = d.expiryDate && new Date(d.expiryDate) < now;
                const expiringSoon = d.expiryDate && !isExpired && new Date(d.expiryDate) <= soonThreshold;
                return (
                  <div key={d.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-bold text-[10px]">{d.standardCode || "ISO"} · Clause {d.clauseNumber}</span>
                        <strong>{d.title}</strong>
                        <span className="text-slate-500">({d.category} · {d.version} · {d.classification})</span>
                        {isExpired && <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[10px]">Expired</span>}
                        {expiringSoon && <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">Review Due Soon</span>}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Owner: {d.owner || d.uploadedBy} · Access: {d.accessPermissions || "All Compliance Users"} · Review/Expiry: {d.expiryDate || "Not set"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${d.approvalStatus === "Approved" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                        {d.approvalStatus || "Pending Review"}
                      </span>
                      {d.approvalStatus !== "Approved" && (
                        <button type="button" onClick={() => submitAction("updateDocumentStatus", { documentId: d.id, approvalStatus: "Approved" }, `${d.title} approved.`)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                          Approve
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 2. HLS AUDIT MANAGEMENT ──────────────────────────────────────────────
  if (section === "audits") {
    const audits: any[] = hlsState.audits || [];
    const findings: any[] = hlsState.auditFindings || [];

    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <button type="button" onClick={() => setAuditTab("programme")} className={`px-4 py-2 rounded-xl text-xs font-bold ${auditTab === "programme" ? "bg-[#0C2D9C] text-white" : "bg-white border border-slate-200 text-slate-700"}`}>
            Annual Audit Programme &amp; Execution ({audits.length})
          </button>
          <button type="button" onClick={() => setAuditTab("findings")} className={`px-4 py-2 rounded-xl text-xs font-bold ${auditTab === "findings" ? "bg-[#0C2D9C] text-white" : "bg-white border border-slate-200 text-slate-700"}`}>
            Audit Observations &amp; Nonconformities ({findings.length})
          </button>
        </div>

        {auditTab === "programme" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-[#0C1B3A]">Schedule ISO Internal Audit</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input type="text" placeholder="Audit title..." value={auditForm.auditTitle} onChange={(e) => setAuditForm({ ...auditForm, auditTitle: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <select value={auditForm.standardCode} onChange={(e) => setAuditForm({ ...auditForm, standardCode: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                {activeStandards.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={auditForm.clauseNumber} onChange={(e) => setAuditForm({ ...auditForm, clauseNumber: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="All">All Clauses (04–10)</option>
                {["04", "05", "06", "07", "08", "09", "10"].map((c) => <option key={c} value={c}>Clause {c}</option>)}
              </select>
              <input type="text" placeholder="Lead Auditor..." value={auditForm.auditorName} onChange={(e) => setAuditForm({ ...auditForm, auditorName: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Audit Scope (departments/sites)..." value={auditForm.scope} onChange={(e) => setAuditForm({ ...auditForm, scope: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <input type="date" value={auditForm.auditDate} onChange={(e) => setAuditForm({ ...auditForm, auditDate: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!auditForm.auditTitle.trim()) return; submitAction("addAudit", auditForm, "ISO Audit added to Annual Programme."); setAuditForm({ ...auditForm, auditTitle: "", scope: "" }); }} className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Schedule Audit
              </button>
            </div>
            <div className="space-y-2">
              {audits.map((a: any) => (
                <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-bold text-[10px] mr-2">{a.programmeYear || "2026"} · {a.standardCode || "ISO"} · Clause {a.clauseNumber}</span>
                    <strong>{a.auditTitle}</strong>
                    <div className="text-[11px] text-slate-500 mt-0.5">Auditor: {a.auditorName || "TBD"} · Scope: {a.scope || "Organization-wide"} · Date: {a.auditDate || "Planned"} · Findings: {a.findingsCount || 0}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0C2D9C] font-bold text-[10px]">{a.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {auditTab === "findings" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-[#0C1B3A]">Record Audit Observation / Nonconformity</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <select value={findingForm.standardCode} onChange={(e) => setFindingForm({ ...findingForm, standardCode: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                {activeStandards.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={findingForm.clauseNumber} onChange={(e) => setFindingForm({ ...findingForm, clauseNumber: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                {["04", "05", "06", "07", "08", "09", "10"].map((c) => <option key={c} value={c}>Clause {c}</option>)}
              </select>
              <select value={findingForm.classification} onChange={(e) => setFindingForm({ ...findingForm, classification: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                {["Major Nonconformity", "Minor Nonconformity", "Observation", "Opportunity for Improvement (OFI)"].map((cl) => <option key={cl} value={cl}>{cl}</option>)}
              </select>
              <input type="text" placeholder="Responsible Owner..." value={findingForm.owner} onChange={(e) => setFindingForm({ ...findingForm, owner: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Audit observation / finding description..." value={findingForm.observation} onChange={(e) => setFindingForm({ ...findingForm, observation: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <input type="text" placeholder="Objective evidence verified..." value={findingForm.objectiveEvidence} onChange={(e) => setFindingForm({ ...findingForm, objectiveEvidence: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!findingForm.observation.trim()) return; submitAction("addAuditFinding", findingForm, "Audit finding recorded."); setFindingForm({ ...findingForm, observation: "", objectiveEvidence: "" }); }} className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Record Finding
              </button>
            </div>
            <div className="space-y-2">
              {findings.map((f: any) => (
                <div key={f.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px] mr-2">{f.classification}</span>
                    <strong>{f.observation}</strong> ({f.standardCode} · Clause {f.clauseNumber})
                    {f.objectiveEvidence && <div className="text-[11px] text-slate-500 mt-0.5">Objective Evidence: {f.objectiveEvidence}</div>}
                  </div>
                  <span className="font-bold text-rose-700">{f.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── 3. HLS COMPLIANCE REPORTS (ALL 10 REPORTS WITH REAL DATA EXPORT) ─────
  const exportReport = (reportId: string, title: string) => {
    let headers: string[] = [];
    let rows: string[][] = [];
    const stds = reportStdFilter === "ALL" ? activeStandards : [reportStdFilter];

    if (reportId === "iso-standard-impl" || reportId === "iso-readiness") {
      headers = ["ISO Standard", "Edition", "Applicable Reqs", "Implemented", "Internal Progress %", "External Certification Status"];
      rows = (data?.standardProgress || [])
        .filter((s: any) => stds.includes(s.code))
        .map((s: any) => [s.code, s.version || s.edition, String(s.applicable), String(s.implemented), `${s.progress}%`, s.certificationStatus]);
    } else if (reportId === "clause-progress") {
      headers = ["Clause", "Title", "Applicable", "Implemented", "In Progress", "Nonconforming", "Progress %", "Status"];
      rows = (data?.clauseProgress || []).map((c: any) => [
        `Clause ${c.clause}`, c.title, String(c.applicable), String(c.implemented), String(c.inProgress || 0), String(c.nonconforming || 0), `${c.progress}%`, c.status,
      ]);
    } else if (reportId === "requirement-status") {
      headers = ["Standard", "Clause", "Subclause", "Requirement", "Status", "Department", "Owner", "Target Date", "Review Status", "N/A Justification"];
      for (const code of stds) {
        for (const r of catalog[code] || []) {
          const rec = implMap[r.requirementId] || {};
          rows.push([code, r.clauseNumber, r.subclause, r.title, rec.status || "Not Started", rec.department || "", rec.responsiblePerson || "", rec.targetDate || "", rec.reviewStatus || "Pending Review", rec.naJustification || ""]);
        }
      }
    } else if (reportId === "internal-audit") {
      headers = ["Year", "Standard", "Clause", "Audit Title", "Auditor", "Scope", "Date", "Findings", "Status"];
      rows = (hlsState.audits || []).map((a: any) => [a.programmeYear || "", a.standardCode || "", a.clauseNumber || "", a.auditTitle, a.auditorName || "", a.scope || "", a.auditDate || "", String(a.findingsCount || 0), a.status]);
    } else if (reportId === "nonconformity") {
      headers = ["Source", "Standard", "Clause", "Severity", "Finding", "Owner", "Status"];
      rows = [
        ...(hlsState.improvements || []).map((im: any) => ["Clause 10 NC", im.standardCode || "", im.clauseNumber || "10", im.severity || "Minor", im.findingTitle, im.owner || "", im.stage]),
        ...(hlsState.auditFindings || []).map((f: any) => ["Audit Finding", f.standardCode || "", f.clauseNumber || "", f.classification, f.observation, f.owner || "", f.status]),
      ];
    } else if (reportId === "corrective-action") {
      headers = ["ID", "Standard", "Finding", "Root Cause", "Corrective Action", "Effectiveness Verified", "Stage"];
      rows = (hlsState.improvements || []).map((im: any) => [im.id, im.standardCode || "", im.findingTitle, im.rootCause || "", im.correctiveAction || "", im.effectivenessVerified ? "Yes" : "No", im.stage]);
    } else if (reportId === "training-competency") {
      headers = ["Type", "Standard", "Name / Programme", "Department", "Status / Completion"];
      rows = [
        ...(hlsState.support?.competencies || []).map((c: any) => ["Competency", c.standardCode || "", `${c.employeeName} — ${c.requiredCompetency}`, c.department || c.role || "", c.currentLevel]),
        ...(hlsState.support?.trainings || []).map((t: any) => ["Training", t.standardCode || "", t.programme, t.department || "", t.completionRate]),
      ];
    } else if (reportId === "document-status") {
      headers = ["Standard", "Clause", "Title", "Category", "Version", "Classification", "Owner", "Approval Status", "Expiry Date"];
      rows = (hlsState.documents || []).map((d: any) => [d.standardCode || "", d.clauseNumber, d.title, d.category || "", d.version || "", d.classification || "", d.owner || d.uploadedBy || "", d.approvalStatus || "", d.expiryDate || ""]);
    } else if (reportId === "management-review") {
      headers = ["Review Period", "Standard", "Chairperson", "Decisions Summary", "Status"];
      rows = (hlsState.managementReviews || []).map((m: any) => [m.reviewPeriod, m.standardCode || "All", m.chairperson || "", m.decisionsSummary || "", m.status]);
    }

    const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong>Internal Implementation vs. External Certification Notice:</strong> These reports reflect your organization&apos;s live <em>internal ISO management system implementation</em> inside GOVENICS. External ISO certification is only granted by an accredited third-party certification body following formal Stage 1 &amp; Stage 2 audits.
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0C1B3A]">
          <ShieldCheck className="w-4 h-4 text-[#0C2D9C]" />
          <span>Filter Reports by ISO Standard:</span>
        </div>
        <select value={reportStdFilter} onChange={(e) => setReportStdFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white">
          <option value="ALL">All Active Standards ({activeStandards.length})</option>
          {activeStandards.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {TEN_REPORTS.map((rep) => (
          <div key={rep.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#0C2D9C] mb-1">
                <CheckCircle2 className="w-3 h-3" /> Live Data Report
              </div>
              <h3 className="text-sm font-black text-[#0C1B3A]">{rep.title}</h3>
              <p className="text-xs text-slate-500 mt-1">{rep.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => exportReport(rep.id, rep.title)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold hover:bg-blue-800"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV Report</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
