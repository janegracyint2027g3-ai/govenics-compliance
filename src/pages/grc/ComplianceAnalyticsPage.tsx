// src/pages/grc/ComplianceAnalyticsPage.tsx
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { ComplianceMainTabs } from "@/components/compliance/ComplianceMainTabs";
import { ComplianceBarChart } from "@/components/grc/ComplianceBarChart";
import { ComplianceRadarChart } from "@/components/grc/ComplianceRadarChart";
import { EnterpriseAnalyticsSuite } from "@/components/dashboard/EnterpriseAnalyticsSuite";
import { BarChart3, RefreshCw, ArrowRight, ShieldCheck, Layers, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function ComplianceAnalyticsPage() {
  const [stats, setStats] = useState<any>(null);
  const [checklist, setChecklist] = useState<any>(null);
  const [worklistRecords, setWorklistRecords] = useState<Record<string, any>>({});
  const [risks, setRisks] = useState<any[]>([]);
  const [capas, setCapas] = useState<any[]>([]);
  const [evidence, setEvidence] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Compliance Analytics | GOVENICS";
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, chkRes, wlRes, riskRes, capaRes, evRes] = await Promise.allSettled([
        fetch("/api/grc/dashboard-stats", { credentials: "include" }),
        fetch("/api/compliance/checklist", { credentials: "include" }),
        fetch("/api/compliance/function-worklist", { credentials: "include" }),
        fetch("/api/grc/risk-items", { credentials: "include" }),
        fetch("/api/grc/remediation", { credentials: "include" }),
        fetch("/api/grc/evidence-repo", { credentials: "include" }),
      ]);
      if (statsRes.status === "fulfilled" && statsRes.value.ok) {
        const j = await statsRes.value.json();
        if (j.success) setStats(j.stats);
      }
      if (chkRes.status === "fulfilled" && chkRes.value.ok) {
        const j = await chkRes.value.json();
        if (j.success) setChecklist(j.checklist);
      }
      if (wlRes.status === "fulfilled" && wlRes.value.ok) {
        const j = await wlRes.value.json();
        if (j.success && j.records) setWorklistRecords(j.records);
      }
      if (riskRes.status === "fulfilled" && riskRes.value.ok) {
        const j = await riskRes.value.json();
        if (j.success) setRisks(j.risks || []);
      }
      if (capaRes.status === "fulfilled" && capaRes.value.ok) {
        const j = await capaRes.value.json();
        if (j.success) setCapas(j.capas || []);
      }
      if (evRes.status === "fulfilled" && evRes.value.ok) {
        const j = await evRes.value.json();
        if (j.success) setEvidence(j.evidence || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const items: any[] = checklist?.items || [];
  const summary = checklist?.summary || null;

  const statusBreakdown = {
    Completed: summary?.completedItems ?? 0,
    "In Progress": summary?.inProgressItems ?? 0,
    "Under Review": summary?.underReviewItems ?? 0,
    Overdue: summary?.overdueItems ?? 0,
    "Not Started": summary?.notStartedItems ?? 0,
  };

  const priorityBreakdown = {
    Critical: items.filter((i) => i.priority === "Critical").length,
    High: items.filter((i) => i.priority === "High").length,
    Medium: items.filter((i) => i.priority === "Medium").length,
    Low: items.filter((i) => i.priority === "Low").length,
  };

  const radarData =
    stats?.departmentScores?.map((d: any) => ({
      subject: d.department.length > 22 ? d.department.slice(0, 20) + "…" : d.department,
      score: d.complianceRate,
    })) || [];

  const barData =
    stats?.regulationScores?.map((r: any) => ({
      name: r.regulation.length > 22 ? r.regulation.slice(0, 20) + "…" : r.regulation,
      score: r.complianceRate,
    })) || [];

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6 text-left">
          <OrganizationProfileBanner onProfileUpdated={loadData} />
          <ComplianceMainTabs />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 font-heading flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-[#0C2D9C]" />
                <span>Compliance Analytics</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Real-time statutory maturity, domain performance, and priority analytics for your organisation.
              </p>
            </div>
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Analytics</span>
            </button>
          </div>

          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0C2D9C]" />
                <span>Compliance Maturity</span>
              </div>
              <div className="text-2xl font-black text-[#0C2D9C] mt-1">
                {loading ? "—" : `${stats?.complianceRate ?? summary?.completionPercentage ?? 0}%`}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Weighted completion across obligations</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>Total Obligations</span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {loading ? "—" : stats?.totalRequirements ?? items.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Applicable statutory requirements</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verified Compliant</span>
              </div>
              <div className="text-2xl font-black text-emerald-600 mt-1">
                {loading ? "—" : stats?.compliantRequirements ?? summary?.completedItems ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Completed statutory items</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Open Gaps &amp; Overdue</span>
              </div>
              <div className="text-2xl font-black text-rose-600 mt-1">
                {loading ? "—" : (stats?.openGaps ?? 0) + (summary?.overdueItems ?? 0)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Requiring immediate remediation</div>
            </div>
          </div>

          {items.length === 0 && !loading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm font-bold text-slate-900">No compliance analytics data yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Generate your personalized ICP compliance checklist to unlock live domain, status, and regulatory analytics.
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
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h3 className="text-sm font-black text-slate-900 font-heading">Status Distribution</h3>
                  <div className="space-y-2.5">
                    {Object.entries(statusBreakdown).map(([label, count]) => {
                      const pct = items.length > 0 ? Math.round((count / items.length) * 100) : 0;
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>{label}</span>
                            <span>{count} ({pct}%)</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h3 className="text-sm font-black text-slate-900 font-heading">Priority Exposure Breakdown</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(priorityBreakdown).map(([prio, count]) => (
                      <div key={prio} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{prio} Priority</span>
                        <div className="text-2xl font-black text-slate-900 mt-1">{count}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                  <h3 className="text-sm font-black text-slate-900 font-heading mb-3">Domain Compliance Radar</h3>
                  <ComplianceRadarChart data={radarData} />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                  <h3 className="text-sm font-black text-slate-900 font-heading mb-3">Regulation-wise Maturity</h3>
                  <ComplianceBarChart data={barData} />
                </div>
              </div>

              <EnterpriseAnalyticsSuite
                bundle={{
                  checklistItems: items,
                  checklistSummary: summary,
                  hasChecklist: Boolean(checklist),
                  stats,
                  assessments: [],
                  gaps: [],
                  risks,
                  capas,
                  evidence,
                  audits: [],
                  tasks: [],
                  escalations: [],
                  regUpdates: [],
                }}
                worklistRecords={worklistRecords}
                isLoading={loading}
              />
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
