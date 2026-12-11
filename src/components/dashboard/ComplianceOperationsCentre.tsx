// src/components/dashboard/ComplianceOperationsCentre.tsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Layers,
  Calendar,
  CheckSquare,
  FolderLock,
  Wrench,
  Search,
  ArrowRight,
  Upload,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { DashboardDataBundle, OperationsSubTab } from "./types";
import { getComplianceGovtCode } from "@/utils/complianceCodes";

interface ComplianceOperationsCentreProps {
  data: DashboardDataBundle;
  activeSubTab: OperationsSubTab;
  onSubTabChange: (tab: OperationsSubTab) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
}

export const ComplianceOperationsCentre: React.FC<ComplianceOperationsCentreProps> = ({
  data,
  activeSubTab,
  onSubTabChange,
  statusFilter,
  onStatusFilterChange,
}) => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [calendarView, setCalendarView] = useState<"daily" | "weekly" | "monthly">("monthly");

  const filteredObligations = data.checklistItems.filter((item) => {
    if (statusFilter !== "All" && item.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (item.title || "").toLowerCase().includes(q) ||
        (item.legislation || "").toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const subTabs: { id: OperationsSubTab; label: string; icon: any }[] = [
    { id: "register", label: "Obligation Register", icon: Layers },
    { id: "calendar", label: "Compliance Calendar", icon: Calendar },
    { id: "tasks", label: "Task & Escalation", icon: CheckSquare },
    { id: "evidence", label: "Evidence Management", icon: FolderLock },
    { id: "capa", label: "CAPA Management", icon: Wrench },
  ];

  const missingEvidenceItems = data.checklistItems.filter(
    (i) => i.status !== "Not Applicable" && (!i.uploadedDocuments || i.uploadedDocuments.length === 0)
  );

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden text-left">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
        <div>
          <h2 className="text-base font-black text-[#0C1B3A] font-heading">
            Compliance Operations Centre
          </h2>
          <p className="text-xs text-slate-500">
            Consolidated statutory obligation register, filing calendar, tasks, evidence vault, and CAPA tracking
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {subTabs.map((t) => {
            const Icon = t.icon;
            const active = activeSubTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSubTabChange(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#0C2D9C] text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:text-[#0C2D9C] hover:border-blue-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5">
        {/* A. Compliance Obligation Register */}
        {activeSubTab === "register" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {["All", "Not Started", "In Progress", "Completed", "Overdue", "Under Review"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStatusFilterChange(st)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                      statusFilter === st
                        ? "bg-[#0C2D9C] text-white border-[#0C2D9C]"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search obligations or Acts..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#2563EB]"
                />
              </div>
            </div>

            {filteredObligations.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center space-y-2">
                <p className="text-xs font-bold text-slate-700">No obligations match the current filter</p>
                <Link
                  to="/compliance-assessment"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
                >
                  <span>Open Compliance Checklist</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">Obligation &amp; Act</th>
                      <th className="p-3">Jurisdiction &amp; Domain</th>
                      <th className="p-3">Dept / Owner</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Evidence</th>
                      <th className="p-3">Priority</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredObligations.map((ob) => (
                      <tr key={ob.ruleId} className="hover:bg-slate-50/60">
                        <td className="p-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200">
                              {getComplianceGovtCode(ob)}
                            </span>
                            <span className="font-bold text-slate-900">{ob.title}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{ob.legislation}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-slate-800">{ob.jurisdiction}</div>
                          <div className="text-[11px] text-slate-500">{ob.category}</div>
                        </td>
                        <td className="p-3">
                          <div className="text-slate-700">{ob.category?.split("&")[0]}</div>
                          <div className="text-[11px] text-slate-500">{user?.fullName || "Assigned Lead"}</div>
                        </td>
                        <td className="p-3 text-slate-700 font-medium">{ob.internalDeadline || ob.deadline}</td>
                        <td className="p-3">
                          {ob.uploadedDocuments?.length > 0 ? (
                            <span className="text-emerald-700 font-bold">{ob.uploadedDocuments.length} file(s)</span>
                          ) : (
                            <span className="text-amber-700 font-semibold">Pending</span>
                          )}
                        </td>
                        <td className="p-3 font-bold text-slate-700">{ob.priority}</td>
                        <td className="p-3 text-center whitespace-nowrap">
                          <span className="inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-[#0C2D9C] border border-blue-100">
                            {ob.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* B. Compliance Calendar */}
        {activeSubTab === "calendar" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-700">
                Statutory Filing Deadlines, Licences &amp; Returns ({data.checklistItems.length})
              </div>
              <div className="flex gap-1 bg-slate-100 p-1 rounded-xl self-start">
                {(["daily", "weekly", "monthly"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCalendarView(v)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold capitalize ${
                      calendarView === v ? "bg-white text-[#0C2D9C] shadow-2xs" : "text-slate-600"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {data.checklistItems.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                No statutory deadlines scheduled yet. Generate your checklist to populate the calendar.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.checklistItems
                  .filter((it) => {
                    const freq = (it.frequency || "").toLowerCase();
                    if (calendarView === "daily") return freq.includes("continuous") || it.status === "Overdue";
                    if (calendarView === "weekly") return freq.includes("month") || it.status === "Overdue";
                    return true;
                  })
                  .map((it) => (
                    <div key={it.ruleId} className="p-3.5 rounded-xl border border-slate-200 flex justify-between items-start gap-3">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#2563EB]">{it.frequency}</div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5">{it.title}</div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Due: {it.internalDeadline || it.deadline}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 shrink-0">
                        {it.status}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* C. Task & Escalation Centre */}
        {activeSubTab === "tasks" && (
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700">
                Assigned Tasks ({data.tasks.length}) &amp; Escalations ({data.escalations.length})
              </span>
              <Link to="/compliance-assessment" className="text-xs font-bold text-[#2563EB] hover:underline">
                Manage Obligations →
              </Link>
            </div>
            {data.tasks.length === 0 && data.escalations.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                No pending compliance tasks or SLA escalations recorded for your organization.
              </div>
            ) : (
              <div className="space-y-2">
                {data.tasks.map((t: any, idx: number) => (
                  <div key={t.taskId || idx} className="p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{t.title || t.taskTitle}</div>
                      <div className="text-[11px] text-slate-500">Owner: {t.assignedTo || "Unassigned"}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0C2D9C] font-bold text-[10px]">
                      {t.status || "Open"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* D. Evidence Management */}
        {activeSubTab === "evidence" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs text-slate-600">
                <strong>{data.evidence.length}</strong> uploaded evidence record(s) ·{" "}
                <strong>{missingEvidenceItems.length}</strong> obligations awaiting evidence
              </div>
              <Link
                to="/grc/evidence"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold hover:bg-blue-700 self-start"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload &amp; Verify Evidence</span>
              </Link>
            </div>

            {data.evidence.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                No certification or evidence documents uploaded yet. Use the Certifications Repository to upload and link compliance artifacts.
              </div>
            ) : (
              <div className="space-y-2">
                {data.evidence.map((ev: any, idx: number) => (
                  <div key={ev.evidenceId || idx} className="p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{ev.title || ev.fileName || "Compliance Artifact"}</div>
                      <div className="text-[11px] text-slate-500">
                        Uploaded {ev.uploadedAt ? new Date(ev.uploadedAt).toLocaleDateString() : "Recently"}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                      {ev.verificationStatus || "Stored"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* E. CAPA Management */}
        {activeSubTab === "capa" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700">
                Corrective &amp; Preventive Actions ({data.capas.length})
              </span>
              <Link to="/grc/remediation" className="text-xs font-bold text-[#2563EB] hover:underline">
                Open CAPA Workspace →
              </Link>
            </div>
            {data.capas.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                No CAPA actions recorded yet. Create corrective actions from Remediation &amp; CAPA when gaps are identified.
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.capas.map((c: any, idx: number) => (
                  <div key={c.capaId || idx} className="p-3.5 rounded-xl border border-slate-200 flex justify-between items-start gap-3 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{c.title || c.gapTitle || "CAPA Action"}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Owner: {c.assignedTo || c.actionOwner || "Assigned Lead"} · Target: {c.targetCompletionDate || "Not set"}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0C2D9C] font-bold text-[10px] shrink-0">
                      {c.stage || c.status || "Initiated"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
