// src/components/hls/HlsSharedClausePanel.tsx
// Reusable Common Functionality for EVERY ISO HLS Clause (04–10):
// Standard/Edition selector, Clause Overview, Applicable Requirements, Requirement Details,
// Implementation Records (6 statuses + Not Applicable justification & approval),
// Department & Owner, Target Date, Supporting Documents, Review/Approval, and Audit Findings.

import { useState, useMemo } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, FileText, ShieldAlert, CheckSquare, AlertCircle } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  "Not Started": "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-blue-50 text-blue-700 border-blue-200",
  "Implemented": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Under Review": "bg-amber-50 text-amber-800 border-amber-200",
  "Nonconforming": "bg-rose-50 text-rose-700 border-rose-200",
  "Not Applicable": "bg-purple-50 text-purple-700 border-purple-200",
};

interface Props {
  clauseNumber: string;
  selectedStandard: string;
  onSelectStandard: (std: string) => void;
  data: any;
  submitAction: (action: string, payload: any, msg: string) => Promise<void>;
}

export function HlsSharedClausePanel({ clauseNumber, selectedStandard, onSelectStandard, data, submitAction }: Props) {
  const activeStandards: string[] = data?.hlsState?.activeStandards || ["ISO 9001"];
  const standardsRegistry: any[] = data?.standardsRegistry || [];
  const catalog: Record<string, any[]> = data?.standardRequirementsCatalog || {};
  const implMap: Record<string, any> = data?.hlsState?.implementationRecords || {};
  const documents: any[] = data?.hlsState?.documents || [];
  const auditFindings: any[] = data?.hlsState?.auditFindings || [];
  const statuses: string[] = data?.implementationStatuses || [
    "Not Started",
    "In Progress",
    "Implemented",
    "Under Review",
    "Nonconforming",
    "Not Applicable",
  ];

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, any>>({});
  const [naError, setNaError] = useState<string | null>(null);

  const currentStdMeta = standardsRegistry.find((s) => s.code === selectedStandard);
  const clauseRequirements = useMemo(() => {
    const reqs = catalog[selectedStandard] || [];
    return reqs.filter((r) => r.clauseNumber === clauseNumber);
  }, [catalog, selectedStandard, clauseNumber]);

  const stats = useMemo(() => {
    let applicable = 0;
    let implemented = 0;
    let inProgress = 0;
    let nonconforming = 0;
    for (const r of clauseRequirements) {
      const rec = implMap[r.requirementId] || {};
      const st = rec.status || "Not Started";
      if (st === "Not Applicable" && rec.naApprovalStatus === "Approved") continue;
      applicable += 1;
      if (st === "Implemented") implemented += 1;
      else if (st === "In Progress" || st === "Under Review") inProgress += 1;
      else if (st === "Nonconforming") nonconforming += 1;
    }
    const pct = applicable > 0 ? Math.round((implemented / applicable) * 100) : 0;
    return { applicable, implemented, inProgress, nonconforming, pct };
  }, [clauseRequirements, implMap]);

  const openEditor = (req: any) => {
    if (expandedId === req.requirementId) {
      setExpandedId(null);
      return;
    }
    const existing = implMap[req.requirementId] || {};
    setDrafts((prev) => ({
      ...prev,
      [req.requirementId]: {
        status: existing.status || "Not Started",
        department: existing.department || "",
        responsiblePerson: existing.responsiblePerson || "",
        targetDate: existing.targetDate || "",
        implementationNotes: existing.implementationNotes || "",
        naJustification: existing.naJustification || "",
      },
    }));
    setNaError(null);
    setExpandedId(req.requirementId);
  };

  const handleSave = async (req: any) => {
    const d = drafts[req.requirementId] || {};
    if (d.status === "Not Applicable" && !(d.naJustification || "").trim()) {
      setNaError("Justification is required before marking a requirement Not Applicable.");
      return;
    }
    setNaError(null);
    await submitAction(
      "upsertImplementationRecord",
      {
        requirementId: req.requirementId,
        standardCode: req.standardCode,
        clauseNumber: req.clauseNumber,
        ...d,
      },
      `${req.standardCode} ${req.subclause} implementation record updated.`
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
      {/* Top Bar: Standard Selector + Clause Overview Metrics */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#0C2D9C]">
            ISO Standard &amp; Edition Requirements — Clause {clauseNumber}
          </div>
          <h2 className="text-sm font-black text-[#0C1B3A] mt-0.5">
            {selectedStandard} {currentStdMeta?.version ? `(${currentStdMeta.version})` : ""} — {currentStdMeta?.title || "Management System"}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500">ISO Standard:</span>
          {activeStandards.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                onSelectStandard(code);
                setExpandedId(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                selectedStandard === code
                  ? "bg-[#0C2D9C] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50"
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* Clause Overview Mini KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[10px] font-bold uppercase text-slate-500">Applicable Reqs</div>
          <div className="text-lg font-black text-[#0C1B3A]">{stats.applicable}</div>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
          <div className="text-[10px] font-bold uppercase text-emerald-700">Implemented</div>
          <div className="text-lg font-black text-emerald-800">{stats.implemented}</div>
        </div>
        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
          <div className="text-[10px] font-bold uppercase text-blue-700">In Progress / Review</div>
          <div className="text-lg font-black text-blue-800">{stats.inProgress}</div>
        </div>
        <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
          <div className="text-[10px] font-bold uppercase text-rose-700">Nonconforming</div>
          <div className="text-lg font-black text-rose-800">{stats.nonconforming}</div>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[10px] font-bold uppercase text-slate-500">Clause Progress</div>
          <div className="text-lg font-black text-[#0C2D9C]">{stats.pct}%</div>
        </div>
      </div>

      {/* Applicable Requirements Table */}
      {clauseRequirements.length === 0 ? (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
          No clause {clauseNumber} requirements mapped for <strong>{selectedStandard}</strong>. Switch to another active standard above or enable standards in HLS Overview.
        </div>
      ) : (
        <div className="space-y-2">
          {clauseRequirements.map((req) => {
            const rec = implMap[req.requirementId] || {};
            const status = rec.status || "Not Started";
            const linkedDocs = documents.filter(
              (d) => d.requirementId === req.requirementId || (d.standardCode === req.standardCode && d.clauseNumber === req.clauseNumber)
            );
            const linkedFindings = auditFindings.filter(
              (f) => f.requirementId === req.requirementId || (f.standardCode === req.standardCode && f.clauseNumber === req.clauseNumber)
            );
            const isOpen = expandedId === req.requirementId;
            const draft = drafts[req.requirementId] || {};

            return (
              <div key={req.requirementId} className="border border-slate-200 rounded-xl overflow-hidden">
                <div
                  onClick={() => openEditor(req)}
                  className="p-3.5 bg-white hover:bg-slate-50/80 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-black text-[11px]">
                        {req.subclause}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{req.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[status] || STATUS_BADGE["Not Started"]}`}>
                        {status}
                      </span>
                      {status === "Not Applicable" && (
                        <span className="text-[10px] font-bold text-purple-700">
                          ({rec.naApprovalStatus || "Pending Approval"})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {req.sourceRef} · Dept: <strong>{rec.department || "Unassigned"}</strong> · Owner: <strong>{rec.responsiblePerson || "Unassigned"}</strong> · Target: <strong>{rec.targetDate || "Not set"}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-600 shrink-0">
                    <span className="inline-flex items-center gap-1" title="Linked Supporting Documents">
                      <FileText className="w-3.5 h-3.5 text-[#0C2D9C]" /> {linkedDocs.length}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Linked Audit Findings">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600" /> {linkedFindings.length}
                    </span>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </div>
                </div>

                {isOpen && (
                  <div className="p-4 bg-slate-50/70 border-t border-slate-200 space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-[#0C2D9C]">Requirement Guidance ({req.sourceRef})</div>
                      <p className="text-slate-700">{req.summary}</p>
                      <p className="text-[11px] text-slate-500">Expected Evidence: <strong>{req.evidenceHint}</strong></p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Implementation Status</label>
                        <select
                          value={draft.status || "Not Started"}
                          onChange={(e) => setDrafts({ ...drafts, [req.requirementId]: { ...draft, status: e.target.value } })}
                          className="w-full p-2 text-xs border border-slate-200 rounded-xl bg-white"
                        >
                          {statuses.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Department</label>
                        <input
                          type="text"
                          placeholder="e.g., Quality, EHS, HR, IT"
                          value={draft.department || ""}
                          onChange={(e) => setDrafts({ ...drafts, [req.requirementId]: { ...draft, department: e.target.value } })}
                          className="w-full p-2 text-xs border border-slate-200 rounded-xl bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Responsible Person</label>
                        <input
                          type="text"
                          placeholder="Owner full name / role"
                          value={draft.responsiblePerson || ""}
                          onChange={(e) => setDrafts({ ...drafts, [req.requirementId]: { ...draft, responsiblePerson: e.target.value } })}
                          className="w-full p-2 text-xs border border-slate-200 rounded-xl bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Target Date</label>
                        <input
                          type="date"
                          value={draft.targetDate || ""}
                          onChange={(e) => setDrafts({ ...drafts, [req.requirementId]: { ...draft, targetDate: e.target.value } })}
                          className="w-full p-2 text-xs border border-slate-200 rounded-xl bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Implementation Notes &amp; Control Reference</label>
                      <textarea
                        rows={2}
                        placeholder="Describe how this requirement is implemented in your organization..."
                        value={draft.implementationNotes || ""}
                        onChange={(e) => setDrafts({ ...drafts, [req.requirementId]: { ...draft, implementationNotes: e.target.value } })}
                        className="w-full p-2 text-xs border border-slate-200 rounded-xl bg-white"
                      />
                    </div>

                    {draft.status === "Not Applicable" && (
                      <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 space-y-1.5">
                        <label className="text-[10px] font-bold uppercase text-purple-800 block">
                          Mandatory Justification for Not Applicable (Requires Authorized Approval)
                        </label>
                        <textarea
                          rows={2}
                          placeholder="State the documented justification explaining why this subclause does not apply to the management system scope..."
                          value={draft.naJustification || ""}
                          onChange={(e) => setDrafts({ ...drafts, [req.requirementId]: { ...draft, naJustification: e.target.value } })}
                          className="w-full p-2 text-xs border border-purple-200 rounded-xl bg-white"
                        />
                      </div>
                    )}

                    {naError && (
                      <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>{naError}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSave(req)}
                          className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold hover:bg-blue-800"
                        >
                          Save Implementation Record
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            submitAction(
                              "approveRequirement",
                              { requirementId: req.requirementId, decision: "Approved" },
                              `${req.standardCode} ${req.subclause} review/N/A approved.`
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>Approve Review / N/A</span>
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Review: <strong>{rec.reviewStatus || "Pending Review"}</strong>
                        {rec.reviewedBy ? ` by ${rec.reviewedBy}` : ""}
                      </div>
                    </div>

                    {/* Supporting Docs & Audit Findings Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          Linked Supporting Documents ({linkedDocs.length})
                        </div>
                        {linkedDocs.length === 0 ? (
                          <p className="text-[11px] text-slate-500">No linked documents yet. Upload in HLS Document Repository (uploading alone will not mark Implemented).</p>
                        ) : (
                          linkedDocs.slice(0, 4).map((d: any) => (
                            <div key={d.id} className="text-[11px] flex justify-between text-slate-700">
                              <span className="font-semibold truncate">{d.title} ({d.version})</span>
                              <span className="text-slate-500 shrink-0">{d.approvalStatus}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          Linked Audit Findings ({linkedFindings.length})
                        </div>
                        {linkedFindings.length === 0 ? (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> No open audit findings for this requirement.
                          </p>
                        ) : (
                          linkedFindings.slice(0, 4).map((f: any) => (
                            <div key={f.id} className="text-[11px] flex justify-between text-amber-900">
                              <span className="font-semibold truncate">{f.classification}: {f.observation}</span>
                              <span className="shrink-0 font-bold">{f.status}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
