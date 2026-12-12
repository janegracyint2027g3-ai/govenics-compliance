// src/pages/grc/PenaltyMonitorPage.tsx
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { ComplianceMainTabs } from "@/components/compliance/ComplianceMainTabs";
import { AlertOctagon, RefreshCw, ArrowRight, ShieldAlert, CheckCircle2, AlertTriangle, Send } from "lucide-react";
import { getComplianceGovtCode } from "@/utils/complianceCodes";

export default function PenaltyMonitorPage() {
  const { company, user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingJiraId, setCreatingJiraId] = useState<string | null>(null);
  const [jiraDueMsg, setJiraDueMsg] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Penalty Monitor | GOVENICS";
  }, []);

  const loadPenalties = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/compliance/checklist", { credentials: "include" });
      const json = await res.json();
      if (res.ok && json.success && json.checklist) {
        setItems(json.checklist.items || []);
      } else {
        setItems([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPenalties();
  }, [loadPenalties]);

  const overdueItems = items.filter((i) => i.status === "Overdue");
  const criticalOpenItems = items.filter(
    (i) => (i.priority === "Critical" || i.priority === "High") && i.status !== "Completed" && i.status !== "Not Applicable"
  );
  const compliantItems = items.filter((i) => i.status === "Completed");

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6 text-left">
          <OrganizationProfileBanner onProfileUpdated={loadPenalties} />
          <ComplianceMainTabs />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 font-heading flex items-center gap-2">
                <AlertOctagon className="w-6 h-6 text-rose-600" />
                <span>Penalty Monitor</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Live statutory non-compliance exposure, overdue obligations, and high-severity penalty watch derived from your checklist.
              </p>
            </div>
            <button
              onClick={loadPenalties}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Monitor</span>
            </button>
          </div>
          {jiraDueMsg && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-[#0C2D9C]">
              {jiraDueMsg}
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-rose-200 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600 flex items-center gap-1">
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>Overdue Obligations</span>
              </div>
              <div className="text-2xl font-black text-rose-700 mt-1">{loading ? "—" : overdueItems.length}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Immediate statutory penalty risk</div>
            </div>

            <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Critical &amp; High Open</span>
              </div>
              <div className="text-2xl font-black text-amber-700 mt-1">{loading ? "—" : criticalOpenItems.length}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Pending mandatory compliance</div>
            </div>

            <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mitigated / Compliant</span>
              </div>
              <div className="text-2xl font-black text-emerald-700 mt-1">{loading ? "—" : compliantItems.length}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Verified zero-exposure items</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 text-[#0C2D9C]" />
                <span>Monitored Obligations</span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">{loading ? "—" : items.length}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Active statutory rules tracked</div>
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              Evaluating statutory penalty exposure...
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm font-bold text-slate-900">No obligations under penalty monitoring yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Generate your personalized ICP compliance checklist to track overdue items and statutory penalty exposure in real time.
              </p>
              <Link
                to="/compliance-assessment"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#0C2D9C] text-white rounded-xl text-xs font-bold hover:bg-blue-700"
              >
                <span>Generate Compliance Checklist</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-black text-slate-900 font-heading">
                  High-Exposure &amp; Overdue Watchlist ({criticalOpenItems.length + overdueItems.filter((o) => !criticalOpenItems.includes(o)).length})
                </h2>
                <Link to="/compliance-assessment" className="text-xs font-bold text-[#0C2D9C] hover:underline">
                  Update Statuses in Checklist →
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {items
                  .filter((i) => i.status !== "Completed" && i.status !== "Not Applicable")
                  .map((item) => (
                    <div key={item.ruleId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200">
                            {getComplianceGovtCode(item)}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            item.status === "Overdue"
                              ? "bg-rose-100 text-rose-800 border border-rose-300"
                              : item.priority === "Critical"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}>
                            {item.status === "Overdue" ? "OVERDUE" : `${item.priority} Priority`}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">{item.legislation}</span>
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-slate-900">{item.title}</div>
                        <div className="text-[11px] text-slate-500">
                          Authority: {item.authority} · Deadline: {item.deadline}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                        <button
                          onClick={async () => {
                            setCreatingJiraId(item.ruleId);
                            setJiraDueMsg(null);
                            try {
                              const res = await fetch("/api/compliance/jira-automation", {
                                method: "POST",
                                credentials: "include",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "create_notice_or_due",
                                  companyId: company?.companyId || "ORG-DEFAULT",
                                  companyName: company?.companyName || "Organisation",
                                  issueKind: item.status === "Overdue" ? "Overdue" : "Penalty",
                                  title: item.title,
                                  authority: item.authority || "Regulatory Authority",
                                  referenceNumber: item.ruleId,
                                  deadline: /^\d{4}-\d{2}-\d{2}$/.test(item.deadline || "") ? item.deadline : undefined,
                                  category: item.category || "Finance",
                                  evidenceNotes: item.penaltyExposure || "",
                                  assigneeEmail: user?.email,
                                }),
                              });
                              const json = await res.json();
                              setJiraDueMsg(
                                res.ok && json.success
                                  ? `Jira Issue ${json.jiraIssueKey} ${json.duplicate ? "already tracked" : "created"} in Project GV.`
                                  : json.error || "Failed to create Jira issue."
                              );
                            } finally {
                              setCreatingJiraId(null);
                            }
                          }}
                          disabled={creatingJiraId === item.ruleId}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#0C2D9C] text-white text-[10px] font-bold hover:bg-[#0A247E] disabled:opacity-60"
                        >
                          <Send className="w-3 h-3" />
                          <span>{creatingJiraId === item.ruleId ? "Syncing..." : "Create Jira Issue (GV)"}</span>
                        </button>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
