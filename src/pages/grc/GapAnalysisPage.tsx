// src/pages/grc/GapAnalysisPage.tsx
// Gap Analysis — Module 3
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { EmptyState } from "@/components/grc/EmptyState";
import { AlertTriangle, RefreshCw, ChevronDown, ChevronUp, Zap, Filter } from "lucide-react";

interface Gap {
  gapId: string;
  assessmentId: string;
  gapType: string;
  regulation: string;
  department: string;
  riskLevel: string;
  status: string;
  requirement: string;
  ruleId: string;
  correctiveActionRequired: boolean;
  targetCompletionDate: string;
  assessorNotes: string;
  missingEvidence: boolean;
  createdAt: string;
  aiAnalysis?: any;
  auditTrail: any[];
}

export default function GapAnalysisPage() {
  const { company } = useAuth();
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterRisk, setFilterRisk] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  useEffect(() => { document.title = "Gap Analysis | GOVENICS GRC"; }, []);

  const fetchGaps = async () => {
    setLoading(true); setError(null);
    try {
      const qs = new URLSearchParams();
      if (filterStatus !== "all") qs.set("status", filterStatus);
      if (filterRisk !== "all") qs.set("riskLevel", filterRisk);
      const res = await fetch(`/api/grc/gaps?${qs}`, { credentials: "include" });
      const json = await res.json();
      if (json.success) setGaps(json.gaps || []);
      else setError(json.error || "Failed to load");
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchGaps(); }, [filterStatus, filterRisk]);

  const handleUpdateStatus = async (gapId: string, status: string) => {
    const res = await fetch(`/api/grc/gaps/${gapId}`, {
      method: "PUT", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    const json = await res.json();
    if (json.success) setGaps(prev => prev.map(g => g.gapId === gapId ? json.gap : g));
  };

  const handleAnalyze = async (gapId: string) => {
    setAnalyzingId(gapId);
    try {
      const res = await fetch(`/api/grc/gaps/${gapId}/analyze`, { credentials: "include" });
      const json = await res.json();
      if (json.success) {
        setGaps(prev => prev.map(g => g.gapId === gapId ? { ...g, aiAnalysis: json.analysis } : g));
        setExpandedId(gapId);
      }
    } catch {}
    finally { setAnalyzingId(null); }
  };

  const summary = {
    total: gaps.length,
    open: gaps.filter(g => g.status === "Open").length,
    high: gaps.filter(g => g.riskLevel === "High").length,
    inProgress: gaps.filter(g => g.status === "In Progress").length,
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-orange-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Gap Analysis</h1>
              <p className="text-gray-500 text-sm mt-1">Identified compliance gaps for {company?.companyName}</p>
            </div>
            <button onClick={fetchGaps} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-50 shadow-sm">
              <RefreshCw size={14} />Refresh
            </button>
          </div>

          {/* Summary row */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "Total Gaps", value: summary.total, color: "bg-gray-100 text-gray-700" },
              { label: "Open", value: summary.open, color: "bg-red-100 text-red-700" },
              { label: "High Risk", value: summary.high, color: "bg-orange-100 text-orange-700" },
              { label: "In Progress", value: summary.inProgress, color: "bg-blue-100 text-blue-700" },
            ].map(s => (
              <div key={s.label} className={`${s.color} rounded-xl px-5 py-4 font-semibold`}>
                <div className="text-2xl">{s.value}</div>
                <div className="text-xs mt-1 opacity-80">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex gap-3 items-center flex-wrap">
            <Filter size={15} className="text-gray-400" />
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500">
              <option value="all">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Closed">Closed</option>
            </select>
            <select value={filterRisk} onChange={e => setFilterRisk(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500">
              <option value="all">All Risk Levels</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-orange-200 border-t-orange-500 rounded-full" /></div>
          ) : gaps.length === 0 ? (
            <EmptyState icon={AlertTriangle} title="No Gaps Identified" description="Submit a compliance assessment to automatically generate gap records. Gaps are identified when requirements are Non-Compliant or Partially Compliant." />
          ) : (
            <div className="space-y-3">
              {gaps.map(gap => (
                <div key={gap.gapId} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge status={gap.riskLevel} />
                        <StatusBadge status={gap.status} />
                        <span className="text-sm font-medium text-gray-800 truncate max-w-sm">{gap.requirement || gap.gapType}</span>
                      </div>
                      <div className="text-xs text-gray-400 mt-1 flex gap-2">
                        {gap.regulation && <span>📋 {gap.regulation}</span>}
                        {gap.department && <span>🏢 {gap.department}</span>}
                        {gap.missingEvidence && <span className="text-orange-500">⚠ Missing Evidence</span>}
                        <span>{new Date(gap.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {gap.status === "Open" && (
                        <button onClick={() => handleUpdateStatus(gap.gapId, "In Progress")} className="px-3 py-1.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-lg hover:bg-blue-200">Start</button>
                      )}
                      {gap.status === "In Progress" && (
                        <button onClick={() => handleUpdateStatus(gap.gapId, "Closed")} className="px-3 py-1.5 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-lg hover:bg-emerald-200">Close</button>
                      )}
                      <button
                        onClick={() => handleAnalyze(gap.gapId)}
                        disabled={analyzingId === gap.gapId}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <Zap size={12} />{analyzingId === gap.gapId ? "Analyzing…" : "AI Analyze"}
                      </button>
                      <button onClick={() => setExpandedId(expandedId === gap.gapId ? null : gap.gapId)} className="p-2 text-gray-400 hover:text-gray-600 border border-gray-100 rounded-lg">
                        {expandedId === gap.gapId ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>
                    </div>
                  </div>

                  {expandedId === gap.gapId && (
                    <div className="border-t border-gray-100 px-5 py-4 space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div><span className="text-gray-400 block">Gap Type</span><span className="font-medium text-gray-700">{gap.gapType || "—"}</span></div>
                        <div><span className="text-gray-400 block">Rule ID</span><span className="font-medium text-gray-700 font-mono">{gap.ruleId?.slice(0, 8) || "—"}</span></div>
                        <div><span className="text-gray-400 block">CAPA Required</span><span className="font-medium text-gray-700">{gap.correctiveActionRequired ? "Yes" : "No"}</span></div>
                        <div><span className="text-gray-400 block">Target Date</span><span className="font-medium text-gray-700">{gap.targetCompletionDate ? new Date(gap.targetCompletionDate).toLocaleDateString() : "Not set"}</span></div>
                      </div>
                      {gap.assessorNotes && <p className="text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">{gap.assessorNotes}</p>}

                      {gap.aiAnalysis && (
                        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 space-y-3">
                          <div className="flex items-center gap-2">
                            <Zap size={16} className="text-indigo-600" />
                            <span className="text-sm font-semibold text-indigo-800">AI Gap Analysis</span>
                            <StatusBadge status={gap.aiAnalysis.priorityClass || gap.riskLevel} />
                          </div>
                          <p className="text-sm text-indigo-700">{gap.aiAnalysis.regulatoryContext}</p>
                          {gap.aiAnalysis.recommendedActions?.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-indigo-600 mb-2">Recommended Actions:</p>
                              <div className="space-y-1.5">
                                {gap.aiAnalysis.recommendedActions.map((a: any, i: number) => (
                                  <div key={i} className="flex items-start gap-2 text-xs text-indigo-700">
                                    <span className={`w-2 h-2 rounded-full mt-1 flex-shrink-0 ${a.priority === "Immediate" ? "bg-red-500" : a.priority === "High" ? "bg-orange-500" : "bg-blue-500"}`} />
                                    <span><strong>{a.priority}:</strong> {a.action}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {gap.aiAnalysis.missingEvidence?.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-indigo-600 mb-1">Missing Evidence:</p>
                              <ul className="text-xs text-indigo-700 space-y-0.5">
                                {gap.aiAnalysis.missingEvidence.map((e: string, i: number) => <li key={i}>• {e}</li>)}
                              </ul>
                            </div>
                          )}
                          <div className="text-xs text-indigo-500">Financial Risk: {gap.aiAnalysis.financialRisk}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

