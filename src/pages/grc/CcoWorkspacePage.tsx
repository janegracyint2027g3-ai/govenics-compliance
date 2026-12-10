// src/pages/grc/CcoWorkspacePage.tsx
// Phase 3 — Chief Compliance Officer (CCO) Independent Workspace
import { useState, useEffect, useCallback } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { getComplianceGovtCode } from "@/utils/complianceCodes";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  ShieldCheck,
  FileText,
  Radar,
  ShieldAlert,
  BookOpen,
  AlertTriangle,
  Wrench,
  FileSpreadsheet,
  PlusCircle,
  Download,
  ExternalLink,
  RefreshCw,
} from "lucide-react";

type CcoTab = "overview" | "obligations" | "intelligence" | "risk" | "policies" | "incidents" | "capa" | "reports";

const CAPA_STAGES = [
  "Identified",
  "Assigned",
  "Root Cause Analysis",
  "Corrective Action",
  "Preventive Action",
  "Evidence Uploaded",
  "Verification",
  "Closed",
];

const CCO_REPORTS = [
  "Executive Compliance Report",
  "Board Compliance Report",
  "Regulatory Risk Report",
  "Department-wise Compliance Report",
  "Non-Compliance Report",
  "CAPA Performance Report",
];

export default function CcoWorkspacePage() {
  const { company } = useAuth();
  const [activeTab, setActiveTab] = useState<CcoTab>("overview");
  const [loading, setLoading] = useState(true);
  const [ccoData, setCcoData] = useState<any>({
    kpis: {
      totalRegulations: 0,
      totalObligations: 0,
      compliantObligations: 0,
      nonCompliantObligations: 0,
      pendingActivities: 0,
      overdueObligations: 0,
      highRiskAreas: 0,
      openRegulatoryIssues: 0,
      healthScore: 0,
    },
    obligations: [],
    policies: [],
    incidents: [],
    risks: [],
    capas: [],
  });
  const [regUpdates, setRegUpdates] = useState<any[]>([]);

  // Form states
  const [newPolicy, setNewPolicy] = useState({ title: "", type: "Corporate Policy", version: "v1.0", reviewDate: "" });
  const [newIncident, setNewIncident] = useState({ violationCategory: "", severity: "High", rootCause: "", financialImpact: "", correctiveAction: "" });
  const [newRisk, setNewRisk] = useState({ category: "Regulatory Risk", description: "", associatedRegulation: "", likelihood: 3, impact: 4, mitigation: "" });
  const [newCapa, setNewCapa] = useState({ issue: "", rootCause: "", correctiveAction: "", preventiveAction: "" });

  useEffect(() => {
    document.title = "Chief Compliance Officer Workspace | GOVENICS";
  }, []);

  const loadCcoData = useCallback(async () => {
    setLoading(true);
    try {
      const [ccoRes, regRes] = await Promise.allSettled([
        fetch("/api/grc/cco", { credentials: "include" }),
        fetch("/api/regulatory/monitoring", { credentials: "include" }),
      ]);
      if (ccoRes.status === "fulfilled" && ccoRes.value.ok) {
        const j = await ccoRes.value.json();
        if (j.success) setCcoData(j);
      }
      if (regRes.status === "fulfilled" && regRes.value.ok) {
        const j = await regRes.value.json();
        if (j.success) setRegUpdates(j.updates || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCcoData();
  }, [loadCcoData]);

  const handleCreateRecord = async (entityType: string, record: any, reset: () => void) => {
    const res = await fetch("/api/grc/cco", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, record }),
    });
    if (res.ok) {
      reset();
      await loadCcoData();
    }
  };

  const handleStageAdvance = async (capaId: string, nextStage: string) => {
    await fetch("/api/grc/cco", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "capa", id: capaId, updates: { stage: nextStage } }),
    });
    await loadCcoData();
  };

  const exportReport = (reportTitle: string) => {
    const rows = ccoData.obligations.map((o: any) =>
      `"${reportTitle}","${o.ruleId}","${o.title}","${o.legislation}","${o.category}","${o.priority}","${o.status}","${o.deadline}"`
    );
    const csv = ["Report,Rule ID,Obligation,Legislation,Department,Priority,Status,Deadline", ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const k = ccoData.kpis;
  const statusChart = [
    { name: "Compliant", value: k.compliantObligations, color: "#059669" },
    { name: "Pending", value: k.pendingActivities, color: "#2563EB" },
    { name: "Overdue", value: k.overdueObligations, color: "#DC2626" },
  ].filter((d) => d.value > 0);

  const deptMap: Record<string, number> = {};
  ccoData.obligations.forEach((o: any) => {
    const cat = (o.category || "General").split("&")[0].trim();
    deptMap[cat] = (deptMap[cat] || 0) + 1;
  });
  const deptChart = Object.entries(deptMap).map(([name, count]) => ({ name: name.slice(0, 14), count }));

  const riskChart = ["Critical", "High", "Medium", "Low"].map((lvl) => ({
    level: lvl,
    count: ccoData.obligations.filter((o: any) => o.priority === lvl).length,
  }));

  const tabs: { id: CcoTab; label: string; icon: any }[] = [
    { id: "overview", label: "CCO Overview", icon: ShieldCheck },
    { id: "obligations", label: "A. Regulatory Obligations", icon: FileText },
    { id: "intelligence", label: "B. Regulatory Intelligence", icon: Radar },
    { id: "risk", label: "C. Risk Register & Heatmap", icon: ShieldAlert },
    { id: "policies", label: "D. Policies & Controls", icon: BookOpen },
    { id: "incidents", label: "E. Non-Compliance & Incidents", icon: AlertTriangle },
    { id: "capa", label: "F. CAPA Workflow", icon: Wrench },
    { id: "reports", label: "G. CCO Reporting", icon: FileSpreadsheet },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                Dedicated Role Workspace · {company?.companyName || "Enterprise"}
              </div>
              <h1 className="text-2xl font-black font-heading mt-1">
                Chief Compliance Officer (CCO) Workspace
              </h1>
              <p className="text-xs text-blue-100 mt-0.5">
                Enterprise regulatory obligations, regulatory intelligence, risk register, policies, incidents &amp; CAPA governance
              </p>
            </div>
            <button
              onClick={loadCcoData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync CCO Data</span>
            </button>
          </div>

          {/* Sub-Navigation */}
          <div className="bg-white border border-slate-200 rounded-2xl p-1.5 flex flex-wrap gap-1 shadow-xs">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    activeTab === t.id
                      ? "bg-[#0C2D9C] text-white"
                      : "text-slate-600 hover:bg-blue-50 hover:text-[#0C2D9C]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Total Applicable Regulations", val: k.totalRegulations },
                  { label: "Total Compliance Obligations", val: k.totalObligations },
                  { label: "Compliant Obligations", val: k.compliantObligations },
                  { label: "Non-Compliant Obligations", val: k.nonCompliantObligations },
                  { label: "Pending Activities", val: k.pendingActivities },
                  { label: "Overdue Obligations", val: k.overdueObligations },
                  { label: "High-Risk Areas", val: k.highRiskAreas },
                  { label: "Open Regulatory Issues", val: k.openRegulatoryIssues },
                ].map((item) => (
                  <div key={item.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{item.label}</div>
                    <div className="text-2xl font-black text-[#0C1B3A] mt-1">{loading ? "—" : item.val}</div>
                  </div>
                ))}
              </div>

              {/* Health Gauge & Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h3 className="text-xs font-black uppercase text-slate-600">Compliance Health Score</h3>
                  <div className="text-4xl font-black text-[#0C2D9C]">{k.healthScore}%</div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${k.healthScore}%` }} />
                  </div>
                  <p className="text-xs text-slate-500">
                    Calculated from live obligation statuses across {k.totalObligations} applicable rules.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                  <h3 className="text-xs font-black uppercase text-slate-600 mb-2">Compliance Status</h3>
                  {statusChart.length === 0 ? (
                    <div className="h-40 flex items-center justify-center text-xs text-slate-400">No obligations generated yet</div>
                  ) : (
                    <div className="h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={statusChart} dataKey="value" nameKey="name" outerRadius={58} label>
                            {statusChart.map((e) => (
                              <Cell key={e.name} fill={e.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                  <h3 className="text-xs font-black uppercase text-slate-600 mb-2">Risk Distribution</h3>
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={riskChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="level" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0C2D9C" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                  <h3 className="text-xs font-black uppercase text-slate-600 mb-2">Department-wise Compliance Exposure</h3>
                  {deptChart.length === 0 ? (
                    <div className="h-44 flex items-center justify-center text-xs text-slate-400">No department obligations yet</div>
                  ) : (
                    <div className="h-44">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={deptChart}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
                  <h3 className="text-xs font-black uppercase text-slate-600">High-Priority Regulatory Alerts</h3>
                  {regUpdates.length === 0 ? (
                    <p className="text-xs text-slate-500">No active regulatory alerts.</p>
                  ) : (
                    <div className="space-y-2 max-h-44 overflow-y-auto">
                      {regUpdates.slice(0, 4).map((u: any, idx: number) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                          <div className="font-bold text-slate-900">{u.title || u.summary}</div>
                          <div className="text-[11px] text-slate-500">{u.sourceName || u.authority}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* A. REGULATORY OBLIGATIONS */}
          {activeTab === "obligations" && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-200 font-black text-sm text-[#0C1B3A]">
                Central Regulatory Obligation Repository ({ccoData.obligations.length})
              </div>
              {ccoData.obligations.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No statutory obligations generated yet. Generate your checklist in Industry Classification or Compliance Checklist.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr>
                        <th className="p-3">Act &amp; Obligation</th>
                        <th className="p-3">Authority &amp; Jurisdiction</th>
                        <th className="p-3">Frequency &amp; Deadline</th>
                        <th className="p-3">Required Evidence</th>
                        <th className="p-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ccoData.obligations.map((ob: any) => (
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
                            <div className="text-slate-800">{ob.authority}</div>
                            <div className="text-[11px] text-slate-500">{ob.jurisdiction}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-slate-800">{ob.frequency}</div>
                            <div className="text-[11px] text-slate-500">{ob.deadline}</div>
                          </td>
                          <td className="p-3 text-slate-600 max-w-xs">{ob.documentation}</td>
                          <td className="p-3 text-center whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0C2D9C] font-bold text-[10px]">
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

          {/* B. REGULATORY INTELLIGENCE */}
          {activeTab === "intelligence" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-black text-[#0C1B3A]">Verified Regulatory Notifications &amp; Amendments</h2>
              {regUpdates.map((u: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[#2563EB]">
                      {u.sourceName || u.authority} · {u.publishedDate || u.effectiveDate || "Verified"}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">{u.title || u.summary}</div>
                  </div>
                  {u.sourceUrl && (
                    <a
                      href={u.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-[#0C2D9C] self-start"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* C. COMPLIANCE RISK REGISTER */}
          {activeTab === "risk" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">Register Compliance Risk</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Risk description..."
                    value={newRisk.description}
                    onChange={(e) => setNewRisk({ ...newRisk, description: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Associated regulation..."
                    value={newRisk.associatedRegulation}
                    onChange={(e) => setNewRisk({ ...newRisk, associatedRegulation: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Mitigation strategy..."
                    value={newRisk.mitigation}
                    onChange={(e) => setNewRisk({ ...newRisk, mitigation: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <button
                  onClick={() =>
                    newRisk.description &&
                    handleCreateRecord("risk", newRisk, () =>
                      setNewRisk({ category: "Regulatory Risk", description: "", associatedRegulation: "", likelihood: 3, impact: 4, mitigation: "" })
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Add Risk to Register</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
                <h3 className="text-sm font-black text-[#0C1B3A]">Compliance Risk Register ({ccoData.risks.length})</h3>
                {ccoData.risks.length === 0 ? (
                  <p className="text-xs text-slate-500">No custom risks logged yet.</p>
                ) : (
                  ccoData.risks.map((r: any) => (
                    <div key={r.riskId} className="p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-mono font-bold text-[#0C2D9C] mr-2">{r.riskId}</span>
                        <span className="font-bold text-slate-900">{r.description}</span>
                        <div className="text-[11px] text-slate-500">
                          {r.associatedRegulation} · Inherent: {r.inherentScore} · Residual: {r.residualScore}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0C2D9C] font-bold text-[10px]">
                        {r.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* D. POLICY & CONTROL MANAGEMENT */}
          {activeTab === "policies" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">Create Corporate Policy / SOP</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Policy / SOP Title..."
                    value={newPolicy.title}
                    onChange={(e) => setNewPolicy({ ...newPolicy, title: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Version (e.g., v1.0)"
                    value={newPolicy.version}
                    onChange={(e) => setNewPolicy({ ...newPolicy, version: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="date"
                    value={newPolicy.reviewDate}
                    onChange={(e) => setNewPolicy({ ...newPolicy, reviewDate: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <button
                  onClick={() =>
                    newPolicy.title &&
                    handleCreateRecord("policy", newPolicy, () =>
                      setNewPolicy({ title: "", type: "Corporate Policy", version: "v1.0", reviewDate: "" })
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Save Policy</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
                <h3 className="text-sm font-black text-[#0C1B3A]">Policies &amp; Controls ({ccoData.policies.length})</h3>
                {ccoData.policies.length === 0 ? (
                  <p className="text-xs text-slate-500">No policies or SOPs added yet.</p>
                ) : (
                  ccoData.policies.map((p: any) => (
                    <div key={p.policyId} className="p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                      <div>
                        <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200 mr-2">
                          {getComplianceGovtCode({ title: p.title, type: p.type, ruleId: p.policyId })}
                        </span>
                        <span className="font-bold text-slate-900">{p.title}</span> ({p.version})
                        <div className="text-[11px] text-slate-500 mt-0.5">Owner: {p.owner} · Review: {p.reviewDate || "Annual"}</div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0C2D9C] font-bold text-[10px]">
                        {p.approvalStatus}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* E. NON-COMPLIANCE & INCIDENTS */}
          {activeTab === "incidents" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">Register Non-Compliance / Incident</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Violation category..."
                    value={newIncident.violationCategory}
                    onChange={(e) => setNewIncident({ ...newIncident, violationCategory: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Root cause..."
                    value={newIncident.rootCause}
                    onChange={(e) => setNewIncident({ ...newIncident, rootCause: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Corrective action..."
                    value={newIncident.correctiveAction}
                    onChange={(e) => setNewIncident({ ...newIncident, correctiveAction: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <button
                  onClick={() =>
                    newIncident.violationCategory &&
                    handleCreateRecord("incident", newIncident, () =>
                      setNewIncident({ violationCategory: "", severity: "High", rootCause: "", financialImpact: "", correctiveAction: "" })
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Log Incident</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
                <h3 className="text-sm font-black text-[#0C1B3A]">Incident Log ({ccoData.incidents.length})</h3>
                {ccoData.incidents.length === 0 ? (
                  <p className="text-xs text-slate-500">No non-compliance incidents logged.</p>
                ) : (
                  ccoData.incidents.map((inc: any) => (
                    <div key={inc.incidentId} className="p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-900">{inc.violationCategory}</span> ({inc.severity})
                        <div className="text-[11px] text-slate-500">RCA: {inc.rootCause} · Action: {inc.correctiveAction}</div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px]">
                        {inc.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* F. CAPA WORKFLOW */}
          {activeTab === "capa" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">Initiate CAPA Workflow</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Issue identified..."
                    value={newCapa.issue}
                    onChange={(e) => setNewCapa({ ...newCapa, issue: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Root cause analysis..."
                    value={newCapa.rootCause}
                    onChange={(e) => setNewCapa({ ...newCapa, rootCause: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Corrective & preventive action..."
                    value={newCapa.correctiveAction}
                    onChange={(e) => setNewCapa({ ...newCapa, correctiveAction: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <button
                  onClick={() =>
                    newCapa.issue &&
                    handleCreateRecord("capa", newCapa, () =>
                      setNewCapa({ issue: "", rootCause: "", correctiveAction: "", preventiveAction: "" })
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Create CAPA</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-[#0C1B3A]">CAPA Pipeline ({ccoData.capas.length})</h3>
                {ccoData.capas.length === 0 ? (
                  <p className="text-xs text-slate-500">No CAPA items in workflow yet.</p>
                ) : (
                  ccoData.capas.map((c: any) => (
                    <div key={c.capaId} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{c.issue}</div>
                        <div className="text-[11px] text-slate-500">
                          Owner: {c.owner} · RCA: {c.rootCause}
                        </div>
                      </div>
                      <select
                        value={c.stage}
                        onChange={(e) => handleStageAdvance(c.capaId, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold bg-blue-50 text-[#0C2D9C]"
                      >
                        {CAPA_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* G. CCO REPORTING */}
          {activeTab === "reports" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {CCO_REPORTS.map((rep) => (
                <div key={rep} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-black text-[#0C1B3A]">{rep}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Generated from live CCO obligations, risks, incidents, and CAPA records.
                    </p>
                  </div>
                  <button
                    onClick={() => exportReport(rep)}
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
